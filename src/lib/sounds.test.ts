import { beforeEach, describe, expect, it, vi } from "vitest";

const play = vi.fn();
const setEnabled = vi.fn();
const setTheme = vi.fn();

vi.mock("cuelume", () => ({
  play: (...args: unknown[]) => play(...args),
  setEnabled: (enabled: boolean) => setEnabled(enabled),
  setTheme: (theme: string) => setTheme(theme),
}));

async function load() {
  vi.resetModules();
  return import("./sounds");
}

describe("sounds", () => {
  beforeEach(() => {
    localStorage.clear();
    play.mockClear();
    setEnabled.mockClear();
    setTheme.mockClear();
    vi.useFakeTimers();
  });

  it("plays each sound as its cue in the press theme", async () => {
    const { playSound } = await load();
    expect(setTheme).toHaveBeenCalledWith("press");
    const names = ["tap", "page", "toggle-on", "toggle-off", "hover"] as const;
    for (const n of names) {
      playSound(n);
    }
    expect(play.mock.calls).toEqual([
      ["tap", undefined],
      ["open", undefined],
      ["toggle", { direction: "forward" }],
      ["toggle", { direction: "back" }],
      ["select", { emphasis: "subtle", volume: 0.35 }],
    ]);
  });

  it("throttles repeats", async () => {
    const { playSound } = await load();
    playSound("tap");
    playSound("tap");
    expect(play).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(61);
    playSound("tap");
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("mute", async () => {
    const { playSound, setMuted, isMuted } = await load();
    expect(isMuted()).toBe(false);
    setMuted(true);
    expect(setEnabled).toHaveBeenCalledWith(false);
    expect(localStorage.getItem("sanding:muted")).toBe("1");
    expect(isMuted()).toBe(true);
    playSound("tap");
    expect(play).not.toHaveBeenCalled();
    setMuted(false);
    expect(setEnabled).toHaveBeenLastCalledWith(true);
    expect(isMuted()).toBe(false);
  });

  it("gates a demo's own sound with the site mute", async () => {
    const { gated, setMuted } = await load();
    const own = vi.fn();
    const playOwn = gated(own);
    setMuted(true);
    playOwn();
    expect(own).not.toHaveBeenCalled();
    setMuted(false);
    playOwn();
    playOwn();
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("keeps the mute for this page view when storage is unavailable", async () => {
    const { gated, isMuted, setMuted } = await load();
    const own = vi.fn();
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    try {
      setMuted(true);
      expect(isMuted()).toBe(true);
      gated(own)();
      expect(own).not.toHaveBeenCalled();
      setMuted(false);
      expect(isMuted()).toBe(false);
    } finally {
      setItem.mockRestore();
    }
  });

  it("applySavedMute silences only when saved as muted", async () => {
    const { applySavedMute } = await load();
    applySavedMute();
    expect(setEnabled).not.toHaveBeenCalled();
    localStorage.setItem("sanding:muted", "1");
    applySavedMute();
    expect(setEnabled).toHaveBeenCalledWith(false);
  });
});
