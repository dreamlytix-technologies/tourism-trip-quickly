import type { NextConfig } from "next";

for (const name of ["ENQUIRY_SALT", "AUTH_SECRET"])
  if (process.env.NODE_ENV === "production" && !process.env[name]) throw new Error(`${name} is not set. See .env.example.`);

// Old address -> new address, with and without the old site's trailing slash.
const moved: [string, string][] = [
  ["/about-us", "/about"], ["/hotel", "/hotels"], ["/hotel-booking", "/hotels"], ["/offer", "/offers"], ["/notice", "/"], ["/notices", "/"], ["/contact", "/branches"],
  ["/privacy-policy", "/privacy"], ["/terms-and-conditions", "/terms"], ["/cancellation-and-refund", "/cancellation"],
];
const config: NextConfig = {
  poweredByHeader: false,
  expireTime: 3600, // An idle page is rebuilt after an hour at most, so past departures never linger.
  skipTrailingSlashRedirect: true,
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 85], remotePatterns: [new URL("https://i.ytimg.com/vi/**")] },
  async redirects() {
    return [
      ...moved.flatMap(([from, destination]) => [from, `${from}/`].map((source) => ({ source, destination, permanent: true }))),
      ...["/admin/login", "/partner-login"].map((source) => ({ source, destination: "/", permanent: false })), // Now the Staff login popup.
      { source: "/login", destination: "/?login=in", permanent: false }, { source: "/register", destination: "/?login=in", permanent: false }, // Now the User login popup.
      { source: "/:path((?!tour/|holiday).+)/", destination: "/:path", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ] }];
  },
};
export default config;
