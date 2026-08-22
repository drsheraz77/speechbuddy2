import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    getExerciseCompletionKeys: vi.fn(),
    recordExerciseCompletion: vi.fn(),
  };
});

function makeCtx(userId = 41): TrpcContext {
  return {
    user: {
      id: userId,
      openId: "exercise-progress-test",
      name: "Test Parent",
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

describe("exerciseProgress", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const db = await import("./db");
    vi.mocked(db.getExerciseCompletionKeys).mockResolvedValue(["rhyming", "pictures"]);
    vi.mocked(db.recordExerciseCompletion).mockResolvedValue({ created: true });
  });

  it("returns the authenticated user's completed exercise keys", async () => {
    const db = await import("./db");
    const caller = appRouter.createCaller(makeCtx());

    await expect(caller.exerciseProgress.get()).resolves.toEqual({
      completedKeys: ["rhyming", "pictures"],
    });
    expect(db.getExerciseCompletionKeys).toHaveBeenCalledWith(41);
  });

  it("records a valid section once and returns the refreshed completion checklist", async () => {
    const db = await import("./db");
    vi.mocked(db.getExerciseCompletionKeys).mockResolvedValueOnce(["rhyming", "pictures"]);

    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.exerciseProgress.complete({ exerciseKey: "twisters" });

    expect(db.recordExerciseCompletion).toHaveBeenCalledWith(41, "twisters");
    expect(result).toEqual({
      created: true,
      completedKeys: ["rhyming", "pictures"],
    });
  });

  it("rejects unrecognised exercise keys", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.exerciseProgress.complete({ exerciseKey: "unknown" } as never)).rejects.toThrow();
  });
});
