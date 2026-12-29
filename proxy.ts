import { NextResponse, type NextRequest } from "next/server";

import { legacyRedirect } from "@/lib/public-path";

export function proxy(request: NextRequest) {
  // Use the host this deployment received. The rewrite origin must keep serving the app.
  const target = legacyRedirect(
    request.headers.get("host") ?? "",
    request.nextUrl.pathname,
    request.nextUrl.search,
  );
  if (!target) return NextResponse.next();
  return NextResponse.redirect(target, 308);
}

export const config = {
  matcher: ["/", "/:path*"],
};
