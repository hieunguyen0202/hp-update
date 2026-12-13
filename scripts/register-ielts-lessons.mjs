#!/usr/bin/env node
/**
 * Append roadmap lessons into Google Sheets via Worker (no overwrite of progress).
 *
 * Usage:
 *   STT_API_BASE=https://ielts-stt.xxx.workers.dev \
 *   IELTS_AUTH_TOKEN=<jwt after login> \
 *   node scripts/register-ielts-lessons.mjs
 *
 * Or:
 *   REGISTRY_ADMIN_TOKEN=... node scripts/register-ielts-lessons.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const dataPath = path.join(root, "public/blog/ielts-speaking/roadmap-data.js");
const raw = fs.readFileSync(dataPath, "utf8");
const json = raw.replace(/^window\.IELTS_SPEAKING_ROADMAP\s*=\s*/, "").replace(/;\s*$/, "");
const roadmap = JSON.parse(json);
const nodes = roadmap.phases?.[0]?.nodes || [];

const base = (process.env.STT_API_BASE || "").replace(/\/$/, "");
if (!base) {
  console.error("Set STT_API_BASE");
  process.exit(1);
}

const headers = { "Content-Type": "application/json" };
if (process.env.REGISTRY_ADMIN_TOKEN) {
  headers["X-Admin-Token"] = process.env.REGISTRY_ADMIN_TOKEN;
} else if (process.env.IELTS_AUTH_TOKEN) {
  headers.Authorization = `Bearer ${process.env.IELTS_AUTH_TOKEN}`;
} else {
  console.error("Set IELTS_AUTH_TOKEN or REGISTRY_ADMIN_TOKEN");
  process.exit(1);
}

const lessons = nodes.map((n) => ({
  n: n.n,
  title: n.title || n.label,
  kind: n.kind,
  href: n.href,
  external: n.external,
  on_site: n.external === false,
}));

const res = await fetch(`${base}/api/lessons/register`, {
  method: "POST",
  headers,
  body: JSON.stringify({ lessons }),
});
const data = await res.json().catch(() => ({}));
console.log(res.status, data);
if (!res.ok) process.exit(1);
