import type { Lesson } from '../../exercise/exercise';
import { HAEC_DIES_SONG } from '../wordsWithWings/haecDiesSong';
import { AVE_MARIA } from './aveMaria';

/** Pieces to learn and sing, each a short run of phrases (a `Lesson` that is free to move around in). */
export const REPERTOIRE: Lesson[] = [AVE_MARIA, HAEC_DIES_SONG];
