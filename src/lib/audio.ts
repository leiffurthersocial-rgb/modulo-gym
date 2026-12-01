/**
 * Web Audio beeps. iOS only allows audio after a user gesture, so
 * `installAudioUnlock()` primes the AudioContext on the first tap.
 */
let ctx: AudioContext | null = null;

type AudioCtor = typeof AudioContext;

function getCtx(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor: AudioCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  return ctx;
}

function unlock() {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  // Play one silent sample: required by older iOS to fully unlock output.
  const buffer = c.createBuffer(1, 1, 22050);
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.connect(c.destination);
  src.start(0);
}

export function installAudioUnlock() {
  const handler = () => unlock();
  // Re-run on every gesture: iOS suspends the context after backgrounding.
  window.addEventListener('pointerdown', handler, { passive: true });
  window.addEventListener('keydown', handler);
}

/** Three short rising beeps. */
export function playRestDoneBeep() {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  const t0 = c.currentTime + 0.02;
  [880, 880, 1320].forEach((freq, i) => {
    const start = t0 + i * 0.22;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.5, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (i === 2 ? 0.32 : 0.15));
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.35);
  });
}
