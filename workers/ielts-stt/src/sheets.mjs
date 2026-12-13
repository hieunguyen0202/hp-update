/**
 * Google Sheets helper (Service Account) for IELTS persistence.
 * Secrets: GOOGLE_SERVICE_ACCOUNT_JSON, GOOGLE_SHEET_ID
 */

import { SignJWT, importPKCS8 } from "jose";

const SHEETS = {
  users: "users",
  progress: "progress",
  scores: "scores",
  lessons: "lessons_registry",
  recordings: "recordings",
};

const HEADERS = {
  users: ["user_id", "email", "password_hash", "salt", "created_at"],
  progress: ["user_id", "lesson_n", "status", "updated_at"],
  scores: ["user_id", "lesson_slug", "scope", "band", "result_json", "transcript", "updated_at"],
  lessons_registry: ["lesson_n", "title", "kind", "href", "on_site", "registered_at"],
  recordings: ["user_id", "lesson_slug", "field_key", "r2_key", "mime", "size", "created_at"],
};

let cachedToken = { access: "", exp: 0 };

function sheetsConfigured(env) {
  return Boolean(env.GOOGLE_SERVICE_ACCOUNT_JSON && env.GOOGLE_SHEET_ID);
}

async function getGoogleAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken.access && cachedToken.exp > now + 60) return cachedToken.access;

  let sa;
  try {
    sa = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
  } catch (_) {
    throw new Error("Invalid GOOGLE_SERVICE_ACCOUNT_JSON");
  }
  const pem = String(sa.private_key || "").replace(/\\n/g, "\n");
  if (!sa.client_email || !pem) throw new Error("Service account missing client_email/private_key");

  const key = await importPKCS8(pem, "RS256");
  const assertion = await new SignJWT({
    scope: "https://www.googleapis.com/auth/spreadsheets",
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key);

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data?.error_description || data?.error || "Google token failed");
  }
  cachedToken = {
    access: data.access_token,
    exp: now + Number(data.expires_in || 3600),
  };
  return cachedToken.access;
}

async function sheetsFetch(env, path, { method = "GET", body } = {}) {
  const token = await getGoogleAccessToken(env);
  const sheetId = env.GOOGLE_SHEET_ID;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Sheets API ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

async function ensureSheet(env, title) {
  const meta = await sheetsFetch(env, "");
  const existing = (meta.sheets || []).find((s) => s.properties?.title === title);
  if (existing) return existing.properties.sheetId;

  const created = await sheetsFetch(env, ":batchUpdate", {
    method: "POST",
    body: {
      requests: [{ addSheet: { properties: { title } } }],
    },
  });
  return created?.replies?.[0]?.addSheet?.properties?.sheetId;
}

async function ensureHeader(env, title) {
  await ensureSheet(env, title);
  const headers = HEADERS[title];
  if (!headers) return;
  const range = `${title}!A1:Z1`;
  const cur = await sheetsFetch(
    env,
    `/values/${encodeURIComponent(range)}?majorDimension=ROWS`
  );
  const row0 = cur.values?.[0];
  if (row0 && row0[0] === headers[0]) return;
  await sheetsFetch(env, `/values/${encodeURIComponent(range)}?valueInputOption=RAW`, {
    method: "PUT",
    body: { values: [headers] },
  });
}

export async function ensureAllSheets(env) {
  for (const title of Object.keys(HEADERS)) {
    await ensureHeader(env, title);
  }
}

async function readAll(env, title) {
  await ensureHeader(env, title);
  const data = await sheetsFetch(
    env,
    `/values/${encodeURIComponent(title)}!A2:Z?majorDimension=ROWS`
  );
  return data.values || [];
}

async function appendRows(env, title, rows) {
  await ensureHeader(env, title);
  await sheetsFetch(
    env,
    `/values/${encodeURIComponent(title)}!A:Z:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      body: { values: rows },
    }
  );
}

async function updateRow(env, title, rowNumber1Based, values) {
  // rowNumber1Based includes header → data starts at 2
  const range = `${title}!A${rowNumber1Based}:Z${rowNumber1Based}`;
  await sheetsFetch(env, `/values/${encodeURIComponent(range)}?valueInputOption=RAW`, {
    method: "PUT",
    body: { values: [values] },
  });
}

export { SHEETS, sheetsConfigured, readAll, appendRows, updateRow, ensureHeader };
