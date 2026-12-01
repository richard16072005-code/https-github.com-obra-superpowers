import { NextResponse, type NextRequest } from "next/server";

// Quick check: no login cookie at all → go to the login page.
// The full check (is the cookie valid, is the user active) happens on each page via requireUser().
export function middleware(req: NextRequest) {
  const hasSession = req.cookies.has("casava_session");
  if (!hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except the login page, Next.js internals and public files (logo etc.)
  matcher: ["/((?!login|api/logo|_next/static|_next/image|favicon.ico|logo.png|.*\\.(?:png|jpg|jpeg|svg|ico)$).*)"],
};
