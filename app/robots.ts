export default function robots() {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/admin", "/profil", "/auth", "/api", "/odjava", "/obnova"],
    },
    sitemap: "https://niksxp.xyz/sitemap.xml",
  };
}
