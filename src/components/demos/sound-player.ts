import {
  defineSound,
  type PlayOptions,
  type SoundDefinition,
} from "@web-kits/audio";
import { gated } from "@/lib/sounds";

const PLAY_OPTIONS: PlayOptions = { jitter: { detune: 30, volume: 0.08 } };

/**
 * A demo's own sound, for effects the interface sounds don't cover. Defined on
 * first play, so importing it on the server never touches the Web Audio API.
 * Muted and throttled like every interface sound.
 */
export function soundPlayer(definition: SoundDefinition): () => void {
  let play: ReturnType<typeof defineSound> | undefined;
  return gated(() => {
    play ??= defineSound(definition);
    play(PLAY_OPTIONS);
  });
}
