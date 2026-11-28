const encoder = new TextEncoder();

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - base64.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function signature(payload, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload))));
}

export async function createAdminToken(secret, userId) {
  const payload = `${Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60}.${userId}.${toBase64Url(crypto.getRandomValues(new Uint8Array(18)))}`;
  return `${payload}.${await signature(payload, secret)}`;
}

export async function isValidAdminToken(token, secret, expectedUserId) {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 4 || !/^\d+$/.test(parts[0]) || !parts[1] || (expectedUserId && parts[1] !== expectedUserId)) return false;
  if (Number(parts[0]) <= Math.floor(Date.now() / 1000)) return false;
  const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
  const expected = await signature(payload, secret);
  try {
    const a = fromBase64Url(parts[3]);
    const b = fromBase64Url(expected);
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
  } catch {
    return false;
  }
}
