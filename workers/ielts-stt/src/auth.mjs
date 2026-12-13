/**
 * Email/password auth — passwords stored as PBKDF2 hash (not plaintext).
 * Session: HS256 JWT in Authorization: Bearer …
 */

import { SignJWT, jwtVerify } from "jose";
import {
  sheetsConfigured,
  ensureAllSheets,
  readAll,
  appendRows,
} from "./sheets.mjs";

const te = new TextEncoder();

function b64url(buf) {
  let s = btoa(String.fromCharCode(...new Uint8Array(buf)));
  return s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s) {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = (s + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function hashPassword(password, saltBytes) {
  const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey("raw", te.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return { salt: b64url(salt), hash: b64url(bits) };
}

export async function verifyPassword(password, saltB64, hashB64) {
  const { hash } = await hashPassword(password, fromB64url(saltB64));
  return hash === hashB64;
}

function jwtSecret(env) {
  const s = env.AUTH_JWT_SECRET || "";
  if (!s || s.length < 16) throw new Error("AUTH_JWT_SECRET missing (min 16 chars)");
  return te.encode(s);
}

export async function issueToken(env, { userId, email }) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(jwtSecret(env));
}

export async function verifyToken(env, token) {
  const { payload } = await jwtVerify(token, jwtSecret(env));
  return { userId: String(payload.sub || ""), email: String(payload.email || "") };
}

export function bearerUser(request, env) {
  const h = request.headers.get("Authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  return verifyToken(env, m[1].trim()).catch(() => null);
}

function normEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPassword(pw) {
  return typeof pw === "string" && pw.length >= 8 && pw.length <= 128;
}

export async function signup(env, { email, password }) {
  if (!sheetsConfigured(env)) throw Object.assign(new Error("Sheets not configured"), { status: 503 });
  const em = normEmail(email);
  if (!validEmail(em)) throw Object.assign(new Error("Invalid email"), { status: 400 });
  if (!validPassword(password)) {
    throw Object.assign(new Error("Password must be 8–128 characters"), { status: 400 });
  }

  await ensureAllSheets(env);
  const rows = await readAll(env, "users");
  if (rows.some((r) => normEmail(r[1]) === em)) {
    throw Object.assign(new Error("Email already registered"), { status: 409 });
  }

  const { salt, hash } = await hashPassword(password);
  const userId = crypto.randomUUID();
  const created = new Date().toISOString();
  await appendRows(env, "users", [[userId, em, hash, salt, created]]);
  const token = await issueToken(env, { userId, email: em });
  return { userId, email: em, token };
}

export async function login(env, { email, password }) {
  if (!sheetsConfigured(env)) throw Object.assign(new Error("Sheets not configured"), { status: 503 });
  const em = normEmail(email);
  if (!validEmail(em) || !password) {
    throw Object.assign(new Error("Invalid credentials"), { status: 400 });
  }
  await ensureAllSheets(env);
  const rows = await readAll(env, "users");
  const row = rows.find((r) => normEmail(r[1]) === em);
  if (!row) throw Object.assign(new Error("Invalid email or password"), { status: 401 });
  const ok = await verifyPassword(password, row[3], row[2]);
  if (!ok) throw Object.assign(new Error("Invalid email or password"), { status: 401 });
  const userId = row[0];
  const token = await issueToken(env, { userId, email: em });
  return { userId, email: em, token };
}
