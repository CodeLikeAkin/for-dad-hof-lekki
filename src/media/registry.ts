/** Late binding between the player (app chunk) and the audio engine (lazy chunk). */
import type { AudioEngine } from '../core/contracts';

let engine: AudioEngine | null = null;
export const setEngine = (e: AudioEngine | null) => void (engine = e);
export const getEngine = () => engine;
