/**
 * Synchronous audio unlock. Call prime() directly inside the gate click (or the sound toggle tap):
 * iOS loses the user gesture across an await. Kept tiny: it ships in the initial bundle.
 */
import { bless, silentSrc } from '../media/pool';

let ctx: AudioContext | null = null;
let keepAlive: HTMLAudioElement | null = null;

type AudioSessionNav = Navigator & { audioSession?: { type: string } };

export function getContext(): AudioContext | null {
  return ctx;
}

export function prime(): AudioContext {
  const nav = navigator as AudioSessionNav;
  // iOS 17+: play through the ringer/silent switch like a media app.
  try {
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch {
    /* ignore */
  }
  if (!ctx || ctx.state === 'closed') {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctx({ latencyHint: 'playback' });
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  try {
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
  } catch {
    /* ignore */
  }
  // Older iOS without navigator.audioSession: a looping silent <audio> moves the page into the
  // "playback" category so Web Audio is audible with the silent switch on.
  if (!nav.audioSession && /iP(hone|ad|od)|Macintosh.*Mobile/.test(navigator.userAgent) && !keepAlive) {
    keepAlive = document.createElement('audio');
    keepAlive.setAttribute('x-webkit-airplay', 'deny');
    keepAlive.loop = true;
    keepAlive.src = silentSrc();
    keepAlive.play().catch(() => {});
  }
  bless();
  return ctx;
}

export default prime;
