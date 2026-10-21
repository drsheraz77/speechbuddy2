import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const collectorSource = readFileSync(resolve(import.meta.dirname, "../client/public/__manus__/debug-collector.js"), "utf8");

describe("managed preview debug reporting", () => {
  it("suppresses only the unavailable Vite HMR message for managed preview URLs", () => {
    expect(collectorSource).toContain("isManagedPreviewViteHmrMessage");
    expect(collectorSource).toContain('location.search.indexOf("from_webdev=1")');
    expect(collectorSource).toContain('lowerMessage.indexOf("[vite]")');
    expect(collectorSource).toContain('lowerMessage.indexOf("websocket")');
    expect(collectorSource).toContain('lowerMessage.indexOf("closed without opened")');
    expect(collectorSource).toContain('method === "error" && isManagedPreviewViteHmrMessage(args)');
  });

  it("keeps the general console and uncaught-error reporting paths intact", () => {
    expect(collectorSource).toContain("store.consoleLogs.push(entry)");
    expect(collectorSource).toContain("originalConsole[method].apply(console, args)");
    expect(collectorSource).toContain('window.addEventListener("error"');
    expect(collectorSource).toContain('window.addEventListener("unhandledrejection"');
  });
});
