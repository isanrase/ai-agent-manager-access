import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/ai-governance-invitation",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async redirects() {
    const host = [{ type: "host" as const, value: "agent.ismaelramirez.com" }];
    const dest = "https://caio.certiprof.com/ai-governance-invitation";
    // basePath false: old links live at the root of agent.ismaelramirez.com.
    return [
      { source: "/ai-governance-invitation", destination: dest, permanent: true, basePath: false, has: host },
      {
        source: "/ai-governance-invitation/:path*",
        destination: dest + "/:path*",
        permanent: true,
        basePath: false,
        has: host,
      },
      { source: "/", destination: dest, permanent: true, basePath: false, has: host },
      { source: "/:path*", destination: dest + "/:path*", permanent: true, basePath: false, has: host },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
