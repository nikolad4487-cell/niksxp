import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(req: NextRequest) {
  const { SUPABASE_URL, SUPABASE_ANON_KEY, SITE_URL } = process.env;
  if (
    !SUPABASE_URL ||
    !SUPABASE_ANON_KEY ||
    !req.cookies.getAll().some((c) => c.name.startsWith("sb-"))
  )
    return NextResponse.next();
  let response = NextResponse.next({ request: req });
  const client = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (values, headers) => {
        values.forEach(({ name, value }) => req.cookies.set(name, value));
        response = NextResponse.next({ request: req });
        values.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: SITE_URL?.startsWith("https"),
          }),
        );
        for (const [k, v] of Object.entries(headers || {}))
          response.headers.set(k, String(v));
        response.headers.set("Cache-Control", "private, no-store");
      },
    },
  });
  await client.auth.getUser();
  return response;
}
export const config = { matcher: ["/((?!_next/|api$|auth$|.*\\..*).*)"] };
