import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isValidAdminToken } from "@/lib/admin-cookie";

const GATE_COOKIE = "sm_admin_gate";
const excluded = (pathname) => pathname === "/login" || pathname === "/api/login" || pathname.startsWith("/_next/") || pathname === "/favicon.ico" || /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$/i.test(pathname);

export async function middleware(request) {
  if (excluded(request.nextUrl.pathname)) return NextResponse.next();
  if (process.env.ADMIN_LOGIN_BYPASS === "true") return NextResponse.next();
  const secret = process.env.ADMIN_COOKIE_SECRET;
  const gate = request.cookies.get(GATE_COOKIE)?.value;
  if (!(await isValidAdminToken(gate, secret))) return NextResponse.redirect(new URL("/login", request.url));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !process.env.ADMIN_SUPABASE_EMAIL || !process.env.ADMIN_SUPABASE_PASSWORD) return NextResponse.redirect(new URL("/login", request.url));
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values) => {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  let { data: { user } } = await supabase.auth.getUser();
  const fixedAdminId = gate.split(".")[1];
  if (user && user.id !== fixedAdminId) return NextResponse.redirect(new URL("/login", request.url));
  if (!user) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: process.env.ADMIN_SUPABASE_EMAIL, password: process.env.ADMIN_SUPABASE_PASSWORD });
    if (error || !data.user) return NextResponse.redirect(new URL("/login", request.url));
    user = data.user;
    if (user.id !== fixedAdminId) return NextResponse.redirect(new URL("/login", request.url));
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.redirect(new URL("/login", request.url));
  }
  return response;
}

export const config = { matcher: ["/:path*"] };
