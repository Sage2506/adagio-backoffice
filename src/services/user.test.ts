import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { logIn } from "./user";

afterEach(() => vi.restoreAllMocks());

describe("logIn", () => {
  it("surfaces the new password challenge instead of logging in", async () => {
    vi.spyOn(api, "post").mockResolvedValue({ status: 200, data: { challenge: "NEW_PASSWORD_REQUIRED", session: "session" } });
    await expect(logIn({ user: { email: "new@example.com", password: "temp" } }))
      .resolves.toEqual({ success: false, challenge: "NEW_PASSWORD_REQUIRED", session: "session", errors: [] });
  });

  it("preserves successful and failed login results", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValueOnce({ status: 200, data: { success: true } }).mockRejectedValueOnce(new Error("Login failed"));
    await expect(logIn({ user: { email: "a@example.com", password: "pw" } })).resolves.toEqual({ success: true, errors: [] });
    await expect(logIn({ user: { email: "a@example.com", password: "pw" } })).resolves.toEqual({ success: false, errors: [{ msj: "Login failed" }] });
    expect(post).toHaveBeenCalledTimes(2);
  });
});
