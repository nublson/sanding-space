import {
  type SoundName as Cue,
  type PlayOptions,
  play,
  setEnabled,
  setTheme,
} from "cuelume";

export type SoundName = "tap" | "page" | "toggle-on" | "toggle-off" | "hover";

const STORAGE_KEY = "sanding:muted";
const THROTTLE_MS = 60;

// Every interface sound is one material: a premium trackpad press.
setTheme("press");

const cues: Record<SoundName, [cue: Cue, options?: PlayOptions]> = {
  tap: ["tap"],
  page: ["open"],
  "toggle-on": ["toggle", { direction: "forward" }],
  "toggle-off": ["toggle", { direction: "back" }],
  // Far quieter than a press: rows are entered in bursts. Only sidebar items
  // on fine pointers play it (SoundRoot).
  hover: ["select", { emphasis: "subtle", volume: 0.35 }],
};

/** The mute when storage refused it: it still holds for this page view. */
let unsavedMute: boolean | undefined;

export function isMuted(): boolean {
  if (typeof window === "undefined") return false;
  if (unsavedMute !== undefined) return unsavedMute;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    unsavedMute = undefined;
  } catch {
    unsavedMute = muted;
  }
  setEnabled(!muted);
}

export function applySavedMute(): void {
  if (isMuted()) setEnabled(false);
}

/**
 * Wraps a sound so it stays silent while the site is muted and can't restart
 * within the throttle.
 */
export function gated(sound: () => void): () => void {
  let last: number | undefined;
  return () => {
    if (typeof window === "undefined" || isMuted()) return;
    const now = Date.now();
    if (last !== undefined && now - last < THROTTLE_MS) return;
    last = now;
    sound();
  };
}

const players = Object.fromEntries(
  Object.entries(cues).map(([name, [cue, options]]) => [
    name,
    gated(() => play(cue, options)),
  ]),
) as Record<SoundName, () => void>;

export function playSound(name: SoundName): void {
  players[name]();
}
