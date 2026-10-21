import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    // The managed preview proxies HTTP to this Express server but does not
    // reliably forward Vite's direct WebSocket endpoint. Disable HMR in this
    // middleware setup so preview users do not receive repeated socket errors.
    // File changes still refresh through the managed development-server cycle.
    hmr: false,
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: serverOptions,
    appType: "custom",
  });

  // The managed preview has no WebSocket proxy. Vite may still serve its
  // client module even with HMR disabled, so return a harmless module before
  // Vite middleware can expose a reconnecting WebSocket client.
  app.use("/@vite/client", (_req, res) => {
    res.status(200).type("application/javascript").send(`
      // Managed preview HMR disabled; refresh manually.
      const noop = () => {};
      export function updateStyle(id, css) {
        let style = document.querySelector('style[data-vite-dev-id="' + id + '"]');
        if (!style) {
          style = document.createElement('style');
          style.setAttribute('data-vite-dev-id', id);
          document.head.appendChild(style);
        }
        style.textContent = css;
      }
      export function removeStyle(id) {
        document.querySelector('style[data-vite-dev-id="' + id + '"]')?.remove();
      }
      export function createHotContext() {
        return { accept: noop, dispose: noop, prune: noop, on: noop, off: noop, send: noop, invalidate: noop };
      }
      globalThis.__vite__updateStyle = updateStyle;
      globalThis.__vite__removeStyle = removeStyle;
    `);
  });
  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const transformedPage = await vite.transformIndexHtml(url, template);
      // Vite still injects its HMR client into transformed HTML in middleware
      // mode. The managed preview has no WebSocket proxy for that client, so
      // omit the injected script after transformation. Module loading and
      // manual refresh continue to work without the unavailable HMR channel.
      const page = transformedPage.replace(
        '<script type="module" src="/@vite/client"></script>',
        ""
      );
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.use(express.static(distPath));

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
