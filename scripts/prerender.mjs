// Runs after "vite build". It writes the landing page's real words into dist/index.html (so search engines, link previews
// and the first paint get them without waiting for JavaScript), and adds the tags that need the site's address:
// canonical, absolute share-picture links, structured data, robots.txt and sitemap.xml.
// The address comes from SITE_URL, or from Vercel's own production address.
import { createServer } from "vite";
import { readFileSync, writeFileSync } from "node:fs";

const host = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")).replace(/\/$/, "");
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
try {
  const [{ h }, { renderToString }, View, { BRAND, STUDY }] = await Promise.all([
    import("preact"), import("preact-render-to-string"), server.ssrLoadModule("/src/screens/LandingView.jsx"), server.ssrLoadModule("/src/content/landing.js"),
  ]);
  const noop = () => {};
  const landing = `<div class="app landing"><main class="main" id="main">${renderToString(h(View.default, { welcome: null, prebuilt: true, onBegin: noop, onContinue: noop, onStartNew: noop, onAbout: noop }))}</main></div>`;
  let html = readFileSync("dist/index.html", "utf8");
  if (!html.includes("<!--app-->")) throw new Error("dist/index.html has no <!--app--> marker");
  html = html.replace("<!--app-->", () => landing);
  const { DESIGN } = await server.ssrLoadModule("/src/content/landing.js");
  if (DESIGN.mode === "split") {   // hidden until the app has chosen, so nobody glimpses the design that is not theirs
    if (!html.includes('<html lang="en">')) throw new Error("dist/index.html has no <html> tag to mark");
    html = html.replace('<html lang="en">', '<html lang="en" class="resume">');
  }

  // structured data: only what the landing page itself says
  const data = {
    "@context": "https://schema.org", "@type": "WebPage", name: BRAND.name, description: BRAND.summary, inLanguage: "en",
    ...(host ? { url: `${host}/`, primaryImageOfPage: `${host}/link_preview_1200x630.jpg` } : {}),
    publisher: { "@type": "CollegeOrUniversity", name: "Indian Institute of Technology Hyderabad", department: { "@type": "Organization", name: "Department of Design" } },
    contributor: STUDY.team.map((t) => ({ "@type": "Person", name: t.name })),
  };
  const head = [`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`];
  if (host) {
    head.push(`<link rel="canonical" href="${host}/" />`, `<meta property="og:url" content="${host}/" />`);
    html = html.replaceAll('content="/link_preview', `content="${host}/link_preview`);
  }
  html = html.replace("</head>", `    ${head.join("\n    ")}\n  </head>`);
  writeFileSync("dist/index.html", html);

  writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nDisallow: /researcher\nDisallow: /api/\n${host ? `\nSitemap: ${host}/sitemap.xml\n` : ""}`);
  if (host) writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${host}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`);
  console.log(`prerendered the landing page (${(landing.length / 1024).toFixed(0)} KB)${host ? `, address ${host}` : " (no SITE_URL: canonical and sitemap are added on Vercel)"}`);
} finally { await server.close(); }
