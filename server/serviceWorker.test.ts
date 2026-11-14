import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const serviceWorkerSource = readFileSync(resolve(import.meta.dirname, "../client/public/sw.js"), "utf8");

describe("preview service-worker cache safety", () => {
  it("uses a new cache version and clears legacy SpeechBuddy caches on activation", () => {
    expect(serviceWorkerSource).toContain('CACHE_NAME = "speechbuddy-practice-v3"');
    expect(serviceWorkerSource).toContain('key.startsWith("speechbuddy-practice-") && key !== CACHE_NAME');
    expect(serviceWorkerSource).toContain("caches.delete(key)");
    expect(serviceWorkerSource).toContain("self.clients.claim()");
  });

  it("caches lesson routes and falls back to the cached shell when offline", () => {
    expect(serviceWorkerSource).toContain('"/lessons"');
    expect(serviceWorkerSource).toContain('"/stories"');
    expect(serviceWorkerSource).toContain('"/word-paths"');
    expect(serviceWorkerSource).toContain('"/daily-practice"');
    expect(serviceWorkerSource).toContain('"/target-sound-path"');
    expect(serviceWorkerSource).toContain('"/communication-supports"');
    expect(serviceWorkerSource).toContain('event.request.mode === "navigate"');
    expect(serviceWorkerSource).toContain('caches.match(event.request)');
  });

  it("does not cache Vite development client modules", () => {
    expect(serviceWorkerSource).toContain('url.pathname === "/@vite/client"');
    expect(serviceWorkerSource).toContain('url.pathname.startsWith("/@fs/")');
    expect(serviceWorkerSource).toContain('url.pathname.startsWith("/src/")');
    expect(serviceWorkerSource).toContain("shouldAlwaysUseNetwork(event.request, url)");
  });
});
