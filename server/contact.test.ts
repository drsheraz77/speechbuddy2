import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

vi.mock("./_core/notification", () => ({ notifyOwner: vi.fn().mockResolvedValue(true) }));

function makeCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const root = resolve(import.meta.dirname, "..");
const routerSource = readFileSync(resolve(root, "server/routers.ts"), "utf8");
const aboutSource = readFileSync(resolve(root, "client/src/pages/AboutUs.tsx"), "utf8");
const contactSource = readFileSync(resolve(root, "client/src/pages/ContactUs.tsx"), "utf8");
const appSource = readFileSync(resolve(root, "client/src/App.tsx"), "utf8");

describe("Contact Us and About Us", () => {
  it("registers a public contact route with the requested destination and bounded fields", () => {
    expect(routerSource).toContain("contact: router");
    expect(routerSource).toContain("docsheraz@gmail.com");
    expect(routerSource).toContain("enforceContactRateLimit");
    expect(contactSource).toContain("Do not send private health information");
    expect(appSource).toContain('path="/contact"');
  });

  it("delivers a validated message through the owner notification channel", async () => {
    const { appRouter } = await import("./routers");
    const { notifyOwner } = await import("./_core/notification");
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.contact.submit({
      name: "A Parent",
      email: "parent@example.com",
      subject: "A practice question",
      message: "I would like to ask about using the story activities.",
      website: "",
    })).resolves.toEqual({ accepted: true });
    expect(vi.mocked(notifyOwner)).toHaveBeenCalledWith(expect.objectContaining({
      title: "SpeechBuddy contact form: A practice question",
      content: expect.stringContaining("To: docsheraz@gmail.com"),
    }));
  });

  it("rejects short messages and includes the public-health-physician origin story", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.contact.submit({
      name: "A Parent",
      email: "parent@example.com",
      subject: "Question",
      message: "Too short",
      website: "",
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(aboutSource).toContain("public health physician");
    expect(aboutSource).toContain("children who have difficulty speaking");
    expect(aboutSource).toContain("not a diagnosis or replacement for care");
  });
});
