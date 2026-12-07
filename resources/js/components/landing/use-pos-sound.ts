import { useCallback, useRef, useState } from 'react';

export type PosSound = 'beep' | 'chime';

/** Tiny Web Audio beeps for the demo registers. Only plays after a click. */
export function usePosSound() {
    const [enabled, setEnabled] = useState(true);
    const ctx = useRef<AudioContext | null>(null);

    const play = useCallback(
        (type: PosSound = 'beep') => {
            if (!enabled) {
                return;
            }

            try {
                ctx.current ??= new AudioContext();

                const audio = ctx.current;

                void audio.resume();

                const osc = audio.createOscillator();
                const gain = audio.createGain();
                const now = audio.currentTime;

                osc.connect(gain);
                gain.connect(audio.destination);

                if (type === 'beep') {
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(1046.5, now);
                    gain.gain.setValueAtTime(0.08, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                    osc.start(now);
                    osc.stop(now + 0.09);
                } else {
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(587.33, now);
                    osc.frequency.setValueAtTime(880, now + 0.11);
                    gain.gain.setValueAtTime(0.12, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                    osc.start(now);
                    osc.stop(now + 0.35);
                }
            } catch {
                // Audio can be blocked; the demo works without it.
            }
        },
        [enabled],
    );

    const toggle = useCallback(() => setEnabled((e) => !e), []);

    return { enabled, play, toggle };
}
