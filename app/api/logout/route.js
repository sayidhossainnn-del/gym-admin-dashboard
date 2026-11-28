import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export const runtime = "nodejs";
export async function POST() {
  const jar = await cookies();
  const authCookies = [];
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: { getAll: () => jar.getAll(), setAll: (values) => values.forEach(({ name, value, options }) => { jar.set(name, value, options); authCookies.push({ name, value, options }); }) },
  });
  await supabase.auth.signOut();
  const response = NextResponse.json({ ok: true });
  response.cookies.set("sm_admin_gate", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0, expires: new Date(0) });
  for (const item of authCookies) response.cookies.set(item.name, item.value, { ...item.options, maxAge: 0, expires: new Date(0) });
  return response;
}
