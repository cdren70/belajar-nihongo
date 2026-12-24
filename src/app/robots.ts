import type { MetadataRoute } from "next";
import { getCanonicalSiteUrl } from "@/lib/security/origin";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getCanonicalSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/bab", "/kana", "/referensi"],
        disallow: [
          "/dashboard",
          "/pengaturan",
          "/masuk",
          "/daftar",
          "/lupa-sandi",
          "/atur-ulang-sandi",
          "/auth/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
