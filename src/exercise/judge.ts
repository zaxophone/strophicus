import type { SungNote } from '../pitch/noteSegmenter';

export type NoteStatus = 'ok' | 'off' | 'pending';
/**
 * How a note's length was: fine, clipped, dragged, or wrong at a half bar
 * (no rest was left, or the note ran on into the rest).
 */
export type NoteTiming = 'ok' | 'short' | 'long' | 'rest' | 'cut';

export interface NoteResult {
  status: NoteStatus;
  /** Where the melody puts this note, in semitones above the first note sung. */
  expected: number;
  /** Where the note was actually sung, in semitones above the first note. */
  sung: number | null;
  /** Sung minus expected, in cents; positive means too high. */
  errorCents: number | null;
  /** False while the note is still being sung and may yet change. */
  final: boolean;
  /** The singer went past this note without singing it. */
  skipped?: boolean;
  /** Frames the sung note has lasted so far (only for a note that was sung). */
  frames?: number;
  /** Sung as part of one held note that covers several repeated notes (legato). */
  merged?: boolean;
  /** Whether the note lasted about as long as it should, once the rhythm is known. */
  timing?: NoteTiming;
  /** How long the note lasted compared with how long it should, where it could be measured. */
  ratio?: number;
}

export interface Judgement {
  results: NoteResult[];
  /** Every note of the melody sung, each within tolerance of its place. */
  passed: boolean;
  /** No note was clearly too short or too long. True if the rhythm could not be measured. */
  timingOk: boolean;
}

/** What the rhythm should be, in beats. */
export interface TimingSpec {
  /** Time from the start of each note to the start of the next. */
  advance: number[];
  /** How long each note sounds; shorter than `advance` where a rest follows. */
  held: number[];
  /** Whether a half bar (a one-beat rest) follows each note. */
  rest: boolean[];
  /** Notes asked to be "a little longer" (an episema or a tick): right if held at least that long, however much longer. */
  atLeast?: boolean[];
  /** Notes after which the singer may stop and breathe as long as they like: at a double bar, or the end of a printed line. */
  breath?: boolean[];
}

/** Costs, in units of 50 cents of error, that decide how sung notes line up with the melody. */
const MISS_CAP = 4;
const SKIP_COST = 2;
const EXTRA_COST = MISS_CAP;
/** Ignoring a very short note, a flicker rather than a note, costs little. */
const SHORT_EXTRA_COST = 1;
/** A sung note is a flicker if it lasts less than this fraction of a typical note. */
const FLICKER = 0.5;
/** Extra cost for each additional repeated note covered by one held note. */
const MERGE_COST = 1;
/**
 * Cost of taking a whole run of repeated notes together, by its pitch and how long it lasts, where
 * the pieces heard are not one for each, evenly; and for each piece too few or too many.
 */
const RUN_COST = 1;
const RUN_PIECE_COST = 0.5;
/** Most notes of a run each piece heard may stand for. */
const RUN_NOTES_PER_PIECE = 3;
/** Pieces of a run may be this many silent frames apart (a consonant). */
const RUN_GAP = 12;
/** Notes needed before the key is settled on where they sit rather than on the first alone. */
const MIN_KEY_NOTES = 4;
/** Silent frames (about a third of a second) after which the singer may have begun again. */
const RESTART_FRAMES = 15;
/** Most repeated notes one held note may stand for. */
const MAX_MERGE = 4;
/** Cost for each further piece of a note the listener heard in pieces: a slide, or a held piece, which may be a repeat. */
const SLIDE_COST = 0.5;
const JOIN_COST = 1.5;
/** Most pieces one note may be heard in. */
const MAX_JOIN = 5;
/** Pieces further apart than this many silent frames are separate notes. */
const JOIN_GAP = 4;
/** Pieces of one note sit within this many semitones of each other: less than any step of a melody. */
const JOIN_STEP = 0.75;
/** A piece this short (about a quarter second) may also be a slide into or out of the note. */
const SLIDE_FRAMES = 10;
/** Furthest a slide may start from its note, in semitones. */
const SLIDE_STEP = 2.5;
/** What a note twice as long, or half as long, as it should be costs when lining notes up. */
const LENGTH_COST = 1;
/** And what a length that would be called wrong costs on top: the benefit of the doubt goes to the singer. */
const WRONG_LENGTH_COST = 1;
/** Ways of lining notes up that cost this much more than the best so far are given up on. */
const BEAM = 24;
/** Breaks ties toward lining notes up with earlier places in the melody. */
const LATE_PENALTY = 0.001;

/**
 * How long a note may last, compared with the singer's own pulse, before it is
 * called too short or too long. These are deliberately generous: they allow
 * the ordinary unevenness of a person singing, and only catch clearly clipped
 * or dragged notes.
 */
const SHORTEST = 0.55;
const LONGEST = 1.8;
/**
 * The singing broadens as it comes to rest, so the last notes before a bar, a
 * breath or the end may last this long; the first note may be held almost as long, to find it.
 */
const LONGEST_AT_CLOSE = 3.2;
const LONGEST_AT_START = 2.5;
/** A note and the rest at the bar after it, together. */
const LONGEST_WITH_REST = 2.5;
/** Beats a note must be held to count as the repeat after it too, and what it costs not to count it. */
const HELD_FOR_TWO = 1.7;
const HELD_COST = 2;
/** What passing over a rest, or resting where there is none, costs when lining notes up. */
const REST_COST = 1.5;
/** Most audible, unpitched sound between two notes (consonants) that is left out of the first note's length, in frames. */
const MAX_CONSONANT_FRAMES = 30;
/** A note with an episema or tick must come to about the 1.5 beats asked for (a little slack for the measuring). */
const SHORTEST_LENGTHENED = 0.75;
/** A rest is the loosest part of the rhythm: singers often leave a little less than a beat. */
const SHORTEST_BEFORE_REST = 0.5;
/** Notes needed to know the singer's pulse before judging any rhythm. */
const MIN_PULSE_NOTES = 2;
/**
 * At a half bar some silence must be left between the end of the note and the
 * start of the next: at least this fraction of a beat, and a few frames. Both
 * are small, because the detector holds a note's pitch for a moment after the
 * sound stops, which hides the first part of a rest.
 */
const MIN_REST_BEATS = 0.1;
const MIN_REST_FRAMES = 3;
/** A note before a half bar may sound this much longer than it should, in beats. */
const HELD_SLACK_BEATS = 0.8;
/** Unless about a beat of rest follows all the same: then the note was only broadened, and nothing was cut into. */
const FULL_REST_BEATS = 0.6;
/** The detector's hold after a note ends, which makes a note seem this much longer (frames). */
const HOLD_FRAMES = 8;

type Step = 'match' | 'skip' | 'extra' | 'merge' | 'join' | 'run';

/** Which sung note an expected note was matched to, and which part of it. */
interface Placement {
  note: number;
  /** The last piece of the note, if it was heard in several. */
  last: number;
  part: number;
  parts: number;
}

/** The middle value, taking the lower of the two middle ones when there are an even number. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[(sorted.length - 1) >> 1];
}

/**
 * Judges sung notes against a melody given as semitone offsets above its tonic.
 * The singer picks the starting pitch, and that first note fixes the key for
 * the rest of the exercise: every later note is measured against where the
 * melody puts it relative to that note, never relative to the note before.
 * Coming back down to a flat "do" is therefore wrong even if every interval
 * along the way was right.
 *
 * Sung notes are lined up with the melody in order, allowing notes of the
 * melody to be skipped and stray sung notes to be ignored, whichever
 * alignment of the whole attempt is cheapest. A missed note therefore costs
 * only that note, not every note after it, while a single note that is merely
 * a little sharp or flat is still judged as itself rather than mistaken for a
 * neighbour.
 *
 * Repeated notes sung legato, with nothing to mark where one ends, show up as
 * a single long note. If it is long enough for the repeats, it counts as them.
 *
 * Given the note values, the rhythm is judged too, against the singer's own
 * pulse: as the first note sets the key, the first few set the tempo.
 */
export function judgeMelody(
  sung: SungNote[],
  offsets: number[],
  toleranceCents = 50,
  timing?: TimingSpec,
): Judgement {
  let best = judgeFrom(sung, offsets, toleranceCents, timing);
  // Talking, or a false start, may come before the melody. If it goes better counted
  // from after a pause, that is where the singer began.
  for (let k = 1; k < sung.length && best.results.some((r) => r.status === 'off'); k++) {
    if (sung[k].startFrame - endOf(sung[k - 1]) < RESTART_FRAMES) continue;
    const again = judgeFrom(sung.slice(k), offsets, toleranceCents, timing);
    if (rightNotes(again) > rightNotes(best)) best = again;
  }
  return best;
}

const endOf = (note: SungNote) => note.startFrame + note.frames;
const mistimed = (j: Judgement) => j.results.filter((r) => r.timing && r.timing !== 'ok').length;
/** Nothing wrong so far, so there is no better way to hear it. */
const faultless = (j: Judgement) => j.timingOk && j.results.every((r) => r.status !== 'off');
const rightNotes = (j: Judgement) => j.results.filter((r) => r.status === 'ok').length;

/** Whether a note is short enough to be a slide, counting any sound after it that may be the rest of it. */
const brief = (note: SungNote) => note.frames + (note.soundAfter ?? 0) <= SLIDE_FRAMES;

/** Whether two notes heard one right after the other could be one note: the voice sliding in, or wavering. */
function samePiece(a: SungNote, b: SungNote): boolean {
  const step = Math.abs(a.midi - b.midi);
  return (
    b.startFrame - endOf(a) <= JOIN_GAP &&
    (step < JOIN_STEP || (step <= SLIDE_STEP && (brief(a) || brief(b))))
  );
}

/** Judges an attempt that begins with the first of the notes given. */
function judgeFrom(
  sung: SungNote[],
  offsets: number[],
  toleranceCents: number,
  timing: TimingSpec | undefined,
): Judgement {
  const judge = (key: number) => {
    const j = judgeWithKey(sung, offsets, toleranceCents, timing, key);
    // The first note only roughly fixes the key (it often starts with a glide, or
    // is cut short), so the key is settled on where the notes sung actually sit
    // relative to the melody: the median error, once it is clearly off.
    const errors = j.results.flatMap((r) => (r.errorCents === null ? [] : [r.errorCents]));
    if (errors.length < MIN_KEY_NOTES || faultless(j)) return j;
    const shift = median(errors);
    if (Math.abs(shift) <= 15 || Math.abs(shift) > 100) return j;
    const settled = judgeWithKey(sung, offsets, toleranceCents, timing, key + shift / 100);
    return rightNotes(settled) >= rightNotes(j) ? settled : j;
  };
  const first = judge(sung[0]?.midi ?? 0);
  if (faultless(first)) return first;
  // The first thing heard may be only the slide into the first note.
  if (sung.length > 1 && samePiece(sung[0], sung[1])) {
    const slid = judge(sung[1].midi);
    if (rightNotes(slid) > rightNotes(first)) return slid;
  }
  return first;
}

function judgeWithKey(
  sung: SungNote[],
  offsets: number[],
  toleranceCents: number,
  timing: TimingSpec | undefined,
  key: number,
): Judgement {
  // How long a beat is, at first from the gaps between the starts of the notes sung,
  // then from the notes once they are lined up with the melody.
  const gaps = sung.slice(1).map((note, i) => note.startFrame - sung[i].startFrame);
  let beat = gaps.length >= 2 ? median(gaps) : null;
  let lined = lineUp(sung, offsets, toleranceCents, timing, key, beat, false);
  const judged = ({ results, placed }: typeof lined): Judgement => {
    const timingOk = timing ? judgeTiming(results, placed, sung, timing) : true;
    return { results, passed: results.every((r) => r.status === 'ok'), timingOk };
  };
  let best = judged(lined);
  for (let round = 0; round < 2 && !faultless(best); round++) {
    const pulse = pulseOf(intervalsOf(lined.placed, sung, timing), timing);
    if (pulse === null || (round > 0 && pulse === beat)) break;
    beat = pulse;
    lined = lineUp(sung, offsets, toleranceCents, timing, key, beat, true);
    // a wrong guess at the beat can lead the next one further off, so the best reading is kept
    const again = judged(lined);
    const better = rightNotes(again) - rightNotes(best) || mistimed(best) - mistimed(again);
    if (better >= 0) best = again;
  }
  return best;
}

/** One way to account for the latest notes sung: `pieces` of them, standing for `size` notes of the melody. */
interface Fit {
  cost: number;
  how: Step;
  pieces: number;
  size: number;
  /** The pitch they were sung at. */
  midi: number;
}

/** Lines the notes sung up with the melody, whichever way is cheapest. */
function lineUp(
  sung: SungNote[],
  offsets: number[],
  toleranceCents: number,
  timing: TimingSpec | undefined,
  key: number,
  typical: number | null,
  byLength: boolean,
): { results: NoteResult[]; placed: (Placement | null)[] } {
  const n = sung.length;
  const m = offsets.length;
  const expectedAt = (k: number) => offsets[k] - offsets[0];
  const errorOf = (midi: number, k: number) => (midi - key - expectedAt(k)) * 100;
  const beats = (k: number) => timing?.advance[k] ?? 1;

  const missCost = (midi: number, k: number) =>
    Math.min(MISS_CAP, Math.abs(errorOf(midi, k)) / 50) + LATE_PENALTY * k;

  /** What it costs to ignore sung note `i`: little for a flicker, a lot for a held note. */
  const extraCost = (i: number) =>
    typical !== null && sung[i].frames < FLICKER * typical ? SHORT_EXTRA_COST : EXTRA_COST;

  /** Whether sung note `i` could be `size` repeated notes ending at melody note `j - 1`. */
  const canMerge = (i: number, j: number, size: number) => {
    if (typical === null || j - size < 0) return false;
    let total = 0;
    for (let k = j - size; k < j; k++) {
      if (offsets[k] !== offsets[j - 1]) return false;
      total += byLength ? beats(k) : 1;
    }
    const frames = sung[i].frames;
    // the last note of the melody may be held as long as the singer likes
    return frames >= (total - 0.45) * typical && (j === m || frames <= (total + 1.2) * typical);
  };

  /** What it costs for sung notes `from` to `i` to be as long as melody notes `first` to `j - 1`. */
  const lengthCost = (from: number, i: number, first: number, j: number) => {
    if (!byLength || typical === null) return 0;
    if (i + 1 >= n) {
      // the last note so far has no end to measure, but one held on and on may already be the next repeat too
      const beatsHeld = (endOf(sung[i]) - sung[from].startFrame) / typical;
      const repeats = j < m && offsets[j] === offsets[j - 1] && !timing?.rest[j - 1];
      return repeats && beatsHeld > HELD_FOR_TWO * (j - first) ? HELD_COST : 0;
    }
    const gap = silenceAfter(sung, i);
    if (timing?.rest[j - 1]) return gap < MIN_REST_FRAMES ? REST_COST : 0;
    if (gap > MAX_CONSONANT_FRAMES) return timing?.breath?.[j - 1] ? 0 : REST_COST;
    if (timing?.breath?.[j - 1]) return 0;
    let total = 0;
    for (let k = first; k < j; k++) total += beats(k);
    const [least, most] = lengthOf(sung, from, i);
    const off = Math.max(Math.log2((total * typical) / most), Math.log2(Math.max(1, least) / (total * typical)), 0);
    const wrong = most < SHORTEST * total * typical || least > LONGEST * total * typical;
    return LENGTH_COST * Math.min(2, off) + (wrong ? WRONG_LENGTH_COST : 0);
  };

  const pieces = pieceTable(sung);
  const runs = runLengths(offsets, timing);

  // cost[i][j]: cheapest way to account for the first i sung notes and first j melody notes
  const cost = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity));
  const fits = Array.from({ length: n + 1 }, () => new Array<Fit>(m + 1));

  /** Whether any way of lining up the notes before these is still in the running. */
  const within = (i: number, j: number) => {
    for (let a = Math.max(0, i - MAX_JOIN); a < i; a++) if (cost[a][j - 1] < Infinity) return true;
    for (let s = 2; s <= MAX_MERGE && s <= j; s++) if (cost[i - 1][j - s] < Infinity) return true;
    return runs[j - 1] > 1;
  };

  /**
   * The cheapest way for sung note `i - 1` to be (the end of) melody note `j - 1`, or null if
   * every way costs more than `limit`. This runs on every frame, so what a note's length costs,
   * the slow part, is only worked out where the rest is cheap enough for it to matter.
   */
  const matched = (i: number, j: number, limit: number): Fit | null => {
    if (!within(i, j)) return null;
    let best: Fit | null = null;
    const consider = (base: number, how: Step, count: number, size: number, midi: number) => {
      if (best ? base >= best.cost : base > limit || base === Infinity) return;
      const c = base + lengthCost(i - count, i - 1, j - size, j);
      if (best ? c < best.cost : c <= limit) best = { cost: c, how, pieces: count, size, midi };
    };
    const { midi: alone } = sung[i - 1];
    const miss = missCost(alone, j - 1);
    consider(cost[i - 1][j - 1] + miss, 'match', 1, 1, alone);
    for (let s = 2; s <= MAX_MERGE && s <= j && offsets[j - s] === offsets[j - 1]; s++) {
      if (canMerge(i - 1, j, s)) consider(cost[i - 1][j - s] + miss + MERGE_COST * (s - 1), 'merge', 1, s, alone);
    }
    pieces[i - 1].forEach(({ midi, slides, held }, g) => {
      const from = i - 2 - g;
      // the last note of the melody is held, and wavers, so its pieces are no sign of repeats
      const joining = SLIDE_COST * slides + (j === m ? SLIDE_COST : JOIN_COST) * held;
      consider(cost[from][j - 1] + missCost(midi, j - 1) + joining, 'join', g + 2, 1, midi);
    });
    const size = runs[j - 1];
    if (size > 1 && byLength) {
      let main = i - 1;
      for (let from = i - 1; from >= 0 && (j === m || i - from <= 2 * size + 2); from--) {
        if (from < i - 1 && sung[from + 1].startFrame - endOf(sung[from]) > RUN_GAP) break;
        const step = Math.abs(sung[from].midi - sung[main].midi);
        if (step >= JOIN_STEP && !(step <= SLIDE_STEP && brief(sung[from]))) break;
        if (sung[from].frames > sung[main].frames) main = from;
        const count = i - from;
        if (count * RUN_NOTES_PER_PIECE < size) continue;
        const base =
          cost[from][j - size] +
          missCost(sung[main].midi, j - 1) +
          RUN_COST +
          // the last note may be held, and waver, for as long as the singer likes
          RUN_PIECE_COST * (j === m ? Math.max(0, size - count) : Math.abs(count - size));
        consider(base, 'run', count, size, sung[main].midi);
      }
    }
    return best;
  };

  cost[0][0] = 0;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      if (i === 0 && j === 0) continue;
      let best: Fit = { cost: Infinity, how: 'match', pieces: 1, size: 1, midi: 0 };
      if (j > 0 && cost[i][j - 1] + SKIP_COST < best.cost) {
        best = { cost: cost[i][j - 1] + SKIP_COST, how: 'skip', pieces: 0, size: 1, midi: 0 };
      }
      if (i > 0 && cost[i - 1][j] + extraCost(i - 1) < best.cost) {
        best = { cost: cost[i - 1][j] + extraCost(i - 1), how: 'extra', pieces: 1, size: 0, midi: 0 };
      }
      if (i > 0 && j > 0) best = matched(i, j, best.cost) ?? best;
      cost[i][j] = best.cost;
      fits[i][j] = best;
    }
    const hopeless = Math.min(...cost[i]) + BEAM;
    for (let j = 0; j <= m; j++) if (cost[i][j] > hopeless) cost[i][j] = Infinity;
  }

  // The latest note can't be waved away as a stray until a later note shows it
  // was one, so it must line up with a note of the melody (unless the melody is
  // already complete). Whatever follows is simply not sung yet.
  let end = 0;
  let ending: Fit | null = null;
  if (n > 0) {
    end = m;
    let best = cost[n][m];
    for (let j = 1; j <= m; j++) {
      const fit = matched(n, j, best);
      if (fit) [best, end, ending] = [fit.cost, j, fit];
    }
  }

  const results: NoteResult[] = offsets.map((_, k) => ({
    status: 'pending',
    expected: expectedAt(k),
    sung: null,
    errorCents: null,
    final: false,
  }));
  const placed: (Placement | null)[] = offsets.map(() => null);
  const settled = n === 0 || !sung[n - 1].open;
  for (let i = n, j = end; i > 0 || j > 0; ending = null) {
    const fit = ending ?? fits[i][j];
    const { how, pieces: count, size, midi } = fit;
    if (how === 'skip') {
      results[j - 1] = {
        status: 'off',
        expected: expectedAt(j - 1),
        sung: null,
        errorCents: null,
        final: settled || i < n,
        skipped: true,
      };
    } else if (how !== 'extra') {
      const from = i - count;
      const frames = endOf(sung[i - 1]) - sung[from].startFrame;
      for (let t = 0; t < size; t++) {
        const k = j - size + t;
        const errorCents = errorOf(midi, k);
        results[k] = {
          status: Math.abs(errorCents) <= toleranceCents ? 'ok' : 'off',
          expected: expectedAt(k),
          sung: midi - key,
          errorCents,
          final: !sung[i - 1].open,
          frames: Math.floor((count > 1 ? frames : sung[from].frames) / size),
          ...(size > 1 ? { merged: true } : {}),
        };
        placed[k] = { note: from, last: i - 1, part: t, parts: size };
      }
    }
    i -= count;
    j -= size;
  }
  return { results, placed };
}

/**
 * For each sung note, the runs of 2, 3, ... notes ending with it that could be one note heard
 * in pieces: the pitch of the whole (its slides left out), and how many slides and further held
 * pieces there are.
 */
function pieceTable(sung: SungNote[]): { midi: number; slides: number; held: number }[][] {
  return sung.map((_, i) => {
    const mains: { midi: number; slides: number; held: number }[] = [];
    let main = i;
    for (let from = i - 1; from >= 0 && mains.length < MAX_JOIN - 1; from--) {
      if (!samePiece(sung[from], sung[from + 1])) break;
      if (sung[from].frames > sung[main].frames) main = from;
      let whole = true;
      let slides = 0;
      let held = 0;
      let sum = 0;
      let frames = 0;
      for (let k = from; k <= i && whole; k++) {
        if (k !== main && brief(sung[k])) slides++;
        else if (k !== main) held++;
        const step = Math.abs(sung[k].midi - sung[main].midi);
        whole = step < JOIN_STEP || (step <= SLIDE_STEP && brief(sung[k]));
        if (step < JOIN_STEP) {
          sum += sung[k].midi * sung[k].frames;
          frames += sung[k].frames;
        }
      }
      if (!whole) break;
      // nothing held, only a slide: the note is where it arrives
      const passing = sung.slice(from, i + 1).every(brief);
      mains.push({ midi: passing ? sung[i].midi : sum / frames, slides, held });
    }
    return mains;
  });
}

/** For each melody note that ends a run of repeated notes (with no bar inside it), how many are in the run; 0 elsewhere. */
function runLengths(offsets: number[], timing?: TimingSpec): number[] {
  let start = 0;
  return offsets.map((offset, k) => {
    if (k > 0 && (offset !== offsets[k - 1] || timing?.rest[k - 1])) start = k;
    return offsets[k + 1] === offset && !timing?.rest[k] ? 0 : k + 1 - start;
  });
}

/**
 * Frames from the start of sung note `from` to the start of the one after sung note `i`, at the
 * least and at the most. Sound with no clear pitch after a note may be the consonants leading into
 * the next syllable, which do not make it a longer note, or the end of the note itself.
 * Silence counts in full.
 */
function lengthOf(sung: SungNote[], from: number, i: number): [number, number] {
  const most = sung[i + 1].startFrame - sung[from].startFrame;
  return [most - Math.min(sung[i].soundAfter ?? 0, MAX_CONSONANT_FRAMES), most];
}

/** Frames of silence between sung note `i` and the next, counting those where the note was only ringing on. */
function silenceAfter(sung: SungNote[], i: number): number {
  return sung[i + 1].startFrame - endOf(sung[i]) + (sung[i].fading ?? 0);
}

/** Where melody note `k` began, once lined up. */
function startOf(k: number, placed: (Placement | null)[], sung: SungNote[], timing?: TimingSpec): number {
  const p = placed[k]!;
  // one held note may stand for several repeated notes: it is shared out by how long each
  // was meant to last, not evenly (a lengthened first note takes more of it)
  const first = k - p.part;
  let before = 0;
  let total = 0;
  for (let j = 0; j < p.parts; j++) {
    const share = timing?.advance[first + j] ?? 1;
    if (j < p.part) before += share;
    total += share;
  }
  return sung[p.note].startFrame + (before / total) * (endOf(sung[p.last]) - sung[p.note].startFrame);
}

/** Frames from the start of each note to the start of the next, where both were sung one after the other. */
function intervalsOf(placed: (Placement | null)[], sung: SungNote[], timing?: TimingSpec): (number | null)[] {
  return placed.map((a, k) => {
    const b = placed[k + 1];
    if (!a || !b) return null;
    const sameNote = a.note === b.note && b.part === a.part + 1;
    const nextNote = b.note === a.last + 1 && b.part === 0 && a.part === a.parts - 1;
    if (!sameNote && !nextNote) return null;
    const gap = startOf(k + 1, placed, sung, timing) - startOf(k, placed, sung, timing);
    if (nextNote && !timing?.rest[k]) return gap - Math.min(sung[a.last].soundAfter ?? 0, MAX_CONSONANT_FRAMES);
    return gap;
  });
}

/**
 * Frames from the start of a note to the start of the next where a note of some other pitch, too
 * long to be a flicker, was sung in between. The stray note was not in the melody, so it makes the note
 * before it too long rather than being passed over. Null where there was no such thing.
 */
function strayAfter(k: number, placed: (Placement | null)[], sung: SungNote[], timing: TimingSpec, beat: number): number | null {
  const [a, b] = [placed[k], placed[k + 1]];
  if (!a || !b || b.note <= a.last + 1 || b.part > 0) return null;
  const strays = sung.slice(a.last + 1, b.note).filter(
    (note) =>
      note.frames >= FLICKER * beat &&
      Math.min(Math.abs(note.midi - sung[a.last].midi), Math.abs(note.midi - sung[b.note].midi)) >= JOIN_STEP,
  );
  if (strays.length === 0) return null;
  return startOf(k + 1, placed, sung, timing) - startOf(k, placed, sung, timing);
}

/** The singer's own pulse: the typical time per beat, from the notes with no rest after them. */
function pulseOf(intervals: (number | null)[], timing?: TimingSpec): number | null {
  const pulse = intervals
    .map((frames, k) => (frames === null || timing?.rest[k] || timing?.breath?.[k] ? null : frames / (timing?.advance[k] ?? 1)))
    .filter((v): v is number => v !== null);
  return pulse.length < MIN_PULSE_NOTES ? null : median(pulse);
}

/**
 * Marks each note, by the time from where it began to where the next began,
 * against the singer's own pulse (the typical time per beat, taken from the
 * notes with no rest after them). At a half bar it also looks for the rest
 * itself, and for a dotted note being cut off. Returns whether every note was
 * in good time.
 */
function judgeTiming(
  results: NoteResult[],
  placed: (Placement | null)[],
  sung: SungNote[],
  timing: TimingSpec,
): boolean {
  const { advance, held, rest, atLeast, breath } = timing;
  const ends = (k: number) => k === results.length - 1 || rest[k] || !!breath?.[k];
  const closes = (k: number) => ends(k) || ends(k + 1);
  const intervals = intervalsOf(placed, sung, timing);
  const beat = pulseOf(intervals, timing);
  if (beat === null) return true;

  let ok = true;
  intervals.forEach((frames, k) => {
    if (frames === null) frames = strayAfter(k, placed, sung, timing, beat);
    if (frames === null) return;
    const ratio = frames / ((advance[k] ?? 1) * beat);
    results[k].ratio = ratio;
    // sound with no clear pitch may be the end of the note, so it counts against a note being too short
    const place = placed[k]!;
    const unclear = place.part === place.parts - 1 && !rest[k] ? Math.min(sung[place.last].soundAfter ?? 0, MAX_CONSONANT_FRAMES) : 0;
    const longestRatio = (frames + unclear) / ((advance[k] ?? 1) * beat);
    const lengthened = !!atLeast?.[k] && !rest[k];
    const shortest = rest[k] ? SHORTEST_BEFORE_REST : lengthened ? SHORTEST_LENGTHENED : SHORTEST;
    const longest = rest[k] ? LONGEST_WITH_REST : closes(k) ? LONGEST_AT_CLOSE : k === 0 ? LONGEST_AT_START : LONGEST;
    // held together with the last note of all, which may last as long as the singer likes
    const intoLast = k - place.part + place.parts === results.length;
    const free = lengthened || intoLast || breath?.[k];
    let verdict: NoteTiming = longestRatio < shortest ? 'short' : ratio > longest && !free ? 'long' : 'ok';

    if (verdict === 'ok' && rest[k] && place.parts === 1) {
      const gap = silenceAfter(sung, place.last);
      const fading = sung[place.last].fading ?? 0;
      const sounding = endOf(sung[place.last]) - sung[place.note].startFrame - Math.max(HOLD_FRAMES, fading);
      if (gap < Math.max(MIN_REST_FRAMES, MIN_REST_BEATS * beat)) {
        verdict = 'rest'; // sung straight through the bar
      } else if (!breath?.[k] && gap < FULL_REST_BEATS * beat && sounding > ((held[k] ?? 1) + HELD_SLACK_BEATS) * beat) {
        verdict = 'cut'; // sounded for longer than the beat before the rest
      }
    }
    results[k].timing = verdict;
    if (verdict !== 'ok') ok = false;
  });
  return ok;
}

/** A few words on what was wrong with a note, or '' if it was fine. */
export function describeError(result: NoteResult): string {
  if (result.skipped) return 'skipped';
  if (result.status !== 'off' || result.errorCents === null) return '';
  return result.errorCents > 0 ? 'too high' : 'too low';
}

/** Frames the last note must have held before the exercise counts as done (about 0.3 s). */
export const SETTLE_FRAMES = 12;

/**
 * Whether the exercise is done: every note right and in good time, and the
 * last one held long enough to be sure of. It doesn't wait for the voice to
 * stop, so the exercise can be passed the moment the final note is sung.
 */
export function isComplete(judgement: Judgement, settleFrames = SETTLE_FRAMES): boolean {
  return (
    judgement.passed &&
    judgement.timingOk &&
    judgement.results.every((r) => r.final || (r.frames ?? 0) >= settleFrames)
  );
}
