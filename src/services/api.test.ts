import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("API authorization events", () => {
  it("dispatches the permission key on a permission 403 without logging out", async () => {
    const target = new EventTarget();
    vi.stubGlobal("window", target);
    const forbidden = vi.fn();
    const unauthorized = vi.fn();
    target.addEventListener("permission-forbidden", forbidden);
    target.addEventListener("unauthorized", unauthorized);

    await expect(api.get("/orders", {
      adapter: () => Promise.reject({ response: { status: 403, data: { error: "forbidden", permission: "create_order" } } }),
    })).rejects.toBeDefined();
    expect(forbidden).toHaveBeenCalledOnce();
    expect((forbidden.mock.calls[0][0] as CustomEvent).detail).toEqual({ permission: "create_order" });
    expect(unauthorized).not.toHaveBeenCalled();
  });

  it("does not treat unrelated 403 or network errors as logout events", async () => {
    const target = new EventTarget();
    vi.stubGlobal("window", target);
    const forbidden = vi.fn();
    const unauthorized = vi.fn();
    target.addEventListener("permission-forbidden", forbidden);
    target.addEventListener("unauthorized", unauthorized);

    await expect(api.get("/orders", {
      adapter: () => Promise.reject({ response: { status: 403, data: { error: "other" } } }),
    })).rejects.toBeDefined();
    await expect(api.get("/orders", {
      adapter: () => Promise.reject({ code: "ERR_NETWORK" }),
    })).rejects.toBeDefined();
    expect(forbidden).not.toHaveBeenCalled();
    expect(unauthorized).not.toHaveBeenCalled();
  });

  it("still dispatches unauthorized for a 401", async () => {
    const target = new EventTarget();
    vi.stubGlobal("window", target);
    const unauthorized = vi.fn();
    target.addEventListener("unauthorized", unauthorized);
    await expect(api.get("/orders", {
      adapter: () => Promise.reject({ response: { status: 401 } }),
    })).rejects.toBeDefined();
    expect(unauthorized).toHaveBeenCalledOnce();
  });
});
