import { exercise, Lesson } from '../../exercise/exercise';
import { joinGabc } from '../../chant/gabc';
import { HAEC_DIES_KEY } from './haecDies';
import { HAEC_DIES_1_TO_3 } from './lesson14';
import { HAEC_DIES_4_TO_6 } from './lesson15';
import { HAEC_DIES_7_TO_9 } from './lesson16';

// The whole Alleluia Haec dies, nine verses, as the workbook prints it after Lesson 16
// (pp. 37-39): the same staves as Lessons 14 to 16, one after another. It is offered as a
// piece of repertoire, since 18 lines are too long to have to pass before Lesson 17.
const LINES = [...HAEC_DIES_1_TO_3, ...HAEC_DIES_4_TO_6, ...HAEC_DIES_7_TO_9].flat();

export const HAEC_DIES_SONG: Lesson = {
  id: 'rep-haec-dies',
  title: 'Alleluia Haec dies',
  summary: 'The whole Easter song of Lessons 14 to 16, all nine verses.',
  free: true,
  exercises: [
    exercise({
      id: 'rep-haec-dies',
      title: 'Sing the Easter song',
      key: HAEC_DIES_KEY,
      gabc: joinGabc(...LINES.flatMap((line, i) => (i ? ['(z)', line] : [line]))),
      source: "Words with Wings Children's Workbook, pp. 37-39; Words with Wings Instructor Edition, Lesson 16, p. 53-55",
      instructions: `
The whole Easter song, Alleluia Haec dies, with its nine verses.

In church, a soloist or a group of soloists sings the first Alleluia and the words of each verse, up to the double bar. Everyone sings the Alleluias that come after a double bar. A different soloist can sing each new verse.

The score scrolls by itself as you sing; you can also scroll it yourself.`,
    }),
  ],
};
