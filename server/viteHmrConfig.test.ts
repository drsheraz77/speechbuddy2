import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const viteMiddlewareSource = readFileSync(resolve(import.meta.dirname, "_core/vite.ts"), "utf8");

describe("managed preview Vite configuration", () => {
  it("disables unsupported HMR WebSockets while retaining middleware mode", () => {
    expect(viteMiddlewareSource).toContain("middlewareMode: true");
    expect(viteMiddlewareSource).toContain("hmr: false");
    expect(viteMiddlewareSource).toContain('app.use("/@vite/client"');
    expect(viteMiddlewareSource).toContain("Managed preview HMR disabled");
    expect(viteMiddlewareSource).toContain("export function createHotContext");
    expect(viteMiddlewareSource).toContain("export function updateStyle");
    expect(viteMiddlewareSource).toContain("export function removeStyle");
    expect(viteMiddlewareSource).toContain("globalThis.__vite__updateStyle");
    expect(viteMiddlewareSource).toContain("managed preview proxies HTTP");
    expect(viteMiddlewareSource).not.toContain("hmr: { server }");
  });

  it("removes the injected Vite client from proxied preview HTML", () => {
    expect(viteMiddlewareSource).toContain("const transformedPage = await vite.transformIndexHtml");
    expect(viteMiddlewareSource).toContain("src=\"/@vite/client\"");
    expect(viteMiddlewareSource).toContain("manual refresh continue to work");
    const viteConfigSource = readFileSync(resolve(import.meta.dirname, "../vite.config.ts"), "utf8");
    expect(viteConfigSource).toContain("managed-preview-css-compat");
    expect(viteConfigSource).toContain('enforce: "post"');
    expect(viteConfigSource).toContain("code.replace(/import\\.meta\\.hot\\.accept");
  });
});
