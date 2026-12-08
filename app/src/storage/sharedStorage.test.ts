import { afterEach, describe, expect, it, vi } from "vitest";
import { checkSharedAccess, isSharedServiceUnavailable } from "./sharedStorage";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("shared login availability", () => {
  it("preserves explicit server rejection and requires a boolean reply", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json(false))
      .mockResolvedValueOnce(Response.json({ allowed: true }));
    vi.stubGlobal("fetch", fetch);

    await expect(checkSharedAccess("test", "test-password")).resolves.toBe(false);
    const invalidReply = await checkSharedAccess("test", "test-password").catch(error => error);
    expect(invalidReply).toMatchObject({ kind: "response" });
    expect(isSharedServiceUnavailable(invalidReply)).toBe(false);
  });

  it.each([401, 403, 429, 503, 540])("handles HTTP %i using the status even with an unreadable body", async status => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      status,
      text: () => Promise.reject(new TypeError("stream interrupted")),
    }));
    const error = await checkSharedAccess("test", "test-password").catch(error => error);
    expect(error).toMatchObject({ kind: "http", status });
    expect(isSharedServiceUnavailable(error)).toBe(status >= 500);
  });

  it("aborts a stalled login request and classifies it as a timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url, { signal }: RequestInit) => new Promise((_resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
    })));

    const result = checkSharedAccess("test", "test-password").catch(error => error);
    await vi.advanceTimersByTimeAsync(8_000);
    const error = await result;
    expect(error).toMatchObject({ kind: "timeout" });
    expect(isSharedServiceUnavailable(error)).toBe(true);
  });
});
