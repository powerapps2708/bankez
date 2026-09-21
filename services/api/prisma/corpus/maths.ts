import {
  choose,
  factorial,
  fractionOf,
  gcd,
  num,
  permute,
  pct,
  ratioOf,
  ratioParts,
  rupees,
  type Template,
} from './lib.js';

export const MATHS_TEMPLATES: Record<string, Template[]> = {
  percentages: [
    {
      key: 'pct-exam-overlap',
      difficulty: 'hard',
      build: (c) => {
        const passed = c.pick([20, 24, 25, 28, 30, 32, 35, 36, 40]);
        const both = c.int(12, 20);
        const mathsFail = c.int(30, 44);
        const engFail = 100 - passed + both - mathsFail;
        const units = c.int(4, 15);
        const total = units * 100;
        const passedCount = passed * units;
        const failedEither = mathsFail + engFail - both;

        return {
          text:
            `In an examination ${mathsFail}% of the candidates failed in Quantitative Aptitude, ` +
            `${engFail}% failed in Reasoning and ${both}% failed in both. ` +
            `If ${passedCount} candidates passed in both the subjects, what was the total number of candidates?`,
          correct: String(total),
          mistakes: [
            String(Math.round((passedCount * 100) / failedEither)),
            String(Math.round((passedCount * 100) / (mathsFail + engFail))),
            String(Math.round((passedCount * 100) / (100 - both))),
            String(total + passedCount),
          ],
          explanation:
            `Failed in at least one = ${mathsFail} + ${engFail} − ${both} = ${failedEither}%. ` +
            `So ${100 - failedEither}% passed both. Total = ${passedCount} × 100 ÷ ${passed} = ${total}.`,
          hint: [
            `Add the two failure figures: ${mathsFail}% + ${engFail}% = ${mathsFail + engFail}%. This counts the ${both}% who failed both subjects twice over.`,
            `Remove that double count once: ${mathsFail + engFail}% − ${both}% = ${failedEither}% failed in at least one subject.`,
            `Everyone else passed both: 100% − ${failedEither}% = ${passed}%.`,
            `That ${passed}% is the ${passedCount} candidates given, so 1% = ${passedCount} ÷ ${passed} = ${units}.`,
            `Total = ${units} × 100 = ${total} candidates.`,
          ],
        };
      },
    },
    {
      key: 'pct-income-chain',
      difficulty: 'medium',
      build: (c) => {
        const rent = c.pick([20, 25, 30, 40]);
        const food = c.pick([20, 25, 40, 50]);
        const salary = c.int(20, 90) * 1000;
        const afterRent = salary * (1 - rent / 100);
        const saving = afterRent * (1 - food / 100);
        const keep = (1 - rent / 100) * (1 - food / 100);

        return {
          text:
            `Ravi spends ${rent}% of his monthly salary on rent and ${food}% of the remaining amount on ` +
            `household expenses. If he is left with ${rupees(saving)}, what is his monthly salary?`,
          correct: rupees(salary),
          mistakes: [
            rupees(saving / (1 - (rent + food) / 100)),
            rupees(saving / (1 - food / 100)),
            rupees(saving * (1 + (rent + food) / 100)),
            rupees(afterRent),
          ],
          explanation:
            `After rent he keeps ${100 - rent}% = ${rupees(afterRent)}. He then keeps ${100 - food}% of that, ` +
            `so ${rupees(saving)} = salary × ${(1 - rent / 100).toFixed(2)} × ${(1 - food / 100).toFixed(2)}. Salary = ${rupees(salary)}.`,
          hint: [
            `Rent eats ${rent}%, so ${100 - rent}% of the salary survives. As a multiplier that is ${(1 - rent / 100).toFixed(2)}.`,
            `Household expenses take ${food}% of what is left, not of the salary, so another multiplier of ${(1 - food / 100).toFixed(2)} applies.`,
            `Combined he keeps ${(1 - rent / 100).toFixed(2)} × ${(1 - food / 100).toFixed(2)} = ${keep.toFixed(2)} of his salary.`,
            `That fraction equals ${rupees(saving)}, so salary = ${Math.round(saving)} ÷ ${keep.toFixed(2)} = ${rupees(salary)}.`,
            `Note that adding the percentages (${rent} + ${food} = ${rent + food}%) gives the wrong answer, because the second is charged on a smaller base.`,
          ],
        };
      },
    },
    {
      key: 'pct-two-step-change',
      difficulty: 'medium',
      build: (c) => {
        const up = c.pick([10, 15, 20, 25]);
        const down = c.pick([10, 20, 25]);
        const start = c.int(12, 60) * 500;
        const mid = start * (1 + up / 100);
        const after = mid * (1 - down / 100);
        const net = ((after - start) / start) * 100;

        return {
          text:
            `The production of a factory rose by ${up}% in 2022 and then fell by ${down}% in 2023. ` +
            `If the production at the start of 2022 was ${start} units, what was it at the end of 2023?`,
          correct: num(after),
          mistakes: [
            num(start * (1 + (up - down) / 100)),
            num(start * (1 + up / 100) - down),
            num(start * (1 - down / 100) * (1 + up / 100) + start * (up / 100)),
            num(start),
          ],
          explanation:
            `${start} × ${(1 + up / 100).toFixed(2)} × ${(1 - down / 100).toFixed(2)} = ${num(after)} units ` +
            `(a net change of ${num(net)}%).`,
          hint: [
            `A rise of ${up}% means multiplying by ${(1 + up / 100).toFixed(2)}.`,
            `End of 2022: ${start} × ${(1 + up / 100).toFixed(2)} = ${num(mid)} units.`,
            `The ${down}% fall applies to that new figure, so multiply by ${(1 - down / 100).toFixed(2)}.`,
            `End of 2023: ${num(mid)} × ${(1 - down / 100).toFixed(2)} = ${num(after)} units.`,
            `The net change is ${num(net)}%, not ${up - down}% — the fall is taken on a bigger base than the rise was.`,
          ],
        };
      },
    },
  ],

  ratio: [
    {
      key: 'ratio-share-difference',
      difficulty: 'medium',
      build: (c) => {
        const a = c.int(2, 5);
        // Keeping R at least two parts clear of P stops the difference from
        // collapsing onto the value of a single part.
        const d = a + c.int(2, 6);
        const b = c.int(3, 9);
        const unit = c.int(30, 400) * 10;
        const total = (a + b + d) * unit;
        const diff = (d - a) * unit;

        return {
          text:
            `A sum of ${rupees(total)} is divided among P, Q and R in the ratio ${a}:${b}:${d}. ` +
            `By how much does R's share exceed P's share?`,
          correct: rupees(diff),
          mistakes: [
            rupees(d * unit),
            rupees(a * unit),
            rupees((d + a) * unit),
            rupees(b * unit),
            rupees(unit),
          ],
          explanation:
            `Total parts = ${a + b + d}, so one part = ${rupees(unit)}. ` +
            `R − P = (${d} − ${a}) parts = ${Math.abs(d - a)} × ${rupees(unit)} = ${rupees(diff)}.`,
          hint: [
            `Add all three ratio numbers to see how many parts the money splits into: ${a} + ${b} + ${d} = ${a + b + d} parts.`,
            `One part = ${rupees(total)} ÷ ${a + b + d} = ${rupees(unit)}.`,
            `R holds ${d} parts and P holds ${a} parts, so R is ahead by ${d} − ${a} = ${d - a} parts.`,
            `Difference = ${d - a} × ${rupees(unit)} = ${rupees(diff)}.`,
          ],
        };
      },
    },
    {
      key: 'ratio-ages-future',
      difficulty: 'medium',
      build: (c) => {
        const k = c.int(2, 9);
        const a = c.int(2, 6);
        const b = a + c.int(1, 4);
        const years = c.int(4, 12);
        const ageA = a * k;
        const ageB = b * k;
        const [p, q] = ratioParts(ageA + years, ageB + years);

        return {
          text:
            `The present ages of Anil and Bhavna are in the ratio ${a}:${b}. After ${years} years the ratio ` +
            `of their ages will be ${p}:${q}. What is Bhavna's present age?`,
          correct: `${ageB} years`,
          mistakes: [
            `${ageA} years`,
            `${ageB + years} years`,
            `${b * (k + years)} years`,
            `${ageB - years > 0 ? ageB - years : ageB + 2 * years} years`,
          ],
          explanation:
            `Let the ages be ${a}x and ${b}x. Adding ${years} to both gives the ratio ` +
            `${p}:${q}, which solves to x = ${k}. Bhavna = ${b} × ${k} = ${ageB} years.`,
          hint: [
            `Write the present ages as ${a}x and ${b}x — the same x, because they share one ratio.`,
            `In ${years} years they become ${a}x + ${years} and ${b}x + ${years}, and that pair is in the ratio ${p}:${q}.`,
            `Cross-multiply: ${p}(${b}x + ${years}) = ${q}(${a}x + ${years}).`,
            `Expand: ${p * b}x + ${p * years} = ${q * a}x + ${q * years}, so ${Math.abs(p * b - q * a)}x = ${Math.abs(q * years - p * years)} and x = ${k}.`,
            `Bhavna is ${b}x = ${b} × ${k} = ${ageB} years old. Note the years get added to the ages, never to the ratio numbers.`,
          ],
        };
      },
    },
    {
      key: 'ratio-compound-chain',
      difficulty: 'medium',
      build: (c) => {
        const a = c.int(2, 8);
        const b = a + c.int(1, 5);
        const b2 = c.int(2, 7);
        const d = b2 + c.int(1, 6);

        return {
          text: `If A : B = ${a} : ${b} and B : C = ${b2} : ${d}, then what is A : C?`,
          correct: ratioOf(a * b2, b * d),
          mistakes: [
            ratioOf(a * d, b * b2),
            ratioOf(a, d),
            ratioOf(a + b2, b + d),
            ratioOf(a * b, b2 * d),
            ratioOf(b * b2, a * d),
            ratioOf(a * b2 + 1, b * d),
            ratioOf(a, b + d),
          ],
          explanation:
            `Make B common: A : B : C = ${a * b2} : ${b * b2} : ${b * d}. Hence A : C = ` +
            `${a * b2} : ${b * d} = ${ratioOf(a * b2, b * d)}.`,
          hint: [
            `B is written as ${b} in the first ratio but ${b2} in the second, so the two cannot be joined yet.`,
            `Scale the first ratio by ${b2}: A : B becomes ${a * b2} : ${b * b2}.`,
            `Scale the second ratio by ${b}: B : C becomes ${b2 * b} : ${d * b}.`,
            `B now reads ${b * b2} in both, so the chain is A : B : C = ${a * b2} : ${b * b2} : ${b * d}.`,
            `Read off the two ends: A : C = ${a * b2} : ${b * d}, which reduces to ${ratioOf(a * b2, b * d)}.`,
          ],
        };
      },
    },
  ],

  profit_loss: [
    {
      key: 'pl-markup-discount',
      difficulty: 'medium',
      build: (c) => {
        const markup = c.pick([20, 25, 30, 35, 40, 50, 60]);
        const disc = c.pick([10, 12, 15, 20, 25]);
        const sp = (100 + markup) * (1 - disc / 100);
        const profit = sp - 100;

        return {
          text:
            `A shopkeeper marks his goods ${markup}% above the cost price and then allows a discount of ` +
            `${disc}% on the marked price. What is his profit percentage?`,
          correct: pct(profit),
          mistakes: [pct(markup - disc), pct(markup + disc), pct(disc), pct(((100 + markup) * disc) / 100)],
          explanation:
            `Take CP = 100, so MP = ${100 + markup} and SP = ${100 + markup} × ${(100 - disc) / 100} = ` +
            `${num(sp)}. Profit = ${num(profit)}%.`,
          hint: [
            `Assume the cost price is ₹100 — no figure is given, and this makes every step plain arithmetic.`,
            `Marked price = 100 + ${markup}% of 100 = ₹${100 + markup}.`,
            `The discount comes off the marked price, not the cost: SP = ${100 + markup} × ${((100 - disc) / 100).toFixed(2)} = ₹${num(sp)}.`,
            `Profit = ${num(sp)} − 100 = ₹${num(profit)} on a cost of ₹100.`,
            `Profit% = ${num(profit)} ÷ 100 × 100 = ${pct(profit)}. Simply doing ${markup} − ${disc} = ${markup - disc}% is the trap.`,
          ],
        };
      },
    },
    {
      key: 'pl-equal-sp-both',
      difficulty: 'hard',
      build: (c) => {
        const x = c.pick([10, 12, 15, 20, 25, 30]);
        const loss = (x * x) / 100;
        const sp = c.int(6, 40) * 100;
        const cpGain = (sp * 100) / (100 + x);
        const cpLoss = (sp * 100) / (100 - x);
        const totalCp = cpGain + cpLoss;

        return {
          text:
            `A dealer sells two watches for ${rupees(sp)} each. On one he gains ${x}% and on the other he ` +
            `loses ${x}%. What is his overall percentage loss in the transaction?`,
          correct: `Loss of ${num(loss)}%`,
          mistakes: ['No profit no loss', `Gain of ${num(loss)}%`, `Loss of ${x}%`, `Loss of ${num(x / 2)}%`],
          explanation:
            `When the same selling price gives x% gain and x% loss, the net is always a loss of x²/100 = ` +
            `${x}²/100 = ${num(loss)}%.`,
          hint: [
            `The two cost prices differ, so the gain and loss do not simply cancel. Work each one out.`,
            `Watch sold at ${x}% gain: CP = ${sp} × 100 ÷ ${100 + x} = ₹${num(cpGain)}.`,
            `Watch sold at ${x}% loss: CP = ${sp} × 100 ÷ ${100 - x} = ₹${num(cpLoss)}.`,
            `Total cost = ₹${num(totalCp)}, total received = 2 × ${sp} = ₹${2 * sp}, so he is short ₹${num(totalCp - 2 * sp)}.`,
            `Loss% = ${num(totalCp - 2 * sp)} ÷ ${num(totalCp)} × 100 = ${num(loss)}%. Shortcut worth memorising: equal gain and loss percentages on a common SP always give a loss of x²/100 = ${x}²/100 = ${num(loss)}%.`,
          ],
        };
      },
    },
    {
      key: 'pl-sp-equals-cp-count',
      difficulty: 'hard',
      build: (c) => {
        const n = c.int(6, 18);
        const m = n + c.int(1, 6);
        const profit = ((m - n) / n) * 100;

        return {
          text:
            `The selling price of ${n} articles is equal to the cost price of ${m} articles. ` +
            `What is the profit percentage?`,
          correct: pct(profit),
          mistakes: [pct(((m - n) / m) * 100), pct(m - n), pct((n / m) * 100), pct(((m + n) / n) * 100)],
          explanation:
            `Let CP of one article = 1. Then SP of ${n} articles = ${m}, so CP of those ${n} = ${n}. ` +
            `Profit = ${m - n} on a cost of ${n} = ${num(profit)}%.`,
          hint: [
            `Let one article cost ₹1. Then ${m} articles cost ₹${m}.`,
            `Selling ${n} articles brings in that same ₹${m}, because the question says the two amounts are equal.`,
            `Those ${n} articles cost him ₹${n}, so profit = ${m} − ${n} = ₹${m - n}.`,
            `Profit% = profit ÷ cost price × 100 = ${m - n} ÷ ${n} × 100 = ${pct(profit)}.`,
            `Dividing by ${m} (the selling price) instead of ${n} is the usual slip.`,
          ],
        };
      },
    },
  ],

  interest: [
    {
      key: 'int-ci-si-difference',
      difficulty: 'hard',
      build: (c) => {
        const r = c.pick([4, 5, 6, 8, 10, 12]);
        const p = c.int(5, 60) * 1000;
        const si = (p * r * 2) / 100;
        const ci = p * (Math.pow(1 + r / 100, 2) - 1);
        const diff = p * (r / 100) * (r / 100);

        return {
          text:
            `The difference between the compound interest and the simple interest on a sum of ${rupees(p)} ` +
            `at ${r}% per annum for 2 years is:`,
          correct: rupees(diff),
          mistakes: [rupees(si), rupees(ci), rupees(diff * 2), rupees((p * r) / 100)],
          explanation:
            `For 2 years the gap is only the interest earned on the first year's interest: ` +
            `P(r/100)² = ${p} × ${(r / 100).toFixed(2)}² = ${rupees(diff)}.`,
          hint: [
            `Simple interest for 2 years = ${p} × ${r} × 2 ÷ 100 = ₹${num(si)}.`,
            `Compound interest for 2 years = ${p} × (1 + ${r}/100)² − ${p} = ${p} × ${Math.pow(1 + r / 100, 2).toFixed(4)} − ${p} = ₹${num(ci)}.`,
            `Difference = ${num(ci)} − ${num(si)} = ₹${num(diff)}.`,
            `Why it is so small: the only thing compounding adds over two years is one year of interest on the first year's interest, which is P × (r/100)² = ${p} × ${(r / 100).toFixed(2)}² = ₹${num(diff)}. Use that shortcut and you can skip the first two steps.`,
          ],
        };
      },
    },
    {
      key: 'int-ci-amount',
      difficulty: 'medium',
      build: (c) => {
        const r = c.pick([5, 10, 20]);
        const t = c.pick([2, 3]);
        const p = c.int(4, 40) * 1000;
        const factor = Math.pow(1 + r / 100, t);
        const amount = p * factor;
        const ci = amount - p;

        return {
          text:
            `Find the compound interest on ${rupees(p)} at ${r}% per annum for ${t} years, ` +
            `compounded annually.`,
          correct: rupees(ci),
          mistakes: [
            rupees((p * r * t) / 100),
            rupees(amount),
            rupees(p * (r / 100) * t + p * (r / 100) * (r / 100)),
            rupees(p * Math.pow(1 + r / 100, t - 1) - p),
          ],
          explanation:
            `Amount = ${p} × (1 + ${r}/100)^${t} = ${rupees(amount)}. ` +
            `Compound interest = ${rupees(amount)} − ${rupees(p)} = ${rupees(ci)}.`,
          hint: [
            `Find the amount first: Amount = P(1 + r/100)^t = ${p} × (1 + ${r}/100)^${t}.`,
            `1 + ${r}/100 = ${(1 + r / 100).toFixed(2)}, and ${(1 + r / 100).toFixed(2)} raised to ${t} = ${factor.toFixed(4)}.`,
            `Amount = ${p} × ${factor.toFixed(4)} = ₹${num(amount)}.`,
            `The question asks for the interest, not the amount, so subtract the principal: ${num(amount)} − ${p} = ₹${num(ci)}.`,
            `Stopping at ₹${num(amount)} is the most common mistake in this question type.`,
          ],
        };
      },
    },
    {
      key: 'int-si-find-rate',
      difficulty: 'medium',
      build: (c) => {
        const r = c.int(4, 15);
        const t = c.int(3, 8);
        const p = c.int(3, 30) * 1000;
        const si = (p * r * t) / 100;
        const amount = p + si;

        return {
          text:
            `A sum of ${rupees(p)} amounts to ${rupees(amount)} in ${t} years at simple interest. ` +
            `What is the rate of interest per annum?`,
          correct: pct(r),
          mistakes: [pct((amount * 100) / (p * t)), pct(si / t / 100), pct(r * t), pct((si * 100) / (amount * t))],
          explanation:
            `Interest = ${rupees(amount)} − ${rupees(p)} = ${rupees(si)}. ` +
            `Rate = 100 × ${si} ÷ (${p} × ${t}) = ${r}%.`,
          hint: [
            `"Amounts to" includes the principal, so strip it out first: interest = ${amount} − ${p} = ₹${si}.`,
            `The simple interest formula is SI = P × R × T ÷ 100.`,
            `Rearrange for the rate: R = 100 × SI ÷ (P × T).`,
            `R = 100 × ${si} ÷ (${p} × ${t}) = ${si * 100} ÷ ${p * t}.`,
            `R = ${r}% per annum. Feeding ₹${amount} into the formula instead of ₹${si} is the trap.`,
          ],
        };
      },
    },
  ],

  time_work: [
    {
      key: 'tw-partner-alone',
      difficulty: 'medium',
      build: (c) => {
        // Curated pairs so the combined time is always a whole number of days.
        const [a, b] = c.pick([
          [3, 6], [4, 12], [5, 20], [6, 12], [6, 30], [8, 24], [9, 18], [10, 15],
          [12, 24], [12, 36], [15, 30], [20, 30], [10, 40], [14, 35], [16, 48],
        ] as const);
        const together = (a * b) / (a + b);

        return {
          text:
            `A and B working together can finish a job in ${together} days. A alone can finish the same ` +
            `job in ${a} days. How long will B alone take to finish it?`,
          correct: `${b} days`,
          mistakes: [
            `${num(a - together)} days`,
            `${num(a + together)} days`,
            `${num(together * 2)} days`,
            `${a} days`,
            `${num(b / 2)} days`,
          ],
          explanation:
            `B's one-day work = 1/${together} − 1/${a} = ${fractionOf(a - together, a * together)}. ` +
            `So B alone needs ${b} days.`,
          hint: [
            `Turn each "days to finish" into a share of the job done per day, which is just the reciprocal.`,
            `Together they do 1/${together} of the job each day. A alone does 1/${a} each day.`,
            `B's daily share = 1/${together} − 1/${a} = ${fractionOf(a - together, a * together)} of the job.`,
            `Flip that fraction back over to get the days: B alone needs ${b} days.`,
            `Subtracting the day counts (${a} − ${together} = ${a - together}) does not work, because days and work rates are inverses of each other.`,
          ],
        };
      },
    },
    {
      key: 'tw-one-leaves',
      difficulty: 'hard',
      build: (c) => {
        const a = c.pick([10, 12, 15, 18, 20, 24, 30]);
        const b = c.pick([12, 15, 20, 24, 30, 36]);
        const k = c.int(2, 5);
        const rate = 1 / a + 1 / b;
        const doneTogether = k * rate;
        const remaining = 1 - doneTogether;
        const extra = remaining * b;
        const total = k + extra;

        return {
          text:
            `A can complete a work in ${a} days and B in ${b} days. They start together but A leaves after ` +
            `${k} days. In how many days in total will the work be completed?`,
          correct: `${num(total)} days`,
          mistakes: [`${num(extra)} days`, `${num(k + remaining * a)} days`, `${num(b)} days`, `${num(k + b)} days`],
          explanation:
            `In ${k} days together they finish ${num(doneTogether * 100)}% of the work. B alone does the ` +
            `remaining ${num(remaining * 100)}% in ${num(extra)} days, so the total is ${num(total)} days.`,
          hint: [
            `A does 1/${a} of the job a day and B does 1/${b}, so together they do 1/${a} + 1/${b} = ${fractionOf(a + b, a * b)} a day.`,
            `In the ${k} days they worked together they finished ${k} × ${fractionOf(a + b, a * b)} = ${num(doneTogether)} of the job.`,
            `That leaves 1 − ${num(doneTogether)} = ${num(remaining)} of the job still to do.`,
            `B works alone from here at 1/${b} a day, so he needs ${num(remaining)} × ${b} = ${num(extra)} more days.`,
            `Total = the ${k} shared days + ${num(extra)} = ${num(total)} days. Forgetting to add the shared days back is the usual error.`,
          ],
        };
      },
    },
    {
      key: 'tw-efficiency-gap',
      difficulty: 'hard',
      build: (c) => {
        // Each efficiency gap only divides cleanly for certain combined times.
        const [x, times] = c.pick([
          [25, [8, 12, 16, 20]],
          [50, [6, 8, 10, 12, 14]],
          [100, [5, 6, 7, 8, 9, 10, 12]],
        ] as const);
        const T = c.pick(times);
        const bTime = (T * (200 + x)) / 100;
        const aTime = (bTime * 100) / (100 + x);

        return {
          text:
            `A is ${x}% more efficient than B. Working together they complete a task in ${T} days. ` +
            `How many days would B alone take?`,
          correct: `${num(bTime)} days`,
          mistakes: [
            `${num(aTime)} days`,
            `${num(bTime + T)} days`,
            `${num(bTime - T)} days`,
            `${num(T * 2)} days`,
            `${num((T * (100 + x)) / 100)} days`,
          ],
          explanation:
            `Efficiency A : B = ${100 + x} : 100, so time A : B = 100 : ${100 + x}. ` +
            `Solving 1/A + 1/B = 1/${T} gives B = ${num(bTime)} days.`,
          hint: [
            `A being ${x}% more efficient means efficiency A : B = ${100 + x} : 100.`,
            `Time is the inverse of efficiency, so the time ratio flips to A : B = 100 : ${100 + x}. Call A's time 100t and B's time ${100 + x}t.`,
            `Daily work: A does 1/100t, B does 1/${100 + x}t, and together that must equal 1/${T}.`,
            `Adding the two fractions gives ${200 + x} ÷ (${100 * (100 + x)}t) = 1/${T}, so t = ${T} × ${200 + x} ÷ ${100 * (100 + x)}.`,
            `B's time = ${100 + x}t = ${T} × ${200 + x} ÷ 100 = ${num(bTime)} days. (A alone would take ${num(aTime)} days.)`,
          ],
        };
      },
    },
  ],

  time_speed_distance: [
    {
      key: 'tsd-train-platform',
      difficulty: 'medium',
      build: (c) => {
        const len = c.int(10, 30) * 10;
        const plat = c.int(15, 45) * 10;
        const speedKmph = c.pick([36, 45, 54, 60, 72, 90]);
        const t = (len + plat) / (speedKmph * (5 / 18));

        return {
          text:
            `A train ${len} metres long crosses a platform ${plat} metres long in ${num(t)} seconds. ` +
            `What is the speed of the train in km/h?`,
          correct: `${num(speedKmph)} km/h`,
          mistakes: [
            `${num((len / t) * 3.6)} km/h`,
            `${num((plat / t) * 3.6)} km/h`,
            `${num(len + plat)} km/h`,
            `${num(speedKmph * (5 / 18))} km/h`,
          ],
          explanation:
            `To cross a platform the train covers its own length plus the platform: ${len} + ${plat} = ` +
            `${len + plat} m in ${num(t)} s. Speed = ${num((len + plat) / t)} m/s × 18/5 = ${num(speedKmph)} km/h.`,
          hint: [
            `To clear a platform the train must travel its own length plus the platform length — the nose enters at the start and the tail leaves at the end.`,
            `Distance = ${len} + ${plat} = ${len + plat} metres.`,
            `Speed = distance ÷ time = ${len + plat} ÷ ${num(t)} = ${num((len + plat) / t)} m/s.`,
            `Convert m/s to km/h by multiplying by 18/5: ${num((len + plat) / t)} × 3.6 = ${num(speedKmph)} km/h.`,
          ],
        };
      },
    },
    {
      key: 'tsd-boat-stream',
      difficulty: 'medium',
      build: (c) => {
        const boat = c.int(8, 20);
        const stream = c.int(2, Math.max(3, boat - 5));
        const down = boat + stream;
        const up = boat - stream;
        const dist = down * up;

        return {
          text:
            `A boat covers ${dist} km downstream in ${num(dist / down)} hours and the same ${dist} km ` +
            `upstream in ${num(dist / up)} hours. What is the speed of the boat in still water?`,
          correct: `${boat} km/h`,
          mistakes: [`${stream} km/h`, `${down} km/h`, `${up} km/h`, `${num((down + up) / 4)} km/h`],
          explanation:
            `Downstream speed = ${down} km/h, upstream = ${up} km/h. ` +
            `Still water speed = (${down} + ${up}) ÷ 2 = ${boat} km/h.`,
          hint: [
            `Get the two speeds by dividing the distance by each time.`,
            `Downstream speed = ${dist} ÷ ${num(dist / down)} = ${down} km/h.`,
            `Upstream speed = ${dist} ÷ ${num(dist / up)} = ${up} km/h.`,
            `Downstream is boat + current and upstream is boat − current, so the average of the two cancels the current.`,
            `Boat in still water = (${down} + ${up}) ÷ 2 = ${boat} km/h. (Half their difference gives the current: (${down} − ${up}) ÷ 2 = ${stream} km/h.)`,
          ],
        };
      },
    },
    {
      key: 'tsd-trains-cross',
      difficulty: 'hard',
      build: (c) => {
        const l1 = c.int(10, 25) * 10;
        const l2 = c.int(10, 25) * 10;
        const s1 = c.pick([54, 63, 72, 81, 90]);
        const s2 = c.pick([36, 45, 54, 63]);
        const rel = (s1 + s2) * (5 / 18);
        const t = (l1 + l2) / rel;

        return {
          text:
            `Two trains ${l1} m and ${l2} m long are running in opposite directions at ${s1} km/h and ` +
            `${s2} km/h. How long will they take to cross each other completely?`,
          correct: `${num(t)} seconds`,
          mistakes: [
            `${num((l1 + l2) / (Math.abs(s1 - s2) * (5 / 18)))} seconds`,
            `${num(l1 / rel)} seconds`,
            `${num((l1 + l2) / (s1 + s2))} seconds`,
            `${num(t * 2)} seconds`,
          ],
          explanation:
            `Opposite directions means the speeds add: ${s1} + ${s2} = ${s1 + s2} km/h = ${num(rel)} m/s. ` +
            `Combined length ${l1 + l2} m ÷ ${num(rel)} m/s = ${num(t)} s.`,
          hint: [
            `"Cross each other completely" means covering both lengths: ${l1} + ${l2} = ${l1 + l2} metres.`,
            `They run towards each other, so the speeds add: ${s1} + ${s2} = ${s1 + s2} km/h. (You would subtract only if they ran the same way.)`,
            `Convert to m/s before dividing: ${s1 + s2} × 5/18 = ${num(rel)} m/s.`,
            `Time = ${l1 + l2} ÷ ${num(rel)} = ${num(t)} seconds.`,
          ],
        };
      },
    },
  ],

  averages: [
    {
      key: 'avg-overlapping-middle',
      difficulty: 'hard',
      build: (c) => {
        const k = c.pick([3, 4, 5, 6]);
        const n = 2 * k + 1;
        const avg = c.int(20, 80);
        const lo = c.int(1, 6);
        // An equal shift either side would put the middle number exactly on the
        // overall average, which is also the most tempting wrong answer.
        const hi = lo + c.int(1, 5);
        const a1 = avg - lo;
        const a2 = avg + hi;
        const middle = (k + 1) * a1 + (k + 1) * a2 - n * avg;

        return {
          text:
            `The average of ${n} numbers is ${avg}. The average of the first ${k + 1} numbers is ${a1} and ` +
            `the average of the last ${k + 1} numbers is ${a2}. What is the ${k + 1}th number?`,
          correct: String(middle),
          mistakes: [
            String(avg),
            String(a1 + a2),
            String(Math.round((a1 + a2) / 2)),
            String(n * avg - (k + 1) * a1),
            String((k + 1) * a1 + (k + 1) * a2 - (n - 1) * avg),
          ],
          explanation:
            `Sum of first ${k + 1} plus sum of last ${k + 1} counts the middle number twice: ` +
            `${(k + 1) * a1} + ${(k + 1) * a2} − ${n * avg} = ${middle}.`,
          hint: [
            `Total of all ${n} numbers = ${n} × ${avg} = ${n * avg}.`,
            `The first ${k + 1} numbers add up to ${k + 1} × ${a1} = ${(k + 1) * a1}.`,
            `The last ${k + 1} numbers add up to ${k + 1} × ${a2} = ${(k + 1) * a2}.`,
            `Those two groups cover ${2 * (k + 1)} slots but the list only holds ${n}, so the ${k + 1}th number sits in both groups and has been counted twice.`,
            `Middle number = ${(k + 1) * a1} + ${(k + 1) * a2} − ${n * avg} = ${middle}.`,
          ],
        };
      },
    },
    {
      key: 'avg-replacement',
      difficulty: 'medium',
      build: (c) => {
        const n = c.int(6, 20);
        const inc = c.pick([1, 1.5, 2, 2.5, 3]);
        const old = c.int(45, 75);
        const fresh = old + n * inc;

        return {
          text:
            `The average weight of ${n} students increases by ${num(inc)} kg when a student weighing ` +
            `${old} kg is replaced by a new student. What is the weight of the new student?`,
          correct: `${num(fresh)} kg`,
          mistakes: [`${num(old + inc)} kg`, `${num(old + n)} kg`, `${num(n * inc)} kg`, `${num(old - n * inc)} kg`],
          explanation:
            `The total rises by ${n} × ${num(inc)} = ${num(n * inc)} kg, and that entire rise comes from ` +
            `one swap. New weight = ${old} + ${num(n * inc)} = ${num(fresh)} kg.`,
          hint: [
            `The average went up by ${num(inc)} kg for each of ${n} students, so the group total went up by ${n} × ${num(inc)} = ${num(n * inc)} kg.`,
            `Only one person changed, so that entire ${num(n * inc)} kg increase came from the swap alone.`,
            `New student = weight of the one who left + the whole increase = ${old} + ${num(n * inc)} = ${num(fresh)} kg.`,
            `Adding just ${num(inc)} kg to ${old} is the trap — the rise in the average is not the rise in one person's weight.`,
          ],
        };
      },
    },
    {
      key: 'avg-innings',
      difficulty: 'medium',
      build: (c) => {
        const n = c.int(8, 30);
        const inc = c.int(2, 5);
        const newAvg = c.int(30, 60);
        const oldAvg = newAvg - inc;
        const runs = newAvg * (n + 1) - oldAvg * n;

        return {
          text:
            `A batsman had an average of ${oldAvg} runs after ${n} innings. He scores ${runs} runs in his ` +
            `next innings. What is his new average?`,
          correct: String(newAvg),
          mistakes: [String(oldAvg + inc * 2), String(Math.round((oldAvg + runs) / 2)), String(oldAvg), String(newAvg + 1)],
          explanation:
            `New total = ${oldAvg} × ${n} + ${runs} = ${oldAvg * n + runs} over ${n + 1} innings, ` +
            `giving an average of ${newAvg}.`,
          hint: [
            `Rebuild the running total from the average: runs so far = ${oldAvg} × ${n} = ${oldAvg * n}.`,
            `Add the new innings: ${oldAvg * n} + ${runs} = ${oldAvg * n + runs} runs.`,
            `He has now batted ${n} + 1 = ${n + 1} times.`,
            `New average = ${oldAvg * n + runs} ÷ ${n + 1} = ${newAvg}.`,
            `Averaging ${oldAvg} with ${runs} directly is wrong, because ${oldAvg} already stands for ${n} innings while ${runs} is only one.`,
          ],
        };
      },
    },
  ],

  mixtures: [
    {
      key: 'mix-add-water',
      difficulty: 'medium',
      build: (c) => {
        const a = c.int(3, 9);
        const b = c.int(1, 5);
        const unit = c.int(3, 12);
        const vol = (a + b) * unit;
        const milk = a * unit;
        const water = b * unit;
        const add = c.int(2, 15);

        return {
          text:
            `A vessel contains ${vol} litres of a mixture of milk and water in the ratio ${a}:${b}. ` +
            `If ${add} litres of water is added, what is the new ratio of milk to water?`,
          correct: ratioOf(milk, water + add),
          mistakes: [ratioOf(milk, water), ratioOf(milk + add, water), ratioOf(a, b + add), ratioOf(milk, vol + add)],
          explanation:
            `Milk = ${milk} L and water = ${water} L. Adding water gives ${milk} : ${water + add} = ` +
            `${ratioOf(milk, water + add)}.`,
          hint: [
            `Turn the ratio into actual litres first. ${a}:${b} means ${a + b} parts, so one part = ${vol} ÷ ${a + b} = ${unit} litres.`,
            `Milk = ${a} × ${unit} = ${milk} L, water = ${b} × ${unit} = ${water} L.`,
            `Adding ${add} L of water changes only the water: ${water} + ${add} = ${water + add} L. The milk is untouched at ${milk} L.`,
            `New ratio = ${milk} : ${water + add}, which reduces to ${ratioOf(milk, water + add)}.`,
            `Adding ${add} onto the ratio number ${b} instead of onto the ${water} litres is the trap.`,
          ],
        };
      },
    },
    {
      key: 'mix-alligation',
      difficulty: 'hard',
      build: (c) => {
        const cheap = c.int(20, 60);
        const dear = cheap + c.int(10, 50);
        const mean = cheap + c.int(3, dear - cheap - 3);

        return {
          text:
            `In what ratio must rice costing ${rupees(cheap)} per kg be mixed with rice costing ` +
            `${rupees(dear)} per kg so that the mixture is worth ${rupees(mean)} per kg?`,
          correct: ratioOf(dear - mean, mean - cheap),
          mistakes: [
            ratioOf(mean - cheap, dear - mean),
            ratioOf(cheap, dear),
            ratioOf(dear, cheap),
            ratioOf(mean, dear - cheap),
          ],
          explanation:
            `By alligation, cheaper : dearer = (${dear} − ${mean}) : (${mean} − ${cheap}) = ` +
            `${dear - mean} : ${mean - cheap} = ${ratioOf(dear - mean, mean - cheap)}.`,
          hint: [
            `Line up the three prices: cheaper ₹${cheap}, mean ₹${mean}, dearer ₹${dear}.`,
            `In alligation each quantity is proportional to the distance from the mean to the *other* price, crosswise.`,
            `Cheaper rice's share = dearer − mean = ${dear} − ${mean} = ${dear - mean}.`,
            `Dearer rice's share = mean − cheaper = ${mean} − ${cheap} = ${mean - cheap}.`,
            `Ratio cheaper : dearer = ${dear - mean} : ${mean - cheap} = ${ratioOf(dear - mean, mean - cheap)}. Swapping these two round is the classic error.`,
          ],
        };
      },
    },
    {
      key: 'mix-repeated-replacement',
      difficulty: 'hard',
      build: (c) => {
        const vol = c.pick([40, 50, 60, 80, 100, 120]);
        // Drawing out a large share of a small vessel drives the wrong answers
        // negative, so keep each draw to a quarter of the vessel or less.
        const out = vol / c.pick([4, 5, 8, 10]);
        const times = 2;
        const factor = 1 - out / vol;
        const afterOne = vol * factor;
        const finalMilk = vol * Math.pow(factor, times);

        return {
          text:
            `A vessel is full of ${vol} litres of pure milk. ${out} litres is drawn out and replaced with ` +
            `water. This operation is performed ${times} times in all. How much milk remains in the vessel?`,
          correct: `${num(finalMilk)} litres`,
          mistakes: [
            `${num(vol - times * out)} litres`,
            `${num(vol - out)} litres`,
            `${num(vol * Math.pow(factor, times + 1))} litres`,
            `${num(vol - (out * out) / vol)} litres`,
          ],
          explanation:
            `Each operation leaves ${num(factor)} of the milk, so after ${times} rounds: ` +
            `${vol} × (1 − ${out}/${vol})² = ${num(finalMilk)} litres.`,
          hint: [
            `Each draw takes ${out} L out of ${vol} L, so the fraction that survives is 1 − ${out}/${vol} = ${num(factor)}.`,
            `After round 1: ${vol} × ${num(factor)} = ${num(afterOne)} L of milk left.`,
            `Round 2 is the key step — the vessel now holds a mixture, so this draw removes water as well as milk. Apply the same fraction again rather than subtracting ${out} L.`,
            `After round 2: ${num(afterOne)} × ${num(factor)} = ${num(finalMilk)} L.`,
            `As a formula: V(1 − x/V)ⁿ = ${vol} × ${num(factor)}² = ${num(finalMilk)} litres. Subtracting ${out} twice would wrongly give ${num(vol - times * out)} L.`,
          ],
        };
      },
    },
  ],

  linear_equations: [
    {
      key: 'lin-simultaneous',
      difficulty: 'medium',
      build: (c) => {
        const x = c.int(2, 15);
        const y = c.int(2, 15);
        const a = c.int(2, 9);
        const b = c.int(2, 9);
        const d = c.int(2, 9);
        const e = c.int(2, 9);
        const p = a * x + b * y;
        const q = d * x - e * y;

        return {
          text: `If ${a}x + ${b}y = ${p} and ${d}x − ${e}y = ${q}, what is the value of (x + y)?`,
          correct: String(x + y),
          mistakes: [String(x), String(y), String(x - y), String(x * y)],
          explanation: `Solving the pair gives x = ${x} and y = ${y}, so x + y = ${x + y}.`,
          hint: [
            `The two equations are ${a}x + ${b}y = ${p} and ${d}x − ${e}y = ${q}. Eliminate x first.`,
            `Multiply the first by ${d} and the second by ${a} so both start with ${a * d}x: ${a * d}x + ${b * d}y = ${p * d}, and ${a * d}x − ${e * a}y = ${q * a}.`,
            `Subtract the second from the first: ${b * d + e * a}y = ${p * d - q * a}, so y = ${y}.`,
            `Put y = ${y} back into ${a}x + ${b}y = ${p}: ${a}x = ${p} − ${b * y} = ${p - b * y}, so x = ${x}.`,
            `The question asks for x + y, so the answer is ${x} + ${y} = ${x + y}, not x or y on its own.`,
          ],
        };
      },
    },
    {
      key: 'lin-coin-count',
      difficulty: 'medium',
      build: (c) => {
        const d1 = c.pick([1, 2, 5]);
        const d2 = c.pick([10, 20, 50]);
        const n1 = c.int(8, 40);
        const n2 = c.int(8, 40);
        const total = n1 + n2;
        const value = n1 * d1 + n2 * d2;

        return {
          text:
            `A bag contains ${total} coins of ₹${d1} and ₹${d2} denominations amounting to ${rupees(value)}. ` +
            `How many ₹${d1} coins are there?`,
          correct: String(n1),
          mistakes: [String(n2), String(Math.round(value / d1)), String(total - Math.round(value / d2)), String(Math.round(total / 2))],
          explanation:
            `If all ${total} coins were ₹${d1} the bag would hold ${rupees(total * d1)}. The shortfall ` +
            `${rupees(value - total * d1)} divided by the gap ₹${d2 - d1} gives ${n2} coins of ₹${d2}, ` +
            `leaving ${n1} coins of ₹${d1}.`,
          hint: [
            `Pretend every coin is the smaller one: ${total} × ₹${d1} = ₹${total * d1}.`,
            `The bag is actually worth ₹${value}, so you are short by ${value} − ${total * d1} = ₹${value - total * d1}.`,
            `Swapping one ₹${d1} coin for a ₹${d2} coin adds ₹${d2} − ₹${d1} = ₹${d2 - d1} to the total.`,
            `Number of ₹${d2} coins = ${value - total * d1} ÷ ${d2 - d1} = ${n2}.`,
            `So ₹${d1} coins = ${total} − ${n2} = ${n1}.`,
          ],
        };
      },
    },
    {
      key: 'lin-sum-difference',
      difficulty: 'easy',
      build: (c) => {
        const big = c.int(20, 90);
        const small = c.int(5, big - 5);
        const sum = big + small;
        const diff = big - small;

        return {
          text:
            `The sum of two numbers is ${sum} and their difference is ${diff}. ` +
            `What is the product of the two numbers?`,
          correct: String(big * small),
          mistakes: [String(sum * diff), String(big + small), String(big * big), String(Math.round((sum * sum) / 4))],
          explanation:
            `The numbers are (${sum} + ${diff})/2 = ${big} and (${sum} − ${diff})/2 = ${small}. ` +
            `Their product is ${big * small}.`,
          hint: [
            `Recover the two numbers first. The larger is (sum + difference) ÷ 2.`,
            `Larger = (${sum} + ${diff}) ÷ 2 = ${sum + diff} ÷ 2 = ${big}.`,
            `Smaller = (${sum} − ${diff}) ÷ 2 = ${sum - diff} ÷ 2 = ${small}.`,
            `The question wants the product, so multiply: ${big} × ${small} = ${big * small}.`,
          ],
        };
      },
    },
  ],

  quadratic_equations: [
    {
      key: 'quad-find-roots',
      difficulty: 'medium',
      build: (c) => {
        const r1 = c.int(2, 12);
        const r2 = c.int(2, 12);
        const sum = r1 + r2;
        const prod = r1 * r2;

        return {
          text: `Solve for x: x² − ${sum}x + ${prod} = 0`,
          correct: r1 === r2 ? `x = ${r1} (repeated root)` : `x = ${Math.min(r1, r2)}, ${Math.max(r1, r2)}`,
          mistakes: [
            `x = ${-Math.min(r1, r2)}, ${-Math.max(r1, r2)}`,
            `x = ${sum}, ${prod}`,
            `x = ${Math.min(r1, r2)}, ${-Math.max(r1, r2)}`,
            `x = ${sum}`,
          ],
          explanation:
            `Find two numbers that add to ${sum} and multiply to ${prod}: ${r1} and ${r2}. ` +
            `So (x − ${r1})(x − ${r2}) = 0.`,
          hint: [
            `To factorise x² − ${sum}x + ${prod}, hunt for two numbers that multiply to ${prod} and add to ${sum}.`,
            `Both signs work out positive here, because the constant ${prod} is positive and the x term is negative.`,
            `The pair is ${r1} and ${r2}: ${r1} × ${r2} = ${prod} and ${r1} + ${r2} = ${sum}. ✓`,
            `So the equation factorises as (x − ${r1})(x − ${r2}) = 0.`,
            `Setting each bracket to zero gives x = ${Math.min(r1, r2)} and x = ${Math.max(r1, r2)}.`,
          ],
        };
      },
    },
    {
      key: 'quad-sum-of-squares',
      difficulty: 'hard',
      build: (c) => {
        const sum = c.int(5, 20);
        const prod = c.int(3, 30);
        const sq = sum * sum - 2 * prod;

        return {
          text:
            `If α and β are the roots of the equation x² − ${sum}x + ${prod} = 0, ` +
            `what is the value of α² + β²?`,
          correct: String(sq),
          mistakes: [String(sum * sum), String(sum * sum + 2 * prod), String(sum * sum - prod), String(prod * prod)],
          explanation: `α² + β² = (α + β)² − 2αβ = ${sum}² − 2 × ${prod} = ${sq}.`,
          hint: [
            `You never need the roots themselves. For x² − px + q = 0, the roots add to p and multiply to q.`,
            `Here α + β = ${sum} and αβ = ${prod}.`,
            `Use the identity α² + β² = (α + β)² − 2αβ.`,
            `(α + β)² = ${sum}² = ${sum * sum}, and 2αβ = 2 × ${prod} = ${2 * prod}.`,
            `α² + β² = ${sum * sum} − ${2 * prod} = ${sq}.`,
          ],
        };
      },
    },
    {
      key: 'quad-build-equation',
      difficulty: 'medium',
      build: (c) => {
        const r1 = c.int(2, 10);
        let r2 = -c.int(2, 10);
        // Roots that cancel would print an "x² − 0x" term and collapse two of
        // the sign-variant distractors onto each other.
        if (r1 + r2 === 0) r2 -= 1;
        const sum = r1 + r2;
        const prod = r1 * r2;
        const fmt = (s: number, p: number) =>
          `x² ${s >= 0 ? '−' : '+'} ${Math.abs(s)}x ${p >= 0 ? '+' : '−'} ${Math.abs(p)} = 0`;

        return {
          text: `Which quadratic equation has ${r1} and ${r2} as its roots?`,
          correct: fmt(sum, prod),
          mistakes: [fmt(-sum, prod), fmt(sum, -prod), fmt(prod, sum), fmt(-sum, -prod)],
          explanation:
            `Sum of roots = ${sum} and product = ${prod}. The equation is ` +
            `x² − (sum)x + (product) = 0, i.e. ${fmt(sum, prod)}.`,
          hint: [
            `Any quadratic can be written as x² − (sum of roots)x + (product of roots) = 0.`,
            `Sum of roots = ${r1} + (${r2}) = ${sum}.`,
            `Product of roots = ${r1} × (${r2}) = ${prod}.`,
            `Substitute into the template: x² − (${sum})x + (${prod}) = 0.`,
            `Tidying the signs gives ${fmt(sum, prod)}. Watch the minus in front of the sum — a negative sum makes that term positive.`,
          ],
        };
      },
    },
  ],

  simplification: [
    {
      key: 'simp-percent-combo',
      difficulty: 'easy',
      build: (c) => {
        const p1 = c.pick([12, 15, 18, 24, 35, 45]);
        const b1 = c.int(4, 40) * 25;
        const p2 = c.pick([8, 16, 22, 28, 36]);
        const b2 = c.int(4, 40) * 25;
        const v1 = (p1 * b1) / 100;
        const v2 = (p2 * b2) / 100;
        const v = v1 + v2;

        return {
          text: `What is the value of ${p1}% of ${b1} + ${p2}% of ${b2}?`,
          correct: num(v),
          mistakes: [
            num(v1 - v2),
            num(((p1 + p2) * (b1 + b2)) / 100),
            num((p1 * b2) / 100 + (p2 * b1) / 100),
            num(v / 2),
          ],
          explanation: `${p1}% of ${b1} = ${num(v1)} and ${p2}% of ${b2} = ${num(v2)}; their sum is ${num(v)}.`,
          hint: [
            `Handle each percentage against its own base — they cannot be combined first because the bases differ.`,
            `${p1}% of ${b1} = ${b1} × ${p1} ÷ 100 = ${num(v1)}.`,
            `${p2}% of ${b2} = ${b2} × ${p2} ÷ 100 = ${num(v2)}.`,
            `Add the two results: ${num(v1)} + ${num(v2)} = ${num(v)}.`,
          ],
        };
      },
    },
    {
      key: 'simp-bodmas',
      difficulty: 'easy',
      build: (c) => {
        const a = c.int(6, 25);
        const b = c.int(3, 12);
        const d = c.int(2, 9);
        const e = c.int(2, 12);
        const v = a * b - d * d + e;

        return {
          text: `Simplify: ${a} × ${b} − ${d}² + ${e}`,
          correct: String(v),
          mistakes: [String(a * b - d * 2 + e), String((a * b - d * d) * e), String(a * (b - d * d) + e), String(a * b + d * d + e)],
          explanation: `${a} × ${b} = ${a * b}; ${d}² = ${d * d}. So ${a * b} − ${d * d} + ${e} = ${v}.`,
          hint: [
            `BODMAS order: powers first, then multiplication and division, then addition and subtraction left to right.`,
            `Power: ${d}² = ${d} × ${d} = ${d * d}. (Not ${d * 2} — squaring is not doubling.)`,
            `Multiplication: ${a} × ${b} = ${a * b}.`,
            `Now work left to right: ${a * b} − ${d * d} = ${a * b - d * d}.`,
            `Finally ${a * b - d * d} + ${e} = ${v}.`,
          ],
        };
      },
    },
    {
      key: 'simp-find-missing',
      difficulty: 'medium',
      build: (c) => {
        const a = c.int(10, 40);
        const b = c.int(3, 15);
        const missing = c.int(4, 30);
        const result = a * b + missing;

        return {
          text: `Find the value of ? in: ${a} × ${b} + ? = ${result}`,
          correct: String(missing),
          mistakes: [String(result - a - b), String(result / (a * b)), String(result - a * b - b), String(a * b)],
          explanation: `${a} × ${b} = ${a * b}, so ? = ${result} − ${a * b} = ${missing}.`,
          hint: [
            `Deal with the multiplication before the addition: ${a} × ${b} = ${a * b}.`,
            `The equation is now ${a * b} + ? = ${result}.`,
            `Isolate the unknown by subtracting: ? = ${result} − ${a * b}.`,
            `? = ${missing}.`,
          ],
        };
      },
    },
  ],

  number_series: [
    {
      key: 'series-second-difference',
      difficulty: 'medium',
      build: (c) => {
        const start = c.int(3, 20);
        const d0 = c.int(2, 8);
        const step = c.int(2, 6);
        const gaps = [d0, d0 + step, d0 + 2 * step, d0 + 3 * step];
        const terms = [start];
        for (const g of gaps) terms.push(terms[terms.length - 1] + g);
        const last = terms[terms.length - 1];
        const nextGap = d0 + 4 * step;
        const next = last + nextGap;

        return {
          text: `What comes next in the series? ${terms.join(', ')}, ?`,
          correct: String(next),
          mistakes: [
            String(last + gaps[3]),
            String(last + d0),
            String(next + step),
            String(last * 2),
          ],
          explanation:
            `The gaps are ${gaps.join(', ')} — each one ${step} more than the last. ` +
            `The next gap is ${nextGap}, giving ${next}.`,
          hint: [
            `Write down the gap between each pair of consecutive terms: ${gaps.join(', ')}.`,
            `Those gaps are not constant, so look at how the gaps themselves change: each is ${step} more than the one before.`,
            `Continuing that, the next gap must be ${gaps[3]} + ${step} = ${nextGap}.`,
            `Add it to the last term shown: ${last} + ${nextGap} = ${next}.`,
          ],
        };
      },
    },
    {
      key: 'series-multiply-add',
      difficulty: 'hard',
      build: (c) => {
        const start = c.int(4, 12);
        const mul = c.pick([2, 3]);
        // Keeping the adjustment smaller than the starting value stops the
        // series from running away into negatives.
        const add = c.int(1, Math.min(5, start - 1)) * (c.rand() < 0.5 ? 1 : -1);
        const sign = add >= 0 ? '+' : '−';
        const mag = Math.abs(add);
        const terms = [start];
        for (let i = 0; i < 5; i++) terms.push(terms[terms.length - 1] * mul + add);
        const next = terms.pop()!;
        const last = terms[terms.length - 1];

        return {
          text: `Find the missing term: ${terms.join(', ')}, ?`,
          correct: String(next),
          mistakes: [String(last * mul), String(last * mul - add), String(last * (mul + 1) + add), String(next + add)],
          explanation:
            `Each term is the previous one × ${mul} ${sign} ${mag}. ` +
            `So ${last} × ${mul} ${sign} ${mag} = ${next}.`,
          hint: [
            `The terms grow far too quickly for a simple "add a constant" rule, so test a multiply-then-adjust rule instead.`,
            `Divide a term by the one before it: ${terms[1]} ÷ ${terms[0]} is roughly ${mul}, so try ×${mul}.`,
            `${terms[0]} × ${mul} = ${terms[0] * mul}, but the next term is ${terms[1]}, so the rule is ×${mul} ${sign} ${mag}.`,
            `Check it holds further along: ${terms[2]} × ${mul} ${sign} ${mag} = ${terms[3]}. ✓`,
            `Apply it once more: ${last} × ${mul} ${sign} ${mag} = ${next}.`,
          ],
        };
      },
    },
    {
      key: 'series-odd-one',
      difficulty: 'hard',
      build: (c) => {
        const base = c.int(2, 8);
        const terms = [];
        for (let i = 0; i < 6; i++) terms.push((base + i) * (base + i));
        const badIdx = c.int(1, 4);
        const correctTerm = terms[badIdx];
        const shown = [...terms];
        shown[badIdx] = correctTerm + c.int(2, 6);

        return {
          text: `Which term in the following series is wrong? ${shown.join(', ')}`,
          correct: String(shown[badIdx]),
          mistakes: [String(shown[0]), String(shown[5]), String(shown[badIdx === 1 ? 2 : 1]), String(shown[badIdx === 4 ? 3 : 4])],
          explanation:
            `The series is a run of perfect squares: ${terms.join(', ')}. ` +
            `The term ${shown[badIdx]} breaks it — it should be ${correctTerm}.`,
          hint: [
            `Test the usual families first. The first term is ${shown[0]}, which is ${base}², so try consecutive squares.`,
            `Build the clean sequence yourself: ${base}² = ${terms[0]}, ${base + 1}² = ${terms[1]}, ${base + 2}² = ${terms[2]}, and so on.`,
            `The full run should be ${terms.join(', ')}.`,
            `Compare against what is printed. Every term matches except position ${badIdx + 1}, which reads ${shown[badIdx]} instead of ${base + badIdx}² = ${correctTerm}.`,
            `So the wrong term is ${shown[badIdx]}.`,
          ],
        };
      },
    },
  ],

  probability: [
    {
      key: 'prob-two-same-colour',
      difficulty: 'medium',
      build: (c) => {
        const r = c.int(3, 9);
        const b = c.int(3, 9);
        const total = r + b;
        const fav = choose(r, 2);
        const all = choose(total, 2);

        return {
          text:
            `A bag contains ${r} red balls and ${b} blue balls. Two balls are drawn at random without ` +
            `replacement. What is the probability that both are red?`,
          correct: fractionOf(fav, all),
          mistakes: [
            fractionOf(r * r, total * total),
            fractionOf(r, total),
            fractionOf(choose(b, 2), all),
            fractionOf(fav + choose(b, 2), all),
          ],
          explanation:
            `Favourable = C(${r},2) = ${fav}; total = C(${total},2) = ${all}. ` +
            `Probability = ${fractionOf(fav, all)}.`,
          hint: [
            `Total balls = ${r} + ${b} = ${total}.`,
            `Number of ways to pick any 2 balls = C(${total},2) = ${total} × ${total - 1} ÷ 2 = ${all}.`,
            `Number of ways both are red = C(${r},2) = ${r} × ${r - 1} ÷ 2 = ${fav}.`,
            `Probability = ${fav} ÷ ${all} = ${fractionOf(fav, all)}.`,
            `"Without replacement" is why the second factor is ${r - 1} and ${total - 1} rather than ${r} and ${total} again.`,
          ],
        };
      },
    },
    {
      key: 'prob-at-least-one',
      difficulty: 'hard',
      build: (c) => {
        const r = c.int(3, 8);
        const b = c.int(3, 8);
        const total = r + b;
        const none = choose(b, 2);
        const all = choose(total, 2);
        const fav = all - none;

        return {
          text:
            `A box has ${r} defective and ${b} good bulbs. If two bulbs are picked at random, what is the ` +
            `probability that at least one is defective?`,
          correct: fractionOf(fav, all),
          mistakes: [
            fractionOf(none, all),
            fractionOf(choose(r, 2), all),
            fractionOf(r, total),
            fractionOf(r * 2, total),
          ],
          explanation:
            `P(none defective) = C(${b},2)/C(${total},2) = ${fractionOf(none, all)}. ` +
            `So P(at least one) = 1 − that = ${fractionOf(fav, all)}.`,
          hint: [
            `"At least one" covers several cases, so go through its opposite instead: no defective bulb at all.`,
            `Total ways to pick 2 bulbs from ${total} = C(${total},2) = ${all}.`,
            `Ways to pick 2 good bulbs = C(${b},2) = ${b} × ${b - 1} ÷ 2 = ${none}.`,
            `P(none defective) = ${none} ÷ ${all}.`,
            `P(at least one defective) = 1 − ${none}/${all} = ${fav}/${all} = ${fractionOf(fav, all)}.`,
          ],
        };
      },
    },
    {
      key: 'prob-dice-sum',
      difficulty: 'medium',
      build: (c) => {
        const target = c.int(4, 10);
        const pairs: string[] = [];
        for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j === target) pairs.push(`(${i},${j})`);
        const fav = pairs.length;

        return {
          text: `Two fair dice are thrown together. What is the probability that the sum of the numbers is ${target}?`,
          correct: fractionOf(fav, 36),
          mistakes: [fractionOf(fav, 12), fractionOf(fav - 1, 36), fractionOf(1, 6), fractionOf(fav + 1, 36)],
          explanation:
            `There are ${fav} ordered pairs adding to ${target} out of 36 equally likely outcomes, ` +
            `giving ${fractionOf(fav, 36)}.`,
          hint: [
            `Two dice give 6 × 6 = 36 equally likely outcomes, counting order. That is the denominator.`,
            `List every ordered pair that adds to ${target}: ${pairs.join(', ')}.`,
            `That is ${fav} favourable outcomes — note that pairs like (2,3) and (3,2) count separately.`,
            `Probability = ${fav} ÷ 36 = ${fractionOf(fav, 36)}.`,
          ],
        };
      },
    },
  ],

  permutation_combination: [
    {
      key: 'pc-committee-mixed',
      difficulty: 'hard',
      build: (c) => {
        const m = c.int(5, 9);
        const w = c.int(3, 6);
        const men = c.int(2, 3);
        const women = c.int(1, 2);
        const ways = choose(m, men) * choose(w, women);

        return {
          text:
            `A committee of ${men + women} members is to be formed from ${m} men and ${w} women such that ` +
            `it has exactly ${men} men and ${women} women. In how many ways can this be done?`,
          correct: String(ways),
          mistakes: [
            String(choose(m + w, men + women)),
            String(choose(m, men) + choose(w, women)),
            String(permute(m, men) * permute(w, women)),
            String(choose(m, women) * choose(w, men)),
          ],
          explanation:
            `Choose men in C(${m},${men}) = ${choose(m, men)} ways and women in C(${w},${women}) = ` +
            `${choose(w, women)} ways. Multiply: ${ways}.`,
          hint: [
            `A committee has no ranks or order, so this is combinations, not permutations.`,
            `Choose the men: C(${m},${men}) = ${choose(m, men)} ways.`,
            `Choose the women: C(${w},${women}) = ${choose(w, women)} ways.`,
            `Every men-selection can be paired with every women-selection, so multiply rather than add.`,
            `Total = ${choose(m, men)} × ${choose(w, women)} = ${ways}.`,
          ],
        };
      },
    },
    {
      key: 'pc-word-arrangements',
      difficulty: 'medium',
      build: (c) => {
        // Only words with repeated letters, since the whole point of the
        // question is the division. The wrong answers are spelled out because
        // they each correspond to a specific slip: skipping the division,
        // dividing by only one repeated letter, or dividing by the count
        // instead of its factorial.
        const words = [
          { w: 'LETTER', n: 6, repeats: 'E twice and T twice', rep: 4, wrong: [720, 360, 120] },
          { w: 'SUCCESS', n: 7, repeats: 'S three times and C twice', rep: 12, wrong: [5040, 840, 2520] },
          { w: 'BALLOON', n: 7, repeats: 'L twice and O twice', rep: 4, wrong: [5040, 2520, 630] },
          { w: 'DEGREE', n: 6, repeats: 'E three times', rep: 6, wrong: [720, 360, 240] },
          { w: 'ARRANGE', n: 7, repeats: 'A twice and R twice', rep: 4, wrong: [5040, 2520, 840] },
          { w: 'COMMERCE', n: 8, repeats: 'C, M and E twice each', rep: 8, wrong: [40320, 20160, 10080] },
          { w: 'ACCOUNT', n: 7, repeats: 'C twice', rep: 2, wrong: [5040, 1260, 720] },
          { w: 'BANANA', n: 6, repeats: 'A three times and N twice', rep: 12, wrong: [720, 120, 360] },
          { w: 'ADDRESS', n: 7, repeats: 'D twice and S twice', rep: 4, wrong: [5040, 2520, 630] },
          { w: 'MAXIMUM', n: 7, repeats: 'M three times', rep: 6, wrong: [5040, 2520, 1680] },
        ] as const;
        const item = c.pick(words);
        const ways = factorial(item.n) / item.rep;

        return {
          text: `In how many different ways can the letters of the word "${item.w}" be arranged?`,
          correct: String(ways),
          mistakes: item.wrong.map(String),
          explanation:
            `"${item.w}" has ${item.n} letters with ${item.repeats}. Arrangements = ${item.n}! ÷ ${item.rep} = ` +
            `${factorial(item.n)} ÷ ${item.rep} = ${ways}.`,
          hint: [
            `"${item.w}" has ${item.n} letters, so if every letter were different the answer would be ${item.n}! = ${factorial(item.n)}.`,
            `But the word repeats ${item.repeats}, and swapping two identical letters does not create a new arrangement.`,
            `Divide by the factorial of each repeat count. Together those factorials multiply to ${item.rep}.`,
            `Arrangements = ${factorial(item.n)} ÷ ${item.rep} = ${ways}.`,
          ],
        };
      },
    },
    {
      key: 'pc-no-two-together',
      difficulty: 'hard',
      build: (c) => {
        const boys = c.int(4, 6);
        const girls = c.int(2, 3);
        const ways = factorial(boys) * permute(boys + 1, girls);

        return {
          text:
            `In how many ways can ${boys} boys and ${girls} girls be seated in a row so that no two girls ` +
            `sit together?`,
          correct: String(ways),
          mistakes: [
            String(factorial(boys + girls)),
            String(factorial(boys) * factorial(girls)),
            String(factorial(boys) * permute(boys, girls)),
            String(factorial(boys) * choose(boys + 1, girls)),
          ],
          explanation:
            `Seat the boys first in ${boys}! = ${factorial(boys)} ways. That creates ${boys + 1} gaps; ` +
            `place the girls in P(${boys + 1},${girls}) = ${permute(boys + 1, girls)} ways. Product = ${ways}.`,
          hint: [
            `Deal with the unrestricted group first: seat the ${boys} boys in ${boys}! = ${factorial(boys)} ways.`,
            `Seated boys create gaps where a girl can go — one between each pair plus one at each end, so ${boys} + 1 = ${boys + 1} gaps.`,
            `Putting at most one girl per gap automatically keeps the girls apart.`,
            `The girls are distinct people, so use a permutation: P(${boys + 1},${girls}) = ${permute(boys + 1, girls)} ways.`,
            `Total = ${factorial(boys)} × ${permute(boys + 1, girls)} = ${ways}.`,
          ],
        };
      },
    },
  ],
};

/** DI topics share a builder shape but each presents its data differently. */
function diTemplates(topic: string, render: (rows: [string, number, number][], c: { a: string; b: string }) => string): Template[] {
  const LABELS = ['Branch', 'Zone', 'City', 'Region', 'Centre'];
  const SERIES: [string, string][] = [
    ['Loans approved', 'Loans rejected'],
    ['Savings accounts', 'Current accounts'],
    ['Male candidates', 'Female candidates'],
    ['Online applicants', 'Offline applicants'],
  ];

  return [
    {
      key: `${topic}-share-of-total`,
      difficulty: 'medium',
      build: (c) => {
        const [a, b] = c.pick(SERIES);
        const label = c.pick(LABELS);
        const names = ['P', 'Q', 'R', 'S'];
        const rows = names.map((n) => [`${label} ${n}`, c.int(120, 900), c.int(120, 900)] as [string, number, number]);
        const target = c.int(0, 3);
        const row = rows[target];
        const rowTotal = row[1] + row[2];
        const share = (row[1] / rowTotal) * 100;

        return {
          text:
            `${render(rows, { a, b })}\n\nFor ${row[0]}, "${a}" is what percentage of the total for that ` +
            `${label.toLowerCase()}? (rounded to one decimal)`,
          correct: pct(Math.round(share * 10) / 10),
          mistakes: [
            pct(Math.round((row[2] / rowTotal) * 1000) / 10),
            pct(Math.round((row[1] / row[2]) * 1000) / 10),
            pct(Math.round((row[1] / rows.reduce((s, r) => s + r[1] + r[2], 0)) * 1000) / 10),
            pct(Math.round((100 - share) * 10) / 10 + 5),
          ],
          explanation:
            `${row[0]}: ${a} = ${row[1]}, total = ${row[1]} + ${row[2]} = ${rowTotal}. ` +
            `${row[1]} ÷ ${rowTotal} × 100 = ${pct(Math.round(share * 10) / 10)}.`,
          hint: [
            `Read off the two figures for ${row[0]}: ${a} = ${row[1]} and ${b} = ${row[2]}.`,
            `The base is that one row's own total, not the grand total of the chart: ${row[1]} + ${row[2]} = ${rowTotal}.`,
            `Divide the figure asked about by that base: ${row[1]} ÷ ${rowTotal} = ${num(row[1] / rowTotal)}.`,
            `Multiply by 100: ${pct(Math.round(share * 10) / 10)}.`,
          ],
        };
      },
    },
    {
      key: `${topic}-difference-across`,
      difficulty: 'medium',
      build: (c) => {
        const [a, b] = c.pick(SERIES);
        const label = c.pick(LABELS);
        const names = ['P', 'Q', 'R', 'S'];
        const rows = names.map((n) => [`${label} ${n}`, c.int(150, 950), c.int(150, 950)] as [string, number, number]);
        const i = c.int(0, 1);
        const j = c.int(2, 3);
        const ti = rows[i][1] + rows[i][2];
        const tj = rows[j][1] + rows[j][2];
        const diff = Math.abs(ti - tj);

        return {
          text:
            `${render(rows, { a, b })}\n\nWhat is the difference between the combined total of ${rows[i][0]} ` +
            `and the combined total of ${rows[j][0]}?`,
          correct: String(diff),
          mistakes: [
            String(Math.abs(rows[i][1] - rows[j][1])),
            String(Math.abs(rows[i][2] - rows[j][2])),
            String(ti + tj),
            String(diff + Math.abs(rows[i][1] - rows[j][1])),
          ],
          explanation: `${rows[i][0]} total = ${ti}; ${rows[j][0]} total = ${tj}. Difference = ${diff}.`,
          hint: [
            `"Combined total" means both series added together for that row, not just one of them.`,
            `${rows[i][0]}: ${rows[i][1]} + ${rows[i][2]} = ${ti}.`,
            `${rows[j][0]}: ${rows[j][1]} + ${rows[j][2]} = ${tj}.`,
            `Difference = ${Math.max(ti, tj)} − ${Math.min(ti, tj)} = ${diff}.`,
          ],
        };
      },
    },
    {
      key: `${topic}-average-across`,
      difficulty: 'hard',
      build: (c) => {
        const [a, b] = c.pick(SERIES);
        const label = c.pick(LABELS);
        const names = ['P', 'Q', 'R', 'S'];
        const rows = names.map((n) => [`${label} ${n}`, c.int(200, 800) * 2, c.int(200, 800) * 2] as [string, number, number]);
        const sumA = rows.reduce((s, r) => s + r[1], 0);
        const avg = sumA / rows.length;

        return {
          text: `${render(rows, { a, b })}\n\nWhat is the average number of "${a}" across all four ${label.toLowerCase()}s?`,
          correct: num(avg),
          mistakes: [
            num(rows.reduce((s, r) => s + r[2], 0) / rows.length),
            num(sumA),
            num(rows.reduce((s, r) => s + r[1] + r[2], 0) / rows.length),
            num(sumA / (rows.length * 2)),
          ],
          explanation: `Sum of "${a}" = ${sumA} across ${rows.length} entries, so the average is ${num(avg)}.`,
          hint: [
            `Pick out only the "${a}" figures and ignore "${b}" completely.`,
            `Those values are ${rows.map((r) => r[1]).join(', ')}.`,
            `Add them: ${rows.map((r) => r[1]).join(' + ')} = ${sumA}.`,
            `There are ${rows.length} entries, so the average = ${sumA} ÷ ${rows.length} = ${num(avg)}.`,
          ],
        };
      },
    },
  ];
}

const tableRender = (rows: [string, number, number][], s: { a: string; b: string }) =>
  `Study the table and answer the question.\n\n` +
  `${'Category'.padEnd(12)} | ${s.a} | ${s.b}\n` +
  rows.map((r) => `${r[0].padEnd(12)} | ${r[1]} | ${r[2]}`).join('\n');

const barRender = (rows: [string, number, number][], s: { a: string; b: string }) =>
  `The bar graph shows ${s.a} and ${s.b}.\n\n` +
  rows.map((r) => `${r[0]}: ${s.a} = ${r[1]}, ${s.b} = ${r[2]}`).join('\n');

const pieRender = (rows: [string, number, number][], s: { a: string; b: string }) =>
  `The pie charts below break down ${s.a} and ${s.b} by category.\n\n` +
  rows.map((r) => `${r[0]} — ${s.a}: ${r[1]}, ${s.b}: ${r[2]}`).join('\n');

const lineRender = (rows: [string, number, number][], s: { a: string; b: string }) =>
  `The line graph plots ${s.a} and ${s.b} over four points.\n\n` +
  rows.map((r) => `${r[0]}: ${r[1]} and ${r[2]}`).join('\n');

const caseletRender = (rows: [string, number, number][], s: { a: string; b: string }) =>
  `Read the following information carefully.\n\n` +
  rows.map((r) => `In ${r[0]}, the number of ${s.a.toLowerCase()} was ${r[1]} and ${s.b.toLowerCase()} was ${r[2]}.`).join(' ');

MATHS_TEMPLATES.di_tables = diTemplates('di_tables', tableRender);
MATHS_TEMPLATES.di_bar = diTemplates('di_bar', barRender);
MATHS_TEMPLATES.di_pie = diTemplates('di_pie', pieRender);
MATHS_TEMPLATES.di_line = diTemplates('di_line', lineRender);
MATHS_TEMPLATES.di_caselets = diTemplates('di_caselets', caseletRender);

MATHS_TEMPLATES.number_system = [
  {
    key: 'ns-digit-sum',
    difficulty: 'easy',
    build: (c) => {
      const n = c.int(100, 999);
      const sum = String(n)
        .split('')
        .reduce((a, d) => a + Number(d), 0);
      return {
        text: `What is the sum of the digits of ${n}?`,
        correct: String(sum),
        mistakes: [String(sum + 1), String(sum - 1), String(n % 9 || 9), String(Math.floor(n / 10))],
        explanation: `Add each digit of ${n} to get ${sum}.`,
        hint: [
          `Write ${n} as hundreds, tens and units.`,
          `Add those three digits.`,
          `The sum is ${sum}.`,
        ],
      };
    },
  },
  {
    key: 'ns-divisibility-3',
    difficulty: 'medium',
    build: (c) => {
      const base = c.int(12, 40) * 3;
      const n = base + c.pick([0, 1, 2]);
      const yes = n % 3 === 0;
      const correct = yes ? 'Yes' : 'No';
      return {
        text: `Is ${n} divisible by 3?`,
        correct,
        mistakes: yes ? ['No', 'Only by 9', 'Only by 6', 'Cannot say'] : ['Yes', 'Only by 9', 'Only by 6', 'Cannot say'],
        explanation: `A number is divisible by 3 iff the digit sum is divisible by 3. Digit sum of ${n} works out so the answer is ${correct}.`,
        hint: [
          `Add the digits of ${n}.`,
          `Check whether that sum is a multiple of 3.`,
          `Conclusion: ${correct}.`,
        ],
      };
    },
  },
];

MATHS_TEMPLATES.hcf_lcm = [
  {
    key: 'hcf-two',
    difficulty: 'easy',
    build: (c) => {
      const g = c.pick([2, 3, 4, 5, 6]);
      const a = g * c.int(2, 8);
      const b = g * c.int(2, 8);
      const h = gcd(a, b);
      return {
        text: `Find the HCF of ${a} and ${b}.`,
        correct: String(h),
        mistakes: [String(a), String(b), String(a * b), String(Math.min(a, b))],
        explanation: `HCF(${a}, ${b}) = ${h}.`,
        hint: [`List factors of both numbers.`, `The greatest common factor is ${h}.`],
      };
    },
  },
  {
    key: 'lcm-two',
    difficulty: 'medium',
    build: (c) => {
      const a = c.pick([4, 6, 8, 9, 10, 12]);
      const b = c.pick([6, 8, 9, 10, 12, 15]);
      const h = gcd(a, b);
      const l = (a * b) / h;
      return {
        text: `Find the LCM of ${a} and ${b}.`,
        correct: String(l),
        mistakes: [String(a * b), String(h), String(a + b), String(Math.max(a, b))],
        explanation: `LCM = (${a} × ${b}) ÷ HCF = ${l}.`,
        hint: [`HCF of ${a} and ${b} is ${h}.`, `LCM = product ÷ HCF = ${l}.`],
      };
    },
  },
];

MATHS_TEMPLATES.ages = [
  {
    key: 'ages-ratio-years',
    difficulty: 'medium',
    build: (c) => {
      const son = c.int(8, 16);
      const father = son + c.int(20, 28);
      const years = c.pick([4, 5, 6, 8]);
      const futureSon = son + years;
      const futureFather = father + years;
      return {
        text: `A father is ${father} years old and his son is ${son}. What will be the ratio of their ages after ${years} years?`,
        correct: ratioOf(futureFather, futureSon),
        mistakes: [
          ratioOf(father, son),
          ratioOf(futureSon, futureFather),
          ratioOf(father + years, son),
          ratioOf(father, son + years),
        ],
        explanation: `After ${years} years ages are ${futureFather} and ${futureSon}, ratio ${ratioOf(futureFather, futureSon)}.`,
        hint: [
          `Add ${years} to both ages.`,
          `Father → ${futureFather}, son → ${futureSon}.`,
          `Simplify the ratio.`,
        ],
      };
    },
  },
];

MATHS_TEMPLATES.partnership = [
  {
    key: 'partner-simple',
    difficulty: 'easy',
    build: (c) => {
      const a = c.int(2, 8) * 1000;
      const b = c.int(2, 8) * 1000;
      const profit = c.int(5, 20) * 1000;
      const shareA = Math.round((profit * a) / (a + b));
      return {
        text: `A invests ${rupees(a)} and B invests ${rupees(b)} for the same time. If the profit is ${rupees(profit)}, what is A's share?`,
        correct: rupees(shareA),
        mistakes: [
          rupees(profit - shareA),
          rupees(Math.round(profit / 2)),
          rupees(a),
          rupees(Math.round((profit * b) / (a + b))),
        ],
        explanation: `Profit is shared in the ratio of capitals ${a}:${b}. A's share = ${rupees(shareA)}.`,
        hint: [
          `Ratio of investment = ${a}:${b}.`,
          `A's fraction = ${a}/(${a}+${b}).`,
          `Multiply by total profit.`,
        ],
      };
    },
  },
];

MATHS_TEMPLATES.boats_streams = [
  {
    key: 'boat-downstream',
    difficulty: 'medium',
    build: (c) => {
      const boat = c.int(8, 16);
      const stream = c.int(2, 5);
      const down = boat + stream;
      const dist = down * c.int(2, 5);
      const hours = dist / down;
      return {
        text: `A boat's speed in still water is ${boat} km/h and the stream is ${stream} km/h. How long does it take to cover ${dist} km downstream?`,
        correct: `${hours} hours`,
        mistakes: [
          `${dist / boat} hours`,
          `${dist / (boat - stream)} hours`,
          `${dist / stream} hours`,
          `${hours + 1} hours`,
        ],
        explanation: `Downstream speed = ${boat}+${stream}=${down} km/h. Time = ${dist}/${down} = ${hours} h.`,
        hint: [
          `Downstream speed = boat + stream = ${down} km/h.`,
          `Time = distance ÷ speed.`,
        ],
      };
    },
  },
];

MATHS_TEMPLATES.pipes_cisterns = [
  {
    key: 'pipe-fill',
    difficulty: 'medium',
    build: (c) => {
      const a = c.pick([6, 8, 10, 12]);
      const b = c.pick([8, 10, 12, 15]);
      const rate = 1 / a + 1 / b;
      const hours = 1 / rate;
      const display = Number.isInteger(hours) ? String(hours) : hours.toFixed(2);
      return {
        text: `Pipe A fills a tank in ${a} hours and pipe B in ${b} hours. How long will both take together to fill the tank?`,
        correct: `${display} hours`,
        mistakes: [
          `${a + b} hours`,
          `${Math.min(a, b)} hours`,
          `${((a + b) / 2).toFixed(1)} hours`,
          `${a * b} hours`,
        ],
        explanation: `Combined rate = 1/${a}+1/${b}. Time = ${display} hours.`,
        hint: [
          `A's rate = 1/${a}, B's rate = 1/${b}.`,
          `Add rates, then take reciprocal.`,
        ],
      };
    },
  },
];

MATHS_TEMPLATES.mensuration = [
  {
    key: 'rect-area',
    difficulty: 'easy',
    build: (c) => {
      const l = c.int(8, 20);
      const w = c.int(4, 12);
      const area = l * w;
      return {
        text: `Find the area of a rectangle with length ${l} cm and breadth ${w} cm.`,
        correct: `${area} cm²`,
        mistakes: [
          `${2 * (l + w)} cm²`,
          `${l + w} cm²`,
          `${l * w * 2} cm²`,
          `${(l * w) / 2} cm²`,
        ],
        explanation: `Area = length × breadth = ${l}×${w}=${area} cm².`,
        hint: [`Area of rectangle = l × b.`, `Here ${l} × ${w} = ${area}.`],
      };
    },
  },
];

MATHS_TEMPLATES.surds_indices = [
  {
    key: 'index-power',
    difficulty: 'easy',
    build: (c) => {
      const base = c.pick([2, 3, 4, 5]);
      const exp = c.pick([2, 3, 4]);
      const val = base ** exp;
      return {
        text: `What is the value of ${base}^${exp}?`,
        correct: String(val),
        mistakes: [
          String(base * exp),
          String(base + exp),
          String(base ** (exp - 1)),
          String(val * base),
        ],
        explanation: `${base}^${exp} = ${val}.`,
        hint: [`Multiply ${base} by itself ${exp} times.`, `Result = ${val}.`],
      };
    },
  },
];

MATHS_TEMPLATES.geometry_basics = [
  {
    key: 'triangle-angle',
    difficulty: 'easy',
    build: (c) => {
      const a = c.int(40, 70);
      const b = c.int(40, 70);
      const third = 180 - a - b;
      return {
        text: `In a triangle, two angles are ${a}° and ${b}°. Find the third angle.`,
        correct: `${third}°`,
        mistakes: [`${a + b}°`, `${180 - a}°`, `${90}°`, `${a}°`],
        explanation: `Sum of angles in a triangle is 180°. Third = 180 − ${a} − ${b} = ${third}°.`,
        hint: [`Angles of a triangle sum to 180°.`, `Third = 180 − ${a} − ${b}.`],
      };
    },
  },
];
