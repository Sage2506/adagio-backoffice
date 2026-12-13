import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoadingSpinner } from "./loadingSpiner";

const state = vi.hoisted(() => ({
  progress: 0,
  effect: undefined as (() => () => void) | undefined,
}));

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: () => [state.progress, (update: (previous: number) => number) => {
    state.progress = update(state.progress);
  }],
  useEffect: (effect: () => () => void) => { state.effect = effect; },
}));

describe("LoadingSpinner progress", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    state.progress = 0;
    state.effect = undefined;
  });

  it("shows nonlinear progress up to 99% at 60 seconds and stops", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    const render = () => renderToStaticMarkup(<LoadingSpinner message="Checking your session..." />);

    expect(render()).toContain('aria-valuenow="0"');
    if (!state.effect) throw new Error("Progress effect was not registered");
    const cleanup = state.effect();

    vi.advanceTimersByTime(15_000);
    expect(state.progress).toBe(43);
    expect(render()).toContain("This is taking longer than expected.");
    const nextPhase = renderToStaticMarkup(<LoadingSpinner message="Loading your page..." />);
    expect(nextPhase).toContain("Loading your page...");
    expect(nextPhase).toContain('aria-valuenow="43"');
    vi.advanceTimersByTime(15_000);
    expect(state.progress).toBe(74);
    vi.advanceTimersByTime(29_900);
    expect(state.progress).toBe(98);
    vi.advanceTimersByTime(100);
    expect(render()).toContain('aria-valuenow="99"');
    expect(render()).toContain("99%");
    expect(vi.getTimerCount()).toBe(0);
    cleanup();
  });

  it("cleans up the timer when unmounted", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    renderToStaticMarkup(<LoadingSpinner message="Checking your session..." />);
    if (!state.effect) throw new Error("Progress effect was not registered");
    const cleanup = state.effect();
    cleanup();

    vi.advanceTimersByTime(60_000);
    expect(state.progress).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
