import { NAMES, CITIES, shuffled, type Ctx, type Template } from './lib.js';

/** Picks `n` distinct names using the context's RNG. */
function people(c: Ctx, n: number): string[] {
  const pool = [...NAMES];
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(...pool.splice(Math.floor(c.rand() * pool.length), 1));
  return out;
}

const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];

/**
 * Builds a linear arrangement and describes it with clues that resolve in order,
 * so the puzzle has exactly one solution. Each clue anchors a new person to
 * someone already placed.
 */
function arrangementClues(c: Ctx, order: string[], unit: string): string[] {
  const clues: string[] = [`${order[0]} is at the extreme left end of the ${unit}.`];
  const placed = [0];
  for (let i = 1; i < order.length; i++) {
    const anchor = placed[Math.floor(c.rand() * placed.length)];
    const gap = i - anchor;
    clues.push(
      gap === 1
        ? `${order[i]} sits immediately to the right of ${order[anchor]}.`
        : `${order[i]} sits ${gap} places to the right of ${order[anchor]}.`,
    );
    placed.push(i);
  }
  return clues;
}

export const REASONING_TEMPLATES: Record<string, Template[]> = {
  seating_arrangement: [
    {
      key: 'seat-who-at-position',
      difficulty: 'hard',
      build: (c) => {
        const n = c.pick([6, 7]);
        const order = people(c, n);
        const clues = arrangementClues(c, order, 'row');
        const target = c.int(1, n - 2);
        // Everyone else in the row is a believable answer, and they are all
        // distinct by construction.
        const others = shuffled(c, order.filter((_, i) => i !== target));

        return {
          text:
            `${n} friends sit in a row facing north.\n\n${clues.map((s) => `• ${s}`).join('\n')}\n\n` +
            `Who sits ${ORDINAL[target]} from the left end?`,
          correct: order[target],
          mistakes: others,
          explanation:
            `Working through the clues the row is: ${order.join(' – ')}. ` +
            `The ${ORDINAL[target]} person from the left is ${order[target]}.`,
          hint: [
            `Draw ${n} empty slots in a line and number them 1 to ${n} from the left.`,
            `Only one clue gives an absolute position — "${clues[0]}" — so fill slot 1 with ${order[0]} and start there.`,
            `Every other clue is measured from somebody already seated, so take them in the order given and each one lands in exactly one slot.`,
            `The completed row from left to right is ${order.join(' – ')}.`,
            `The question counts from the LEFT, so the ${ORDINAL[target]} person is ${order[target]} (slot ${target + 1}).`,
          ],
        };
      },
    },
    {
      key: 'seat-between-count',
      difficulty: 'hard',
      build: (c) => {
        const n = c.pick([6, 7, 8]);
        const order = people(c, n);
        const clues = arrangementClues(c, order, 'row');
        const i = c.int(0, n - 3);
        const j = c.int(i + 2, n - 1);
        const between = j - i - 1;
        const counts = [between + 1, between + 2, between - 1, n - between, ...Array.from({ length: n }, (_, k) => k)];

        return {
          text:
            `${n} people are seated in a straight line facing north.\n\n${clues.map((s) => `• ${s}`).join('\n')}\n\n` +
            `How many people sit between ${order[i]} and ${order[j]}?`,
          correct: String(between),
          mistakes: counts.filter((v) => v >= 0 && v !== between).map(String),
          explanation:
            `The final arrangement is ${order.join(' – ')}. ${order[i]} is at position ${i + 1} and ` +
            `${order[j]} at position ${j + 1}, so ${between} people sit between them.`,
          hint: [
            `Build the whole line before counting anything. Anchor the person whose position is stated outright, then place each remaining clue relative to someone already seated.`,
            `The line from left to right comes out as ${order.join(' – ')}.`,
            `Locate the two people named: ${order[i]} is at position ${i + 1} and ${order[j]} is at position ${j + 1}.`,
            `"Between" excludes both of them, so the count is ${j + 1} − ${i + 1} − 1.`,
            `That is ${between} people. Answering ${j - i} by forgetting the −1 is exactly the trap the wrong options are built on.`,
          ],
        };
      },
    },
  ],

  floor_puzzles: [
    {
      key: 'floor-who-lives',
      difficulty: 'hard',
      build: (c) => {
        const n = c.pick([6, 7]);
        const order = people(c, n); // index 0 = ground floor
        const clues: string[] = [`${order[0]} lives on the lowermost floor (floor 1).`];
        const placed = [0];
        for (let i = 1; i < n; i++) {
          const anchor = placed[Math.floor(c.rand() * placed.length)];
          const gap = i - anchor;
          clues.push(
            gap === 1
              ? `${order[i]} lives immediately above ${order[anchor]}.`
              : `${order[i]} lives ${gap} floors above ${order[anchor]}.`,
          );
          placed.push(i);
        }
        const target = c.int(1, n - 1);

        return {
          text:
            `In a building of ${n} floors, numbered 1 at the bottom to ${n} at the top, one person lives on ` +
            `each floor.\n\n${clues.map((s) => `• ${s}`).join('\n')}\n\nWho lives on floor ${target + 1}?`,
          correct: order[target],
          mistakes: shuffled(c, order.filter((_, i) => i !== target)),
          explanation:
            `From bottom to top the building is: ${order.map((p, i) => `${i + 1}. ${p}`).join(', ')}. ` +
            `Floor ${target + 1} is ${order[target]}.`,
          hint: [
            `Sketch the building as a vertical stack with floor 1 at the bottom. Drawing it upside down flips every "above" and "below" and is the commonest way to lose this question.`,
            `One clue is absolute: ${order[0]} lives on floor 1. Fill that in first.`,
            `Each remaining clue puts somebody a fixed number of floors above a person already placed, so work through them in the order given.`,
            `Bottom to top the building resolves to ${order.map((p, i) => `floor ${i + 1} — ${p}`).join(', ')}.`,
            `Floor ${target + 1} is therefore ${order[target]}.`,
          ],
        };
      },
    },
    {
      key: 'floor-how-many-above',
      difficulty: 'medium',
      build: (c) => {
        const n = c.pick([6, 7, 8]);
        const order = people(c, n);
        const clues: string[] = [`${order[0]} lives on floor 1.`];
        const placed = [0];
        for (let i = 1; i < n; i++) {
          const anchor = placed[Math.floor(c.rand() * placed.length)];
          const gap = i - anchor;
          clues.push(`${order[i]} lives ${gap} floor${gap > 1 ? 's' : ''} above ${order[anchor]}.`);
          placed.push(i);
        }
        const target = c.int(1, n - 2);
        const above = n - 1 - target;

        return {
          text:
            `A building has ${n} floors numbered 1 (bottom) to ${n} (top), with one resident per floor.\n\n` +
            `${clues.map((s) => `• ${s}`).join('\n')}\n\nHow many people live above ${order[target]}?`,
          correct: String(above),
          mistakes: [target, above + 1, above - 1, n - 1, ...Array.from({ length: n }, (_, k) => k)]
            .filter((v) => v >= 0 && v !== above)
            .map(String),
          explanation:
            `The stack from bottom to top is ${order.join(' < ')}. ${order[target]} is on floor ${target + 1}, ` +
            `so ${above} people live above.`,
          hint: [
            `Resolve the whole stack first, starting from ${order[0]} on floor 1 and working upward through the clues.`,
            `Bottom to top the building is ${order.join(' < ')}.`,
            `Find the person named: ${order[target]} lives on floor ${target + 1}.`,
            `Everyone on floors ${target + 2} to ${n} is above them, so the count is ${n} − ${target + 1}.`,
            `That gives ${above} people. Do not include ${order[target]}, and do not accidentally count the ${target} residents below instead.`,
          ],
        };
      },
    },
  ],

  box_puzzles: [
    {
      key: 'box-position-from-top',
      difficulty: 'hard',
      build: (c) => {
        const n = c.pick([6, 7, 8]);
        const colours = ['Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 'Pink', 'Grey'];
        const boxes: string[] = [];
        const pool = [...colours];
        for (let i = 0; i < n; i++) boxes.push(...pool.splice(Math.floor(c.rand() * pool.length), 1));
        const clues: string[] = [`The ${boxes[0]} box is at the bottom of the stack.`];
        const placed = [0];
        for (let i = 1; i < n; i++) {
          const anchor = placed[Math.floor(c.rand() * placed.length)];
          const gap = i - anchor;
          clues.push(`The ${boxes[i]} box is kept ${gap} place${gap > 1 ? 's' : ''} above the ${boxes[anchor]} box.`);
          placed.push(i);
        }
        const target = c.int(1, n - 1);
        const fromTop = n - target;

        return {
          text:
            `${n} boxes are placed one above the other.\n\n${clues.map((s) => `• ${s}`).join('\n')}\n\n` +
            `What is the position of the ${boxes[target]} box from the top?`,
          correct: `${ORDINAL[fromTop - 1]} from the top`,
          mistakes: shuffled(
            c,
            Array.from({ length: n }, (_, i) => i).filter((i) => i !== fromTop - 1),
          ).map((i) => `${ORDINAL[i]} from the top`),
          explanation:
            `Bottom to top the stack is ${boxes.join(', ')}. The ${boxes[target]} box is ${target + 1}th from ` +
            `the bottom, which is ${fromTop}th from the top of ${n} boxes.`,
          hint: [
            `Build the stack from the bottom up. One clue is absolute — the ${boxes[0]} box is at the bottom — so start there.`,
            `Each other clue puts a box a fixed number of places above one already fixed, so apply them in order.`,
            `Bottom to top the stack is ${boxes.join(', ')}.`,
            `The ${boxes[target]} box sits ${target + 1} from the bottom.`,
            `Convert to a count from the top: ${n} − ${target + 1} + 1 = ${fromTop}, so it is ${ORDINAL[fromTop - 1]} from the top. Reporting ${ORDINAL[target]} from the top would be counting from the wrong end.`,
          ],
        };
      },
    },
  ],

  syllogism: [
    {
      key: 'syll-conclusion-follows',
      difficulty: 'hard',
      build: (c) => {
        const sets = [
          {
            s: ['All pens are books.', 'All books are papers.'],
            ans: 'All pens are papers',
            near: ['All papers are pens', 'Some books are not papers', 'No pen is a paper'],
            why: 'Two universal affirmatives in a chain give a universal affirmative from the first term to the last. The reverse does not follow.',
          },
          {
            s: ['Some cats are dogs.', 'All dogs are pets.'],
            ans: 'Some cats are pets',
            near: ['All cats are pets', 'All pets are cats', 'No cat is a pet'],
            why: 'The cats that are dogs must be pets, so at least some cats are pets. Nothing tells us about the remaining cats.',
          },
          {
            s: ['No table is a chair.', 'All chairs are seats.'],
            ans: 'Some seats are not tables',
            near: ['No seat is a table', 'All seats are chairs', 'Some tables are seats'],
            why: 'Chairs are seats and no chair is a table, so those seats are definitely not tables. Other seats are unaccounted for.',
          },
          {
            s: ['All roses are flowers.', 'Some flowers fade quickly.'],
            ans: 'None of the given conclusions follows',
            near: ['Some roses fade quickly', 'All flowers are roses', 'No rose fades quickly'],
            why: 'The flowers that fade need not be the roses, so nothing definite can be said about roses.',
          },
          {
            s: ['All engineers are graduates.', 'No graduate is unemployed.'],
            ans: 'No engineer is unemployed',
            near: ['Some engineers are unemployed', 'All graduates are engineers', 'Some graduates are unemployed'],
            why: 'Every engineer falls inside the graduate group, and that whole group is excluded from the unemployed.',
          },
          {
            s: ['Some pencils are erasers.', 'No eraser is a sharpener.'],
            ans: 'Some pencils are not sharpeners',
            near: ['No pencil is a sharpener', 'All pencils are sharpeners', 'Some sharpeners are erasers'],
            why: 'The pencils that are erasers cannot be sharpeners, so some pencils are definitely excluded.',
          },
          {
            s: ['All banks are institutions.', 'Some institutions are private.'],
            ans: 'None of the given conclusions follows',
            near: ['Some banks are private', 'All institutions are banks', 'No bank is private'],
            why: 'The private institutions and the banks may be entirely separate parts of the institution group.',
          },
          {
            s: ['All squares are rectangles.', 'All rectangles are polygons.'],
            ans: 'Some polygons are squares',
            near: ['All polygons are squares', 'No square is a polygon', 'Some rectangles are not polygons'],
            why: 'Squares are polygons through the chain, and a universal affirmative allows the converse particular.',
          },
        ] as const;
        const e = c.pick(sets);

        return {
          text:
            `Statements:\n${e.s.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n` +
            `Which of the following conclusions definitely follows?`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.why,
          hint: [
            `Draw the two statements as overlapping circles: "${e.s[0]}" and "${e.s[1]}".`,
            `Keep two rules in mind. "Some" never upgrades to "all", and a universal does not work backwards — "all A are B" tells you nothing about whether all B are A.`,
            `Test each option by trying to draw a diagram where both statements hold but the conclusion fails. If you can draw one, that conclusion does not follow.`,
            `${e.near.join('; ')} — every one of these can be broken by a legal diagram, so none is guaranteed.`,
            `"${e.ans}" survives every diagram: ${e.why}`,
          ],
        };
      },
    },
  ],

  inequality: [
    {
      key: 'ineq-chain-conclusion',
      difficulty: 'medium',
      build: (c) => {
        // Fixed letters and a fixed chain direction made this template produce
        // the identical answer every time, so both are drawn per question.
        const [p, q, r, s, t] = shuffled(c, ['A', 'B', 'D', 'K', 'M', 'P', 'Q', 'R', 'S', 'T', 'W', 'Z']).slice(0, 5);
        const descending = c.rand() < 0.5;
        const dir = descending ? '>' : '<';
        const flip = descending ? '<' : '>';
        // p, q, r, t run monotonically in one direction; s branches the other
        // way off r so it cannot be chained to p.
        const truth = `${p} ${dir} ${t}`;

        return {
          text:
            `Given the relationship: ${p} ${dir} ${q} ${dir} ${r}, ${s} ${flip} ${r} ${dir} ${t}\n\n` +
            `Which of the following conclusions is definitely true?`,
          correct: truth,
          mistakes: [
            `${p} ${flip} ${t}`,
            `${s} ${dir} ${p}`,
            `${q} = ${r}`,
            `${r} ${dir} ${p}`,
            `${t} ${dir} ${q}`,
          ],
          explanation:
            `${p} ${dir} ${q} ${dir} ${r} ${dir} ${t} is an unbroken chain in one direction, so ${truth} holds. ` +
            `${s} branches off ${r} the other way, so nothing definite links it to ${p}.`,
          hint: [
            `A conclusion only follows when an unbroken chain of signs, all pointing the same way, connects the two letters.`,
            `Trace the relations given: ${p} ${dir} ${q} ${dir} ${r} from the first part, and ${r} ${dir} ${t} from the second.`,
            `Join them at ${r}: ${p} ${dir} ${q} ${dir} ${r} ${dir} ${t}. The direction never reverses along that path.`,
            `So ${p} ${dir} ${t} is definitely true, and by the same chain so is ${q} ${dir} ${t}.`,
            `${s} is attached the other way round (${s} ${flip} ${r}), which breaks the chain there — nothing definite can be said linking ${s} to ${p} or ${q}. Answer: ${truth}.`,
          ],
        };
      },
    },
  ],

  blood_relations: [
    {
      key: 'blood-relation-of',
      difficulty: 'medium',
      build: (c) => {
        const [x, y] = people(c, 2);
        const cases = [
          { d: `${x} is the only son of ${y}'s mother's only brother.`, r: 'Cousin', near: ['Brother', 'Nephew', 'Uncle'] },
          { d: `${x} is the brother of ${y}'s father.`, r: 'Uncle', near: ['Brother', 'Cousin', 'Grandfather'] },
          { d: `${x} is the son of ${y}'s sister.`, r: 'Nephew', near: ['Son', 'Cousin', 'Brother'] },
          { d: `${x} is the father of ${y}'s only daughter's mother.`, r: 'Father', near: ['Grandfather', 'Uncle', 'Father-in-law'] },
          { d: `${x} is the daughter of ${y}'s mother's only daughter.`, r: 'Niece', near: ['Daughter', 'Sister', 'Cousin'] },
          { d: `${x} is the only brother of ${y}'s father's wife.`, r: 'Maternal uncle', near: ['Paternal uncle', 'Brother', 'Father'] },
          { d: `${x} is the mother of ${y}'s son.`, r: 'Wife', near: ['Mother', 'Sister', 'Daughter-in-law'] },
          { d: `${x} is the son of the only son of ${y}'s grandfather.`, r: 'Brother', near: ['Cousin', 'Nephew', 'Uncle'] },
        ] as const;
        const e = c.pick(cases);

        return {
          text: `${e.d}\n\nHow is ${x} related to ${y}?`,
          correct: e.r,
          mistakes: [...e.near],
          explanation: `Reading the description from the innermost relation outwards, ${x} is ${y}'s ${e.r.toLowerCase()}.`,
          hint: [
            `Unpack the sentence from the innermost phrase outwards, not left to right: "${e.d}"`,
            `Start with ${y} and add one person at a time to a small family tree, marking each one's gender as you go — that is what separates nephew from niece and uncle from aunt.`,
            `Phrases like "only son" and "only daughter" are there to pin the tree down to a single possibility, so use them rather than reading past them.`,
            `Follow the chain to its end and ${x} lands one step from ${y} on the tree.`,
            `So ${x} is ${y}'s ${e.r.toLowerCase()}.`,
          ],
        };
      },
    },
  ],

  direction_sense: [
    {
      key: 'dir-displacement',
      difficulty: 'hard',
      build: (c) => {
        const k = c.int(1, 6);
        const [a, b, hyp] = c.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]] as const).map((v) => v * k);
        const back = c.int(1, a - 1 > 0 ? a - 1 : 1);

        return {
          text:
            `A man starts from his house and walks ${a + back} m towards the north. He then turns and walks ` +
            `${back} m towards the south, then turns right and walks ${b} m. How far is he now from his house?`,
          correct: `${hyp} m`,
          mistakes: [`${a + b} m`, `${a + back + b} m`, `${Math.abs(b - a)} m`, `${a} m`, `${b} m`, `${a + b + hyp} m`],
          explanation:
            `Net northward movement = ${a + back} − ${back} = ${a} m; eastward = ${b} m. ` +
            `Distance = √(${a}² + ${b}²) = ${hyp} m.`,
          hint: [
            `Cancel movements along the same axis before doing anything else — north and south subtract, as do east and west.`,
            `He walks ${a + back} m north then ${back} m south, so the net northward distance is ${a + back} − ${back} = ${a} m.`,
            `Facing north and turning right points him east, so the last leg is ${b} m east.`,
            `North and east are at right angles, so the house, the corner and his final position make a right-angled triangle with legs ${a} m and ${b} m.`,
            `Distance = √(${a}² + ${b}²) = √(${a * a} + ${b * b}) = √${a * a + b * b} = ${hyp} m. Adding up the distances walked would give the path length, not how far he is from home.`,
          ],
        };
      },
    },
    {
      key: 'dir-final-facing',
      difficulty: 'medium',
      build: (c) => {
        const dirs = ['North', 'East', 'South', 'West'];
        const start = c.int(0, 3);
        const turns = [c.pick(['right', 'left'] as const), c.pick(['right', 'left'] as const), c.pick(['right', 'left'] as const)];
        let cur = start;
        const facing: number[] = [];
        for (const t of turns) {
          cur = (cur + (t === 'right' ? 1 : 3)) % 4;
          facing.push(cur);
        }

        return {
          text:
            `A person is facing ${dirs[start]}. He turns ${turns[0]}, then turns ${turns[1]}, and finally ` +
            `turns ${turns[2]}. Which direction is he facing now?`,
          correct: dirs[cur],
          mistakes: [dirs[(cur + 1) % 4], dirs[(cur + 2) % 4], dirs[(cur + 3) % 4], dirs[start]],
          explanation:
            `Starting from ${dirs[start]} and applying the turns ${turns.join(', ')} in order leaves him ` +
            `facing ${dirs[cur]}.`,
          hint: [
            `Write the compass out in order: North → East → South → West → back to North. A right turn moves one step forward round that cycle, a left turn one step back.`,
            `He starts facing ${dirs[start]}.`,
            `He turns ${turns[0]}, so he is now facing ${dirs[facing[0]]}.`,
            `He turns ${turns[1]}, so he is now facing ${dirs[facing[1]]}.`,
            `He turns ${turns[2]}, leaving him facing ${dirs[facing[2]]}. Take the turns one at a time — each one is relative to where he is facing at that moment, not to ${dirs[start]}.`,
          ],
        };
      },
    },
  ],

  coding_decoding: [
    {
      key: 'code-letter-shift',
      difficulty: 'medium',
      build: (c) => {
        const shift = c.int(1, 5);
        const enc = (w: string, s: number) =>
          w
            .split('')
            .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + s + 26) % 26) + 65))
            .join('');
        const sample = c.pick(['CHAIR', 'TABLE', 'MONEY', 'BRAIN', 'PLANT', 'STONE', 'GRAPE', 'CLOUD'] as const);
        const target = c.pick(['LIGHT', 'WATER', 'HOUSE', 'FIELD', 'MUSIC', 'RIVER', 'DREAM', 'CROWN'] as const);

        return {
          text:
            `In a certain code language, ${sample} is written as ${enc(sample, shift)}. ` +
            `How will ${target} be written in the same code?`,
          correct: enc(target, shift),
          mistakes: [enc(target, -shift), enc(target, shift + 1), enc(target, shift - 1), target.split('').reverse().join('')],
          explanation:
            `Each letter moves ${shift} place${shift > 1 ? 's' : ''} forward in the alphabet. ` +
            `Applying the same shift to ${target} gives ${enc(target, shift)}.`,
          hint: [
            `Line the sample up against its code letter by letter: ${sample.split('').map((ch, i) => `${ch}→${enc(sample, shift)[i]}`).join(', ')}.`,
            `Look at the first pair: ${sample[0]} becomes ${enc(sample, shift)[0]}, which is ${shift} place${shift > 1 ? 's' : ''} forward in the alphabet.`,
            `Check the remaining letters against that rule — every one of them moves the same ${shift} place${shift > 1 ? 's' : ''} forward, so the code is a straight forward shift.`,
            `Apply the same shift to each letter of ${target}: ${target.split('').map((ch, i) => `${ch}→${enc(target, shift)[i]}`).join(', ')}.`,
            `That spells ${enc(target, shift)}. Letters near the end of the alphabet wrap around past Z back to A, so check those carefully.`,
          ],
        };
      },
    },
    {
      key: 'code-word-substitution',
      difficulty: 'hard',
      build: (c) => {
        // Hard-coded code words meant the answer was literally the same string
        // in half the questions of this topic.
        const HEAD = ['ta', 're', 'nu', 'de', 'mi', 'so', 'ka', 'lp', 'vi', 'zo', 'pa', 'ru'];
        const TAIL = ['mi', 'so', 'ka', 'lp', 'na', 'ti', 'ro', 'du', 'sha', 'vel'];
        const [w1, w2, w3, w4] = shuffled(c, HEAD)
          .slice(0, 4)
          .map((h, i) => h + shuffled(c, TAIL)[i]);
        const words = c.pick([
          ['bright', 'sun', 'rises', 'east'],
          ['clever', 'boy', 'reads', 'books'],
          ['golden', 'bird', 'flies', 'high'],
          ['silent', 'river', 'flows', 'south'],
        ] as const);

        return {
          text:
            `In a certain code language:\n` +
            `"${words[0]} ${words[1]}" is written as "${w1} ${w2}",\n` +
            `"${words[1]} ${words[2]}" is written as "${w2} ${w3}",\n` +
            `"${words[2]} ${words[3]}" is written as "${w3} ${w4}".\n\n` +
            `What is the code for "${words[3]}"?`,
          correct: w4,
          mistakes: [w1, w2, w3],
          explanation:
            `"${words[1]}" appears in the first two lines and "${w2}" is the shared code, so ${words[1]} = ${w2}. ` +
            `Following the same overlaps, ${words[2]} = ${w3} and therefore ${words[3]} = ${w4}.`,
          hint: [
            `Compare the lines in pairs. Whenever a word appears in two lines, its code must be the symbol that also appears in both.`,
            `Lines 1 and 2 share the word "${words[1]}", and the only code they share is "${w2}". So ${words[1]} = ${w2}.`,
            `Lines 2 and 3 share the word "${words[2]}", and the only code they share is "${w3}". So ${words[2]} = ${w3}.`,
            `Line 3 reads "${words[2]} ${words[3]}" = "${w3} ${w4}". You have already fixed ${words[2]} as ${w3}, so the leftovers must pair with each other.`,
            `Therefore the code for "${words[3]}" is ${w4}.`,
          ],
        };
      },
    },
  ],

  order_ranking: [
    {
      key: 'rank-total-from-both',
      difficulty: 'medium',
      build: (c) => {
        const fromTop = c.int(4, 20);
        const fromBottom = c.int(4, 20);
        const total = fromTop + fromBottom - 1;
        const name = people(c, 1)[0];

        return {
          text:
            `In a class, ${name} ranks ${fromTop}th from the top and ${fromBottom}th from the bottom. ` +
            `How many students are there in the class?`,
          correct: String(total),
          mistakes: [fromTop + fromBottom, total - 1, Math.abs(fromTop - fromBottom), fromTop, fromBottom]
            .filter((v) => v > 0 && v !== total)
            .map(String),
          explanation:
            `Total = ${fromTop} + ${fromBottom} − 1 = ${total}. The subtraction removes ${name}, who is ` +
            `counted in both ranks.`,
          hint: [
            `${name} is counted once in the rank from the top and again in the rank from the bottom.`,
            `So adding the ranks straight off — ${fromTop} + ${fromBottom} = ${fromTop + fromBottom} — counts ${name} twice.`,
            `Remove that one duplicate: total = ${fromTop} + ${fromBottom} − 1.`,
            `Total = ${total} students. The same relation rearranges if you are ever given the total and one rank instead.`,
          ],
        };
      },
    },
    {
      key: 'rank-shift-position',
      difficulty: 'hard',
      build: (c) => {
        const total = c.int(25, 55);
        const fromTop = c.int(6, total - 6);
        const fromBottom = total - fromTop + 1;
        const name = people(c, 1)[0];

        return {
          text:
            `In a row of ${total} students, ${name} is ${fromTop}th from the left end. ` +
            `What is ${name}'s position from the right end?`,
          correct: String(fromBottom),
          mistakes: [total - fromTop, fromBottom + 1, fromTop, total, total - fromTop - 1]
            .filter((v) => v > 0 && v !== fromBottom)
            .map(String),
          explanation: `Position from the right = ${total} − ${fromTop} + 1 = ${fromBottom}.`,
          hint: [
            `Position from the left plus position from the right always exceeds the total by exactly one, because ${name} is counted from both sides.`,
            `Rearranging: position from the right = total − position from the left + 1.`,
            `Substitute: ${total} − ${fromTop} + 1.`,
            `= ${fromBottom}. Stopping at ${total - fromTop} by forgetting the "+ 1" is the standard slip here.`,
          ],
        };
      },
    },
  ],

  input_output: [
    {
      key: 'io-next-step',
      difficulty: 'hard',
      build: (c) => {
        const words = ['queue', 'ledger', 'branch', 'audit', 'cheque'];

        // If the largest remaining number already sits at the right-hand end,
        // that step changes nothing and the machine appears to stall. Redraw
        // until every step is visibly different from the one before it.
        let input = '';
        let steps: string[] = [];
        for (let tries = 0; tries < 40; tries++) {
          const nums: number[] = [];
          while (nums.length < 5) {
            const v = c.int(11, 96);
            if (!nums.includes(v)) nums.push(v);
          }
          input = nums.map((n, i) => `${words[i]} ${n}`).join(' ');

          steps = [];
          let working = nums.map((n, i) => ({ w: words[i], n }));
          const done: Array<{ w: string; n: number }> = [];
          // Moving the final element is a no-op, so stop with one left.
          while (working.length > 1) {
            const max = working.reduce((a, b) => (b.n > a.n ? b : a));
            working = working.filter((x) => x !== max);
            done.unshift(max);
            steps.push([...working, ...done].map((x) => `${x.w} ${x.n}`).join(' '));
          }
          if (new Set([input, ...steps]).size === steps.length + 1) break;
        }
        const askStep = c.int(2, steps.length);

        return {
          text:
            `A machine rearranges an input line in steps. In each step the largest remaining number, along ` +
            `with its word, is moved to the extreme right.\n\nInput: ${input}\nStep 1: ${steps[0]}\n\n` +
            `What will Step ${askStep} be?`,
          correct: steps[askStep - 1],
          mistakes: [...shuffled(c, steps.filter((_, i) => i !== askStep - 1)), input],
          explanation:
            `At each step the biggest number still on the left goes to the right-hand end. ` +
            `That gives Step ${askStep}: ${steps[askStep - 1]}.`,
          hint: [
            `Compare the input with Step 1 to pin down exactly what the machine does before predicting anything.`,
            `Input: ${input}. Step 1: ${steps[0]}. The largest number and its word have moved to the extreme right, and everything else has kept its order.`,
            `Now apply that same single operation over and over, writing each line out in full rather than jumping ahead.`,
            `Working forward: ${steps.slice(1, askStep).map((s, i) => `Step ${i + 2} → ${s}`).join('; ')}`,
            `So Step ${askStep} is: ${steps[askStep - 1]}.`,
          ],
        };
      },
    },
  ],

  data_sufficiency: [
    {
      key: 'ds-two-statements',
      difficulty: 'hard',
      build: (c) => {
        const I_ONLY = 'Statement I alone is sufficient, but statement II alone is not';
        const II_ONLY = 'Statement II alone is sufficient, but statement I alone is not';
        const BOTH = 'Both statements together are sufficient, but neither alone is sufficient';
        const EITHER = 'Each statement alone is sufficient';
        const NEITHER = 'Even both statements together are not sufficient';
        const ALL = [I_ONLY, II_ONLY, BOTH, EITHER, NEITHER];

        // The five labels are fixed by the format, so variety has to come from
        // the answer itself. The bank is balanced across all five verdicts.
        const cases = [
          { q: 'What is the speed of the train?', i: 'The train covers 360 km in 4 hours.', ii: 'The train is 200 metres long.', ans: I_ONLY },
          { q: 'Is the number x an even number?', i: 'x is divisible by 6.', ii: 'x is greater than 20.', ans: I_ONLY },
          { q: 'What is the area of the rectangular plot?', i: 'Its length is 12 metres and its breadth is 5 metres.', ii: 'Its perimeter is more than 30 metres.', ans: I_ONLY },

          { q: 'On which day of the week did the meeting take place?', i: 'The meeting was not held on a weekend.', ii: 'The meeting was held two days after Tuesday.', ans: II_ONLY },
          { q: "What is Ravi's present age?", i: 'Ravi is older than his sister.', ii: 'Ravi was 18 years old six years ago.', ans: II_ONLY },
          { q: 'How many pages does the book have?', i: 'Sita has read one third of the book.', ii: 'The book has exactly 240 numbered pages.', ans: II_ONLY },

          { q: 'What is the age of the father?', i: 'The father is 30 years older than his son.', ii: 'The son is 12 years old.', ans: BOTH },
          { q: 'What is the total number of employees in the branch?', i: 'Sixty per cent of the employees are men.', ii: 'There are 36 men in the branch.', ans: BOTH },
          { q: 'How many people are seated in the row?', i: 'Rohit is fifth from the left end.', ii: 'Rohit is third from the right end.', ans: BOTH },
          { q: 'In which month of the year was the loan sanctioned?', i: 'The loan was sanctioned after March but before June.', ii: 'The loan was sanctioned in a month having exactly 30 days.', ans: BOTH },

          { q: 'What is the value of x?', i: '3x = 21', ii: 'x + 4 = 11', ans: EITHER },
          { q: 'What is the cost of one pen?', i: 'Five identical pens cost ₹75.', ii: 'Twelve identical pens cost ₹180.', ans: EITHER },
          { q: 'In which month was the annual report published?', i: 'It was published in the month immediately after March.', ii: 'It was published in the month immediately before May.', ans: EITHER },

          { q: 'What is the value of y?', i: 'y is a prime number less than 10.', ii: 'y is an odd number.', ans: NEITHER },
          { q: 'How old is Meena?', i: 'Meena is younger than her brother.', ii: 'Her brother is less than 30 years old.', ans: NEITHER },
          { q: 'What is the two-digit number?', i: 'The sum of its digits is 9.', ii: 'The number is divisible by 3.', ans: NEITHER },
        ] as const;
        const e = c.pick(cases);

        return {
          text:
            `${e.q}\n\nStatement I: ${e.i}\nStatement II: ${e.ii}\n\n` +
            `Which of the statements is/are sufficient to answer the question?`,
          correct: e.ans,
          mistakes: ALL.filter((a) => a !== e.ans),
          explanation:
            `Test each statement on its own before combining them: that is what separates "alone is ` +
            `sufficient" from "together are sufficient" here.`,
          hint: [
            `Do not solve the question. You only need to judge whether the answer could be pinned down, which is much faster.`,
            `Take Statement I entirely on its own: "${e.i}". Ask whether that alone fixes a single answer to "${e.q}"`,
            `Now forget Statement I completely — this is the step people skip — and test Statement II on its own: "${e.ii}"`,
            `Only if each fails separately do you put them together and check again.`,
            `Running that test here, the verdict is: ${e.ans.toLowerCase()}.`,
          ],
        };
      },
    },
  ],

  analogy: [
    {
      key: 'analogy-pair',
      difficulty: 'easy',
      build: (c) => {
        const items = [
          { stem: 'Book : Reading', ans: 'Knife : Cutting', near: ['Knife : Sharp', 'Pen : Ink', 'Shoe : Leather', 'Water : Glass'] },
          { stem: 'Doctor : Hospital', ans: 'Teacher : School', near: ['Teacher : Student', 'Nurse : Medicine', 'Pilot : Sky', 'Chef : Knife'] },
          { stem: 'Bird : Nest', ans: 'Bee : Hive', near: ['Bee : Honey', 'Dog : Bark', 'Fish : Swim', 'Lion : Roar'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: `Choose the pair that has the same relationship as ${e.stem}.`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `Both pairs follow the same object–use / worker–workplace pattern.`,
          hint: [`Find the relation in ${e.stem}.`, `Match that relation in the options.`],
        };
      },
    },
  ],

  classification: [
    {
      key: 'odd-one-out',
      difficulty: 'easy',
      build: (c) => {
        const items = [
          { ans: 'Square', near: ['Circle', 'Sphere', 'Cylinder', 'Cone'] },
          { ans: 'Apple', near: ['Carrot', 'Potato', 'Onion', 'Radish'] },
          { ans: 'Sparrow', near: ['Lion', 'Tiger', 'Leopard', 'Cheetah'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: 'Find the odd one out.',
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `"${e.ans}" does not belong with the other items in the set.`,
          hint: [`Group four options by a shared property.`, `"${e.ans}" breaks that group.`],
        };
      },
    },
  ],

  letter_series: [
    {
      key: 'letter-next',
      difficulty: 'easy',
      build: (c) => {
        const start = c.int(0, 20);
        const step = c.pick([1, 2, 3]);
        const letters = [0, 1, 2, 3].map((i) => String.fromCharCode(65 + start + i * step));
        const next = String.fromCharCode(65 + start + 4 * step);
        const wrong = [
          String.fromCharCode(65 + start + 3 * step + 1),
          String.fromCharCode(65 + start + 5 * step),
          String.fromCharCode(65 + ((start + 4 * step + 2) % 26)),
          letters[0],
        ];
        return {
          text: `Find the next letter in the series: ${letters.join(', ')}, ?`,
          correct: next,
          mistakes: wrong,
          explanation: `The series increases by ${step} letter(s) each time, so next is ${next}.`,
          hint: [`Check the gap between consecutive letters.`, `Gap is ${step}; next is ${next}.`],
        };
      },
    },
  ],

  calendar: [
    {
      key: 'calendar-day-gap',
      difficulty: 'medium',
      build: (c) => {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
        const start = c.int(0, 6);
        const after = c.pick([3, 5, 7, 10, 14]);
        const ans = days[(start + after) % 7];
        return {
          text: `If today is ${days[start]}, what day will it be after ${after} days?`,
          correct: ans,
          mistakes: days.filter((d) => d !== ans).slice(0, 4) as unknown as string[],
          explanation: `Move ${after} days ahead from ${days[start]} → ${ans}.`,
          hint: [`Add ${after} to the weekday index and take mod 7.`, `Result: ${ans}.`],
        };
      },
    },
  ],

  clock: [
    {
      key: 'clock-right-angle',
      difficulty: 'medium',
      build: (c) => {
        // At H:00, minute hand at 0, hour at 30H degrees. Right angle when |30H - 5.5M| = 90
        // Simpler fixed question variants:
        const items = [
          { q: 'What is the angle between the hands of a clock at 3:00?', ans: '90°', near: ['60°', '120°', '180°', '45°'] },
          { q: 'What is the angle between the hands of a clock at 6:00?', ans: '180°', near: ['90°', '120°', '60°', '0°'] },
          { q: 'What is the angle between the hands of a clock at 12:00?', ans: '0°', near: ['90°', '180°', '30°', '60°'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: e.q,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.ans,
          hint: [`Hour hand moves 30° per hour.`, `At exact hours the angle is easy to visualise.`],
        };
      },
    },
  ],

  venn_diagrams: [
    {
      key: 'venn-relation',
      difficulty: 'easy',
      build: (c) => {
        const items = [
          {
            q: 'Which best represents the relationship: Doctors, Mothers, Women?',
            ans: 'Some women are mothers; some mothers may be doctors',
            near: [
              'All doctors are mothers',
              'No woman is a doctor',
              'All mothers are doctors',
              'Doctors and women are disjoint',
            ],
          },
          {
            q: 'Which best represents: Triangles, Squares, Polygons?',
            ans: 'Triangles and squares are both polygons',
            near: [
              'All polygons are triangles',
              'Squares are triangles',
              'Polygons and triangles are disjoint',
              'Only squares are polygons',
            ],
          },
        ] as const;
        const e = c.pick(items);
        return {
          text: e.q,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.ans,
          hint: [`Think which sets contain which.`, `Correct description: ${e.ans}.`],
        };
      },
    },
  ],

  statement_conclusion: [
    {
      key: 'stmt-conclusion',
      difficulty: 'medium',
      build: (c) => {
        const items = [
          {
            stmt: 'All roses are flowers. Some flowers fade quickly.',
            ans: 'Nothing definite can be said about roses fading',
            near: [
              'All roses fade quickly',
              'No rose fades quickly',
              'Some roses are not flowers',
              'All flowers are roses',
            ],
          },
          {
            stmt: 'No mammal is a fish. Whales are mammals.',
            ans: 'Whales are not fish',
            near: [
              'Whales are fish',
              'Some fish are whales',
              'All mammals are whales',
              'No conclusion follows',
            ],
          },
        ] as const;
        const e = c.pick(items);
        return {
          text: `Statements: ${e.stmt}\n\nWhich conclusion follows?`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.ans,
          hint: [`Only use what the statements force.`, `Conclusion: ${e.ans}.`],
        };
      },
    },
  ],

  statement_assumption: [
    {
      key: 'stmt-assumption',
      difficulty: 'medium',
      build: (c) => {
        const items = [
          {
            stmt: 'Advertisement: "Use Brand X toothpaste for healthier gums."',
            ans: 'People want healthier gums',
            near: [
              'Brand X is free',
              'No other toothpaste works',
              'Dentists hate Brand X',
              'Gums cannot be healthy',
            ],
          },
          {
            stmt: 'Notice: "Passengers must arrive 2 hours before departure."',
            ans: 'Late arrival may cause problems for boarding',
            near: [
              'Flights never leave on time',
              'Airports are always empty',
              'Tickets are free',
              'Passengers dislike flying',
            ],
          },
        ] as const;
        const e = c.pick(items);
        return {
          text: `Statement: ${e.stmt}\n\nWhich is an implicit assumption?`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.ans,
          hint: [`An assumption is unstated but required for the statement to make sense.`, `Here: ${e.ans}.`],
        };
      },
    },
  ],

  cause_effect: [
    {
      key: 'cause-effect',
      difficulty: 'medium',
      build: (c) => {
        const items = [
          {
            a: 'The local river flooded the nearby fields.',
            b: 'Heavy rainfall occurred in the region for three days.',
            ans: 'B is the cause and A is its effect',
            near: [
              'A is the cause and B is its effect',
              'Both are independent causes',
              'Both are effects of independent causes',
              'A and B contradict each other',
            ],
          },
          {
            a: 'Many students scored very low in the mock test.',
            b: 'The mock test was much tougher than previous ones.',
            ans: 'B is the cause and A is its effect',
            near: [
              'A is the cause and B is its effect',
              'Both are independent effects',
              'A and B are unrelated',
              'Both are causes of each other',
            ],
          },
        ] as const;
        const e = c.pick(items);
        return {
          text: `A: ${e.a}\nB: ${e.b}\n\nWhich is true?`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.ans,
          hint: [`Ask which event naturally leads to the other.`, e.ans],
        };
      },
    },
  ],
};

/** Kept so a future template can vary the city names in puzzle stems. */
export const PUZZLE_CITIES = CITIES;
