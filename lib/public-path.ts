/** Public path on caio.certiprof.com. Every page, asset, and API call stays under it. */
export const BASE_PATH = "/ai-governance-invitation";

export const PUBLIC_ORIGIN = "https://caio.certiprof.com";

export const PUBLIC_URL = PUBLIC_ORIGIN + BASE_PATH;

export const LEGACY_HOST = "agent.ismaelramirez.com";

/** Prefix a root-relative app path. Query strings stay on the path argument. */
export function withBase(path: string): string {
  if (path === "/") return BASE_PATH;
  return BASE_PATH + (path.startsWith("/") ? path : "/" + path);
}

/**
 * Old links on agent.ismaelramirez.com move to the same path under the public prefix.
 * Any other host, including the rewrite origin, is left alone.
 */
export function legacyRedirect(hostHeader: string, pathname: string, search: string): string | null {
  const host = hostHeader.split(",")[0]?.trim().toLowerCase().replace(/:\d+$/, "") ?? "";
  if (host !== LEGACY_HOST) return null;
  const path = pathname.startsWith(BASE_PATH)
    ? pathname
    : BASE_PATH + (pathname === "/" ? "" : pathname);
  return PUBLIC_ORIGIN + path + search;
}
