import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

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
  plugins: [react(), tailwindcss(), dynamicOgOriginPlugin()],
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
