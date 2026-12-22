import { hzToMidi } from './music';
import { detectPitch, PitchResult, YinOptions } from './yin';

/** Clarity from which a reading is one clean tone, with nothing else sounding under it. */
const CLEAN = 0.95;
/** Semitones within which two readings are the same note. */
const SAME = 0.4;
/** Clean frames in a row that make a note one that can ring on. */
const STEADY_FRAMES = 4;
/** Frames (about a second) for which a note may ring on after it was last heard clean. */
const RING_FRAMES = 45;
/** Fraction of the loudness that must be left once the ringing note is taken out, or nothing new is sounding. */
const MIN_LEFT = 0.3;
/** How close the new note must be to clean once the ringing note is taken out. */
const MIN_CLARITY = 0.85;
/** How far from clean an octave lower may read, as a share of the higher reading's, to be the true pitch. */
const OCTAVE_CLEANER = 0.3;
/** Samples the last note may be shifted by: one period of the lowest pitch heard (70 Hz at 48 kHz). */
export const MAX_PERIOD = 700;

/**
 * Hears a new note through the ringing of the one before it.
 *
 * In a room with an echo, a note goes on sounding under the next, and the two
 * together read as a pitch that is neither, or as none. A steady tone repeats
 * exactly after one period, so taking away the sound of one period earlier
 * silences it, with all its harmonics, and leaves the new note to be heard alone.
 */
export class RingingFilter {
  /** The last note heard clean, as MIDI. */
  private ringing: number | null = null;
  private since = 0;
  /** The note heard clean before that one, which may still be echoing too. */
  private older: number | null = null;
  private steady = { midi: 0, count: 0 };

  /**
   * Reads the pitch of the last `length` samples of `audio`, which must hold
   * `MAX_PERIOD` samples more before them.
   */
  detect(audio: Float32Array, length: number, sampleRate: number, options: YinOptions): PitchResult | null {
    const raw = detectPitch(audio.subarray(audio.length - length), sampleRate, options);
    const midi = raw ? hzToMidi(raw.hz) : null;
    if (++this.since > RING_FRAMES) this.ringing = this.older = null;

    if (raw && midi !== null && raw.clarity >= CLEAN && this.ringing !== null && Math.abs(midi - this.ringing) <= SAME) {
      this.ringing = midi;
      this.since = 0;
      return raw;
    }
    const heard = this.ringing === null ? null : this.without(this.ringing, audio, length, sampleRate, options);
    if (heard && (!raw || heard.clarity > raw.clarity)) {
      const alone = hzToMidi(heard.hz);
      // only a clean reading that agrees shows the old note has died away
      const echo =
        midi !== null &&
        this.older !== null &&
        Math.abs(midi - this.ringing!) <= SAME &&
        Math.abs(alone - this.older) <= 2 * SAME;
      if (!echo && (midi === null || Math.abs(alone - midi) > SAME)) {
        this.steady.count = 0;
        return heard;
      }
    }
    if (raw && midi !== null) this.follow(midi, raw.clarity);
    return raw;
  }

  /** Counts how long a clean note has held, until it is one that could ring on. */
  private follow(midi: number, clarity: number): void {
    const holds = clarity >= CLEAN && Math.abs(midi - this.steady.midi) <= SAME;
    this.steady = { midi, count: holds ? this.steady.count + 1 : 1 };
    if (this.steady.count >= STEADY_FRAMES) {
      if (this.ringing !== null && Math.abs(midi - this.ringing) > SAME) this.older = this.ringing;
      this.ringing = midi;
      this.since = 0;
    }
  }

  /** The pitch left when the ringing note is taken out, or null if nothing clear is. */
  private without(
    ringing: number,
    audio: Float32Array,
    length: number,
    sampleRate: number,
    options: YinOptions,
  ): PitchResult | null {
    const period = sampleRate / (440 * 2 ** ((ringing - 69) / 12));
    const whole = Math.floor(period);
    if (whole + 1 > audio.length - length) return null;
    const part = period - whole;
    const left = new Float32Array(length);
    let before = 0;
    let after = 0;
    for (let i = 0, at = audio.length - length; i < length; i++, at++) {
      left[i] = audio[at] - ((1 - part) * audio[at - whole] + part * audio[at - whole - 1]);
      before += audio[at] * audio[at];
      after += left[i] * left[i];
    }
    if (after < MIN_LEFT * MIN_LEFT * before) return null;
    let heard = detectPitch(left, sampleRate, options);
    // taking a note out can leave the new one's second harmonic the louder, which reads an octave high
    const deeper = heard && detectPitch(left, sampleRate, { ...options, threshold: OCTAVE_CLEANER * (1 - heard.clarity) });
    if (heard && deeper && Math.abs(hzToMidi(heard.hz) - hzToMidi(deeper.hz) - 12) < 1) heard = deeper;
    return heard && heard.clarity >= MIN_CLARITY && Math.abs(hzToMidi(heard.hz) - ringing) > SAME ? heard : null;
  }
}
