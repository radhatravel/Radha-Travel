import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function toAdminHtml(html: string): string {
  return html
    .replace(
      'href="/manifest.webmanifest"',
      'href="/admin-manifest.webmanifest"'
    )
    .replace(
      '<meta name="apple-mobile-web-app-title" content="Radha Travel" />',
      '<meta name="apple-mobile-web-app-title" content="Radha Admin" />'
    )
    .replace(
      /<title>[\s\S]*?<\/title>/,
      "<title>Radha Admin | Radha Travel CRM</title>"
    )
    .replace(
      "</head>",
      '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
    );
}

/**
 * Generates dedicated `/admin` HTML (`dist/admin.html` & `dist/admin/index.html`)
 * pointing to `/admin-manifest.webmanifest` so Chrome/Android/iOS install
 * `/admin` as its own standalone Admin PWA rather than the public landing page.
 */
function adminPwaHtmlPlugin(): Plugin {
  let outDir = resolve(process.cwd(), "dist");

  return {
    name: "admin-pwa-html",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml(html, ctx) {
      const reqUrl = ctx.originalUrl || ctx.path || "";
      const cleanPath = reqUrl.split("?")[0].replace(/\/+$/, "");
      if (cleanPath === "/admin" || cleanPath === "/crm") {
        return toAdminHtml(html);
      }
      return html;
    },
    closeBundle() {
      const indexPath = resolve(outDir, "index.html");
      if (!existsSync(indexPath)) return;
      const adminHtml = toAdminHtml(readFileSync(indexPath, "utf8"));
      writeFileSync(resolve(outDir, "admin.html"), adminHtml, "utf8");
      const adminDir = resolve(outDir, "admin");
      mkdirSync(adminDir, { recursive: true });
      writeFileSync(resolve(adminDir, "index.html"), adminHtml, "utf8");
    },
  };
}

/** Rewrites Open Graph URLs to the active HTTPS tunnel host during dev/preview. */
function dynamicOgOriginPlugin(): Plugin {
  const applyMiddleware = (
    middlewares: {
      use: (
        fn: (req: unknown, res: unknown, next: () => void) => void
      ) => void;
    }
  ) => {
    middlewares.use((req, res, next) => {
      const headers = (
        req as { headers?: Record<string, string | string[] | undefined> }
      ).headers;
      const host = typeof headers?.host === "string" ? headers.host : "";
      const proto = headers?.["x-forwarded-proto"];
      const isHttpsTunnel =
        Boolean(host) &&
        (proto === "https" || host.endsWith(".trycloudflare.com"));
      if (isHttpsTunnel) {
        const response = res as {
          getHeader: (name: string) => unknown;
          removeHeader?: (name: string) => void;
          end: (...args: unknown[]) => unknown;
        };
        const origEnd = response.end.bind(res);
        response.end = (chunk?: unknown, encoding?: unknown, cb?: unknown) => {
          const contentType = String(response.getHeader("content-type") ?? "");
          if (typeof chunk === "string" && contentType.includes("text/html")) {
            const rewritten = chunk.replaceAll(
              "https://radha-travel.pages.dev",
              `https://${host}`
            );
            response.removeHeader?.("content-length");
            return origEnd(rewritten, encoding, cb);
          }
          return origEnd(chunk, encoding, cb);
        };
      }
      next();
    });
  };

  return {
    name: "dynamic-og-origin",
    configureServer(server) {
      applyMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      applyMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), dynamicOgOriginPlugin(), adminPwaHtmlPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          "motion-vendor": ["framer-motion"],
          "icons-vendor": ["lucide-react"],
        },
      },
    },
  },
  server: {
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
});
