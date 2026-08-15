import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const deletionRequest = {
  id: 1,
  userId: 1,
  status: "requested",
  requestedAt: new Date("2026-08-15T12:00:00.000Z"),
  resolvedAt: null,
};

vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    createAccountDeletionRequest: vi.fn(),
    getPendingAccountDeletionRequest: vi.fn(),
  };
});

vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

function makeCtx(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "parent-open-id",
      name: "Parent Example",
      email: "parent@example.com",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("profile.requestAccountDeletion", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a deletion request and notifies the owner after typed confirmation", async () => {
    const { createAccountDeletionRequest } = await import("./db");
    const { notifyOwner } = await import("./_core/notification");
    vi.mocked(createAccountDeletionRequest).mockResolvedValue({ request: deletionRequest, created: true });

    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.profile.requestAccountDeletion({ confirmation: "DELETE" });

    expect(result).toMatchObject({ created: true, status: "requested" });
    expect(vi.mocked(createAccountDeletionRequest)).toHaveBeenCalledWith(1);
    expect(vi.mocked(notifyOwner)).toHaveBeenCalledWith(
      expect.objectContaining({ title: "SpeechBuddy account deletion request" })
    );
  });

  it("reports an existing request without creating a second owner notification", async () => {
    const { createAccountDeletionRequest } = await import("./db");
    const { notifyOwner } = await import("./_core/notification");
    vi.mocked(createAccountDeletionRequest).mockResolvedValue({ request: deletionRequest, created: false });

    const { appRouter } = await import("./routers");
    const result = await appRouter.createCaller(makeCtx()).profile.requestAccountDeletion({ confirmation: "DELETE" });

    expect(result.created).toBe(false);
    expect(vi.mocked(notifyOwner)).not.toHaveBeenCalled();
  });

  it("rejects requests without the explicit DELETE confirmation", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller(makeCtx());

    await expect(
      caller.profile.requestAccountDeletion({ confirmation: "KEEP" as "DELETE" })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
