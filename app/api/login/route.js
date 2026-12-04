import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminToken } from "@/lib/admin-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const COOKIE = "sm_admin_gate";
const attempts = new Map();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function matchesPassword(value, expected) {
  const submittedHash = createHash("sha256").update(value).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(submittedHash, expectedHash);
}

function clientIp(request) {
  return request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export async function POST(request) {
  const ip = clientIp(request);
  const now = Date.now();
  const state = attempts.get(ip);
  if (state?.lockedUntil > now) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  let submitted = "";
  let username = "";
  try {
    const body = await request.json();
    submitted = String(body.password || "");
    username = String(body.username || "").trim().toLowerCase();
  } catch {}
  const sharedPassword = process.env.ADMIN_PASSWORD;
  const sharedUsername = process.env.ADMIN_USERNAME;
  const cookieSecret = process.env.ADMIN_COOKIE_SECRET;
  if (!sharedPassword || !sharedUsername || !cookieSecret || !process.env.ADMIN_SUPABASE_EMAIL || !process.env.ADMIN_SUPABASE_PASSWORD) {
    return NextResponse.json({ error: "Admin login is not configured." }, { status: 503 });
  }
  if (!matchesPassword(username, sharedUsername.toLowerCase()) || !matchesPassword(submitted, sharedPassword)) {
    await delay(350);
    const windowStart = state?.windowStart && now - state.windowStart < 60_000 ? state.windowStart : now;
    const failures = (windowStart === state?.windowStart ? state.failures : 0) + 1;
    attempts.set(ip, { windowStart, failures, lockedUntil: failures >= 5 ? now + 60_000 : 0 });
    return NextResponse.json({ error: "Incorrect username or password" }, { status: 401 });
  }
  attempts.delete(ip);

  const jar = await cookies();
  const authCookies = [];
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => values.forEach(({ name, value, options }) => { jar.set(name, value, options); authCookies.push({ name, value, options }); }),
    },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email: process.env.ADMIN_SUPABASE_EMAIL, password: process.env.ADMIN_SUPABASE_PASSWORD });
  if (error || !data.user) return NextResponse.json({ error: "Admin account sign-in failed." }, { status: 503 });
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  if (profileError || profile?.role !== "admin") {
    await supabase.auth.signOut();
    return NextResponse.json({ error: "The configured account is not an admin." }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, await createAdminToken(cookieSecret, data.user.id), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 24 * 60 * 60,
  });
  for (const item of authCookies) response.cookies.set(item.name, item.value, item.options);
  return response;
}
