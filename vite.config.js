import { defineConfig } from "vite";

// In dev, run the serverless functions in api/ locally (the same files Vercel runs), and serve /researcher.
function localApi() {
  return {
    name: "local-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [path] = (req.url || "").split("?");
        const m = path.match(/^\/api\/([a-z]+)$/);
        if (!m) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.js`);
          const chunks = [];
          for await (const c of req) chunks.push(c);
          const raw = Buffer.concat(chunks).toString();
          // Like Vercel: a body that is not valid JSON makes reading req.body throw, which the handlers turn into a 400.
          const parsed = (() => { try { return (req.headers["content-type"] || "").includes("json") && raw ? JSON.parse(raw) : raw; } catch { return undefined; } })();
          Object.defineProperty(req, "body", { get() { if (parsed === undefined) throw new Error("Invalid JSON"); return parsed; }, configurable: true });
          res.status = (code) => ((res.statusCode = code), res);
          res.json = (obj) => (res.setHeader("content-type", "application/json"), res.end(JSON.stringify(obj)));
          await mod.default(req, res);
        } catch (err) {
          if (/Failed to load url/.test(String(err))) return next();
          console.error("[api]", err);
          res.statusCode = 500;
          res.end("API error");
        }
      });
      server.middlewares.use((req, _res, next) => {
        const [path, query = ""] = (req.url || "").split("?");
        if (path === "/researcher") req.url = `/researcher.html${query ? `?${query}` : ""}`;
        next();
      });
    },
  };
}

// The two fonts the first page needs (Fraunces for headings, Inter for text, Latin subsets) are fetched at once, not after the CSS is read.
function preloadFonts() {
  return {
    name: "preload-fonts",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle || !ctx.filename?.endsWith("index.html")) return html;
        const tags = Object.keys(ctx.bundle)
          .filter((f) => /(fraunces-latin-opsz-(normal|italic)|inter-latin-wght-normal)-[\w-]+\.woff2$/.test(f))
          .map((f) => `    <link rel="preload" as="font" type="font/woff2" href="/${f}" crossorigin />`).join("\n");
        return tags ? html.replace("</head>", `${tags}\n  </head>`) : html;
      },
    },
  };
}

export default defineConfig({
  plugins: [localApi(), preloadFonts()],
  // Preact with its React compatibility layer: the same code, about a tenth of the JavaScript to download and run.
  esbuild: { jsx: "automatic", jsxImportSource: "preact" },
  oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
  resolve: {
    alias: {
      react: "preact/compat", "react-dom/test-utils": "preact/test-utils", "react-dom/client": "preact/compat/client", "react-dom": "preact/compat",
      "react/jsx-runtime": "preact/jsx-runtime", "react/jsx-dev-runtime": "preact/jsx-dev-runtime",
    },
  },
  build: { rollupOptions: { input: { main: "index.html", researcher: "researcher.html" } } },
});
