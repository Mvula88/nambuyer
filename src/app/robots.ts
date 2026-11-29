import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/messages", "/notifications", "/reset-password", "/auth"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
