import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  // pg uses optional native bindings; PGlite is only for local dev — keep both out of the bundle
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
};

export default nextConfig;
