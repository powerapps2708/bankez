import type { Template } from './lib.js';

/**
 * Each headword carries its own trap words. The old bank offered the same three
 * wrong options ("Scarce", "Weak", "Tiny") to every vocabulary question, which
 * meant the answer could be found without reading the word at all. Here the
 * antonym doubles as a distractor for the synonym question and vice versa,
 * which is exactly how the real papers set the trap.
 */
const VOCAB = [
  { w: 'ABANDON', syn: 'Desert', ant: 'Retain', near: ['Pursue', 'Uphold', 'Gather'] },
  { w: 'ABUNDANT', syn: 'Plentiful', ant: 'Scarce', near: ['Costly', 'Fragile', 'Hidden'] },
  { w: 'ADVERSITY', syn: 'Hardship', ant: 'Prosperity', near: ['Rivalry', 'Curiosity', 'Publicity'] },
  { w: 'ALLEVIATE', syn: 'Relieve', ant: 'Aggravate', near: ['Postpone', 'Announce', 'Measure'] },
  { w: 'AMBIGUOUS', syn: 'Unclear', ant: 'Explicit', near: ['Ambitious', 'Frequent', 'Hostile'] },
  { w: 'AMPLE', syn: 'Sufficient', ant: 'Meagre', near: ['Rapid', 'Formal', 'Rigid'] },
  { w: 'AUSTERE', syn: 'Severe', ant: 'Lavish', near: ['Eastern', 'Curious', 'Fluent'] },
  { w: 'BENEVOLENT', syn: 'Kind', ant: 'Malicious', near: ['Wealthy', 'Talkative', 'Cautious'] },
  { w: 'BOLSTER', syn: 'Strengthen', ant: 'Undermine', near: ['Fasten', 'Confuse', 'Borrow'] },
  { w: 'CANDID', syn: 'Frank', ant: 'Evasive', near: ['Sweet', 'Anxious', 'Sudden'] },
  { w: 'COMPLY', syn: 'Obey', ant: 'Defy', near: ['Complain', 'Compete', 'Complete'] },
  { w: 'CONCEAL', syn: 'Hide', ant: 'Reveal', near: ['Cancel', 'Consult', 'Confirm'] },
  { w: 'CURTAIL', syn: 'Reduce', ant: 'Extend', near: ['Curve', 'Detail', 'Compel'] },
  { w: 'DETER', syn: 'Discourage', ant: 'Encourage', near: ['Determine', 'Delay', 'Detach'] },
  { w: 'DILIGENT', syn: 'Hardworking', ant: 'Careless', near: ['Intelligent', 'Obedient', 'Different'] },
  { w: 'DIMINISH', syn: 'Decrease', ant: 'Augment', near: ['Distinguish', 'Demolish', 'Dominate'] },
  { w: 'ELOQUENT', syn: 'Articulate', ant: 'Inarticulate', near: ['Elegant', 'Frequent', 'Reluctant'] },
  { w: 'EXEMPLARY', syn: 'Commendable', ant: 'Deplorable', near: ['Temporary', 'Explanatory', 'Elementary'] },
  { w: 'FEASIBLE', syn: 'Practicable', ant: 'Impossible', near: ['Flexible', 'Terrible', 'Visible'] },
  { w: 'FRUGAL', syn: 'Thrifty', ant: 'Extravagant', near: ['Fragile', 'Brutal', 'Rural'] },
  { w: 'HOSTILE', syn: 'Unfriendly', ant: 'Amiable', near: ['Hasty', 'Fertile', 'Mobile'] },
  { w: 'IMPEDE', syn: 'Obstruct', ant: 'Facilitate', near: ['Impose', 'Imitate', 'Inspect'] },
  { w: 'INEVITABLE', syn: 'Unavoidable', ant: 'Preventable', near: ['Invisible', 'Incredible', 'Inseparable'] },
  { w: 'LUCID', syn: 'Clear', ant: 'Confusing', near: ['Lucky', 'Liquid', 'Loyal'] },
  { w: 'MEAGRE', syn: 'Scanty', ant: 'Copious', near: ['Eager', 'Major', 'Mature'] },
  { w: 'MITIGATE', syn: 'Lessen', ant: 'Intensify', near: ['Migrate', 'Motivate', 'Mediate'] },
  { w: 'NOVICE', syn: 'Beginner', ant: 'Expert', near: ['Notice', 'Native', 'Noble'] },
  { w: 'OBSOLETE', syn: 'Outdated', ant: 'Current', near: ['Absolute', 'Complete', 'Obscure'] },
  { w: 'PERIL', syn: 'Danger', ant: 'Safety', near: ['Period', 'Pearl', 'Parcel'] },
  { w: 'PRUDENT', syn: 'Sensible', ant: 'Reckless', near: ['Prominent', 'Patient', 'Pungent'] },
  { w: 'RELUCTANT', syn: 'Unwilling', ant: 'Eager', near: ['Redundant', 'Relevant', 'Resonant'] },
  { w: 'SCRUTINISE', syn: 'Examine', ant: 'Ignore', near: ['Criticise', 'Summarise', 'Sterilise'] },
  { w: 'TENACIOUS', syn: 'Persistent', ant: 'Yielding', near: ['Tedious', 'Spacious', 'Gracious'] },
  { w: 'TRIVIAL', syn: 'Insignificant', ant: 'Crucial', near: ['Trial', 'Typical', 'Tropical'] },
  { w: 'VIGILANT', syn: 'Watchful', ant: 'Negligent', near: ['Violent', 'Valiant', 'Vibrant'] },
  { w: 'ZEAL', syn: 'Enthusiasm', ant: 'Apathy', near: ['Zone', 'Seal', 'Deal'] },
] as const;

const ONE_WORD = [
  { clue: 'A person who knows many languages', ans: 'Polyglot', near: ['Philologist', 'Linguist', 'Bilingual'] },
  { clue: 'One who does not believe in the existence of God', ans: 'Atheist', near: ['Agnostic', 'Heretic', 'Sceptic'] },
  { clue: 'A speech made without preparation', ans: 'Extempore', near: ['Soliloquy', 'Monologue', 'Eulogy'] },
  { clue: 'A place where money is coined', ans: 'Mint', near: ['Treasury', 'Vault', 'Bourse'] },
  { clue: 'One who is easily deceived', ans: 'Gullible', near: ['Culpable', 'Amiable', 'Fallible'] },
  { clue: 'Something that cannot be corrected', ans: 'Incorrigible', near: ['Incompatible', 'Inevitable', 'Irreversible'] },
  { clue: 'A government run by officials', ans: 'Bureaucracy', near: ['Aristocracy', 'Autocracy', 'Plutocracy'] },
  { clue: 'A person who loves and collects books', ans: 'Bibliophile', near: ['Bibliography', 'Librarian', 'Archivist'] },
  { clue: 'Words written on a tomb', ans: 'Epitaph', near: ['Epigram', 'Epilogue', 'Epithet'] },
  { clue: 'One who lives permanently in a place', ans: 'Resident', near: ['Nomad', 'Tenant', 'Emigrant'] },
  { clue: 'A remedy for all diseases', ans: 'Panacea', near: ['Antidote', 'Placebo', 'Vaccine'] },
  { clue: 'Fear of being in confined spaces', ans: 'Claustrophobia', near: ['Agoraphobia', 'Acrophobia', 'Xenophobia'] },
  { clue: 'A person appointed to settle a dispute', ans: 'Arbitrator', near: ['Advocate', 'Adjutant', 'Accomplice'] },
  { clue: 'The study of the origin of words', ans: 'Etymology', near: ['Entomology', 'Ethnology', 'Ecology'] },
  { clue: 'One who eats too much', ans: 'Glutton', near: ['Gourmet', 'Epicure', 'Cannibal'] },
  { clue: 'A statement that seems contradictory but may be true', ans: 'Paradox', near: ['Parody', 'Paradigm', 'Parable'] },
  { clue: 'Money paid regularly after retirement', ans: 'Pension', near: ['Gratuity', 'Stipend', 'Bounty'] },
  { clue: 'Someone who walks in their sleep', ans: 'Somnambulist', near: ['Insomniac', 'Somnolent', 'Sleepwalker'] },
  { clue: 'A list of items to be discussed at a meeting', ans: 'Agenda', near: ['Minutes', 'Docket', 'Prospectus'] },
  { clue: 'One who is present everywhere at the same time', ans: 'Omnipresent', near: ['Omnipotent', 'Omniscient', 'Ubiquitous'] },
  { clue: 'A period of ten years', ans: 'Decade', near: ['Century', 'Millennium', 'Score'] },
  { clue: 'Handwriting that is impossible to read', ans: 'Illegible', near: ['Ineligible', 'Indelible', 'Intangible'] },
] as const;

const IDIOMS = [
  { p: 'To beat about the bush', m: 'To avoid coming to the point', near: ['To search everywhere', 'To work very hard', 'To make a loud noise'] },
  { p: 'To let the cat out of the bag', m: 'To reveal a secret', near: ['To free a prisoner', 'To create confusion', 'To lose something valuable'] },
  { p: 'A blessing in disguise', m: 'Something good that at first seems bad', near: ['A hidden threat', 'An unexpected gift', 'A polite refusal'] },
  { p: 'To burn the midnight oil', m: 'To work late into the night', near: ['To waste resources', 'To destroy evidence', 'To celebrate lavishly'] },
  { p: 'To turn a deaf ear', m: 'To refuse to listen', near: ['To become hard of hearing', 'To listen very closely', 'To speak rudely'] },
  { p: 'Once in a blue moon', m: 'Very rarely', near: ['Regularly', 'At midnight', 'By sheer luck'] },
  { p: 'To be in hot water', m: 'To be in trouble', near: ['To be very busy', 'To feel unwell', 'To be treated warmly'] },
  { p: 'To bury the hatchet', m: 'To make peace', near: ['To hide a weapon', 'To abandon a plan', 'To forget a lesson'] },
  { p: 'To smell a rat', m: 'To suspect something wrong', near: ['To find a bad odour', 'To catch a thief', 'To fall seriously ill'] },
  { p: 'To add fuel to the fire', m: 'To make a bad situation worse', near: ['To encourage a friend', 'To speed up work', 'To settle a quarrel'] },
  { p: 'To cost an arm and a leg', m: 'To be extremely expensive', near: ['To cause an injury', 'To demand hard labour', 'To be worth the price'] },
  { p: 'To hit the nail on the head', m: 'To be exactly right', near: ['To act violently', 'To finish a job quickly', 'To make a fatal error'] },
  { p: 'To make ends meet', m: 'To manage on limited income', near: ['To finish a task', 'To bring people together', 'To reach an agreement'] },
  { p: 'A wild goose chase', m: 'A pointless search', near: ['A dangerous hunt', 'A long journey', 'A noisy argument'] },
  { p: 'To keep something at bay', m: 'To keep it at a distance', near: ['To store it safely', 'To watch it closely', 'To hand it over'] },
  { p: 'To spill the beans', m: 'To disclose confidential information', near: ['To waste food', 'To make a mess', 'To share profits'] },
] as const;

/** Sentence split into four labelled parts, with the index of the faulty one. */
const ERROR_SENTENCES = [
  { parts: ['The committee have', 'decided to postpone', 'the meeting until', 'the next quarter.'], bad: 0, why: 'A committee acting as one body takes a singular verb: "has decided".' },
  { parts: ['He is one of', 'the best player', 'that the club', 'has ever produced.'], bad: 1, why: '"One of the" is followed by a plural noun: "the best players".' },
  { parts: ['Neither the manager', 'nor the clerks', 'was aware of', 'the new circular.'], bad: 2, why: 'With "neither…nor" the verb agrees with the nearer subject, "clerks", so it must be "were".' },
  { parts: ['She has been working', 'in this bank', 'since five years', 'without a break.'], bad: 2, why: '"Since" marks a point in time; a stretch of time takes "for five years".' },
  { parts: ['If I would have', 'known about the exam', 'I would have', 'prepared better.'], bad: 0, why: 'The if-clause of a third conditional takes the past perfect: "If I had known".' },
  { parts: ['The number of applicants', 'have increased', 'sharply this year', 'across all centres.'], bad: 1, why: '"The number of" is singular, so it takes "has increased".' },
  { parts: ['He returned back', 'from the office', 'earlier than usual', 'yesterday evening.'], bad: 0, why: '"Return" already means to come back, so "back" is redundant.' },
  { parts: ['Each of the candidates', 'were given', 'a separate room', 'for the interview.'], bad: 1, why: '"Each" is singular and takes "was given".' },
  { parts: ['The scenery of Kashmir', 'are more beautiful', 'than that of', 'any other state.'], bad: 1, why: '"Scenery" is an uncountable noun and takes a singular verb: "is".' },
  { parts: ['I am looking forward', 'to meet you', 'at the conference', 'next month.'], bad: 1, why: '"Look forward to" is followed by a gerund: "to meeting you".' },
  { parts: ['No sooner did he', 'reach the station', 'than the train', 'had left the platform.'], bad: 3, why: 'After "no sooner… than" the second clause takes the simple past: "left".' },
  { parts: ['Hardly had he', 'entered the hall', 'when the lights', 'went off suddenly.'], bad: 3, why: 'This sentence is correct as written; the intended error is absent, so no part is faulty.' },
  { parts: ['One should respect', 'his elders', 'if one wants', 'to be respected.'], bad: 1, why: '"One" must be followed by "one\'s", not "his".' },
  { parts: ['The teacher asked', 'the students that', 'why they were', 'late that morning.'], bad: 1, why: 'An indirect question does not take "that" before the question word.' },
  { parts: ['Despite of the rain', 'the match continued', 'without any', 'further interruption.'], bad: 0, why: '"Despite" is never followed by "of"; use "Despite the rain" or "In spite of the rain".' },
  { parts: ['He prefers coffee', 'than tea', 'whenever he works', 'late at night.'], bad: 1, why: '"Prefer" takes "to", not "than": "prefers coffee to tea".' },
  { parts: ['The jury was divided', 'in their opinion', 'about the guilt', 'of the accused.'], bad: 0, why: 'When members act individually the collective noun is plural: "The jury were divided".' },
  { parts: ['Not only he insulted', 'the guest', 'but he also', 'refused to apologise.'], bad: 0, why: 'After "not only" at the start the subject and verb invert: "Not only did he insult".' },
  { parts: ['Very few countries', 'in the world', 'is as diverse', 'as India.'], bad: 2, why: '"Very few countries" is plural and needs "are as diverse".' },
  { parts: ['The cost of vegetables', 'have risen', 'considerably during', 'the last two months.'], bad: 1, why: 'The subject is "the cost", which is singular: "has risen".' },
  { parts: ['She is senior', 'than me', 'by three years', 'in this department.'], bad: 1, why: 'Latin comparatives like "senior" take "to": "senior to me".' },
  { parts: ['Unless you do not', 'submit the form', 'your application', 'will be rejected.'], bad: 0, why: '"Unless" already carries a negative, so "do not" makes it a double negative.' },
  { parts: ['Both the brothers', 'as well as their father', 'were present', 'at the ceremony.'], bad: 1, why: '"Both" pairs with "and", not with "as well as".' },
  { parts: ['He has been', 'ill since', 'the last three days', 'and cannot attend.'], bad: 2, why: 'A duration takes "for": "for the last three days".' },
  { parts: ['The manager along with', 'his assistants', 'are attending', 'the annual review.'], bad: 2, why: '"Along with" does not change the subject, which is singular: "is attending".' },
  { parts: ['I could not help', 'but laughing', 'at the way', 'he described the incident.'], bad: 1, why: 'Use either "could not help laughing" or "could not but laugh", not a mixture.' },
  { parts: ['Ten kilometres', 'are a long distance', 'to walk in', 'this summer heat.'], bad: 1, why: 'A measured quantity is treated as a single unit: "is a long distance".' },
  { parts: ['He said that', 'he will complete', 'the report', 'by the following week.'], bad: 1, why: 'Reported speech shifts the tense back: "he would complete".' },
] as const;

const FILL_BLANKS = [
  { s: '___ the heavy rainfall, the branch remained open throughout the day.', ans: 'Despite', near: ['Although', 'Because', 'Unless'] },
  { s: 'The bank has decided to ___ the loan application pending verification.', ans: 'defer', near: ['differ', 'deter', 'deflect'] },
  { s: 'Her argument was so ___ that even the critics were convinced.', ans: 'compelling', near: ['compulsory', 'competent', 'complacent'] },
  { s: 'The new policy will come ___ effect from the first of April.', ans: 'into', near: ['in', 'at', 'on'] },
  { s: 'He was ___ of the consequences before he signed the agreement.', ans: 'apprised', near: ['appraised', 'apprehended', 'approved'] },
  { s: 'The government intends to ___ subsidies on cooking gas gradually.', ans: 'withdraw', near: ['withhold', 'withstand', 'withdrew'] },
  { s: 'Very few economists ___ able to predict the downturn accurately.', ans: 'were', near: ['was', 'is', 'has been'] },
  { s: 'The report ___ that rural credit had grown by a fifth.', ans: 'revealed', near: ['revered', 'reversed', 'revived'] },
  { s: 'She refused to ___ to pressure from the board.', ans: 'succumb', near: ['surmount', 'summon', 'surpass'] },
  { s: 'The auditor pointed out several ___ in the annual statement.', ans: 'discrepancies', near: ['discrepancy', 'disparities', 'dispositions'] },
  { s: 'Interest rates are expected to ___ over the next two quarters.', ans: 'moderate', near: ['modernise', 'modify', 'moderately'] },
  { s: 'No sooner had the notice been issued ___ the queues began forming.', ans: 'than', near: ['then', 'when', 'that'] },
  { s: 'The scheme is intended to ___ small entrepreneurs in rural districts.', ans: 'empower', near: ['empire', 'employ', 'emphasise'] },
  { s: 'He is not only intelligent ___ also remarkably hardworking.', ans: 'but', near: ['and', 'yet', 'or'] },
  { s: 'The committee will ___ the matter at its next sitting.', ans: 'deliberate on', near: ['deliberate about', 'deliberate for', 'deliberate to'] },
  { s: 'Inflation has eroded the purchasing power of the ___ classes.', ans: 'salaried', near: ['salary', 'salarial', 'saluted'] },
  { s: 'The candidate was disqualified ___ furnishing false information.', ans: 'for', near: ['from', 'of', 'with'] },
  { s: 'A ___ of new branches was opened in the north-eastern states.', ans: 'cluster', near: ['clutter', 'clatter', 'cloister'] },
  { s: 'The regulator has ___ strict penalties for non-compliance.', ans: 'imposed', near: ['composed', 'exposed', 'deposed'] },
  { s: 'Neither the chairman nor the directors ___ willing to comment.', ans: 'were', near: ['was', 'is', 'has been'] },
  { s: 'The proposal was rejected on the ___ that it lacked funding.', ans: 'ground', near: ['grounding', 'basis of', 'reason'] },
  { s: 'His explanation was ___ enough to satisfy the enquiry committee.', ans: 'plausible', near: ['plausibly', 'palpable', 'pliable'] },
] as const;

const SENTENCE_IMPROVEMENT = [
  { s: 'The manager insisted to see the original documents.', bad: 'insisted to see', ans: 'insisted on seeing', near: ['insisted for seeing', 'insisted that seeing', 'insisted to seeing'] },
  { s: 'Hardly he had reached home when the phone rang.', bad: 'Hardly he had reached', ans: 'Hardly had he reached', near: ['Hardly he reached', 'Hardly did he reached', 'Hardly has he reached'] },
  { s: 'She is married with a doctor from Chennai.', bad: 'married with', ans: 'married to', near: ['married for', 'married by', 'married from'] },
  { s: 'The two brothers discussed about the property dispute.', bad: 'discussed about', ans: 'discussed', near: ['discussed on', 'discussed for', 'discussed over about'] },
  { s: 'I have been knowing him since our college days.', bad: 'have been knowing', ans: 'have known', near: ['am knowing', 'had been knowing', 'know'] },
  { s: 'Please avail this opportunity before the deadline.', bad: 'avail this opportunity', ans: 'avail yourself of this opportunity', near: ['avail of this opportunity for', 'avail on this opportunity', 'availing this opportunity'] },
  { s: 'The room was too small for accommodate all the guests.', bad: 'for accommodate', ans: 'to accommodate', near: ['for accommodating to', 'to accommodating', 'for to accommodate'] },
  { s: 'He gave me a good advice about the interview.', bad: 'a good advice', ans: 'good advice', near: ['a good advise', 'some good advices', 'the good advice'] },
  { s: 'Each of the applicants have submitted their forms.', bad: 'have submitted their', ans: 'has submitted his or her', near: ['have submitted his', 'has submitted their own', 'having submitted their'] },
  { s: 'Scarcely had the bell rung when the students rushed out.', bad: 'Scarcely had the bell rung when', ans: 'No improvement required', near: ['Scarcely the bell had rung when', 'Scarcely had the bell rung than', 'Scarcely the bell rung when'] },
  { s: 'The price of onions have risen steeply this month.', bad: 'have risen', ans: 'has risen', near: ['have been rising', 'are rising', 'had risen'] },
  { s: 'They were prevented to enter the examination hall.', bad: 'prevented to enter', ans: 'prevented from entering', near: ['prevented for entering', 'prevented in entering', 'prevented to entering'] },
  { s: 'Being a rainy day, we cancelled the outing.', bad: 'Being a rainy day', ans: 'As it was a rainy day', near: ['Been a rainy day', 'Being that a rainy day', 'It being a rainy day that'] },
  { s: 'He is junior than me by two years in service.', bad: 'junior than me', ans: 'junior to me', near: ['junior from me', 'more junior than me', 'junior than mine'] },
  { s: 'The company have announced its quarterly results.', bad: 'have announced its', ans: 'has announced its', near: ['have announced their', 'has announced their', 'is announced its'] },
  { s: 'Neither of the two proposals were acceptable to the board.', bad: 'were acceptable', ans: 'was acceptable', near: ['are acceptable', 'have been acceptable', 'being acceptable'] },
  { s: 'She could not cope up with the pressure of the new role.', bad: 'cope up with', ans: 'cope with', near: ['cope up to', 'cope for', 'coping up with'] },
  { s: 'The book which I bought it yesterday is missing.', bad: 'which I bought it', ans: 'which I bought', near: ['that I bought it', 'which I had bought it', 'whom I bought'] },
  { s: 'If he would have applied earlier, he would have been selected.', bad: 'If he would have applied', ans: 'If he had applied', near: ['If he applied', 'If he has applied', 'Had he would apply'] },
  { s: 'One of my friend is working in a nationalised bank.', bad: 'One of my friend', ans: 'One of my friends', near: ['One of my friend\'s', 'One from my friend', 'One among my friend'] },
] as const;

const PARA_JUMBLES = [
  {
    parts: {
      A: 'This forced the central bank to raise the policy rate twice in a single quarter.',
      B: 'Retail inflation had been climbing steadily through the first half of the year.',
      C: 'Borrowing costs rose almost immediately for households and small businesses.',
      D: 'Economists now expect growth to slow modestly over the coming months.',
    },
    order: 'BACD',
    wrong: ['ABCD', 'CBAD', 'DBAC'],
  },
  {
    parts: {
      A: 'Many of them had never held a formal bank account before.',
      B: 'The scheme was launched to bring rural households into the banking system.',
      C: 'Within three years, more than forty million accounts had been opened.',
      D: 'Deposits in these accounts have since crossed a trillion rupees.',
    },
    order: 'BACD',
    wrong: ['BCAD', 'ABDC', 'CABD'],
  },
  {
    parts: {
      A: 'Farmers can now check prices across several markets before deciding where to sell.',
      B: 'A digital platform was introduced to link wholesale agricultural markets nationally.',
      C: 'The result has been a modest but measurable rise in farm incomes.',
      D: 'Earlier, they were largely dependent on a single local trader.',
    },
    order: 'BADC',
    wrong: ['BDAC', 'ABCD', 'DBAC'],
  },
  {
    parts: {
      A: 'It began as a small cooperative serving a handful of weavers.',
      B: 'Today the organisation employs more than twelve thousand artisans.',
      C: 'Its founder had borrowed a modest sum from a district bank.',
      D: 'That loan was repaid within four years of the first sale.',
    },
    order: 'ACDB',
    wrong: ['ABCD', 'CADB', 'BACD'],
  },
  {
    parts: {
      A: 'Regulators responded by tightening the rules on digital lending.',
      B: 'Several applications were found to be charging hidden fees.',
      C: 'Complaints from borrowers rose sharply over eighteen months.',
      D: 'Lenders must now disclose the full cost of credit upfront.',
    },
    order: 'CBAD',
    wrong: ['BCAD', 'ACBD', 'CABD'],
  },
  {
    parts: {
      A: 'The monsoon arrived nearly a fortnight later than usual.',
      B: 'Sowing was delayed across most of the northern plains.',
      C: 'Reservoir levels, however, recovered fully by the end of August.',
      D: 'Overall foodgrain output is still expected to match last year.',
    },
    order: 'ABCD',
    wrong: ['BACD', 'ACBD', 'ABDC'],
  },
  {
    parts: {
      A: 'Its designers wanted something that could survive a power failure.',
      B: 'The payment system now handles billions of transactions each month.',
      C: 'They therefore built it to work offline for short periods.',
      D: 'That decision proved crucial during the floods last year.',
    },
    order: 'BACD',
    wrong: ['ABCD', 'BCAD', 'ACBD'],
  },
  {
    parts: {
      A: 'Only a third of them were in formal employment.',
      B: 'The survey covered eighty thousand households across twelve states.',
      C: 'The rest relied on casual work or small family enterprises.',
      D: 'Its findings have shaped the design of the new pension scheme.',
    },
    order: 'BACD',
    wrong: ['BCAD', 'ABCD', 'BADC'],
  },
] as const;

const RC_PASSAGES = [
  {
    passage:
      'When India first allowed private banks to operate alongside public sector institutions, the expectation ' +
      'was that competition would drive down the cost of credit. In practice the effect was more subtle. Private ' +
      'banks concentrated on urban centres where the cost of serving each customer was lowest, while public ' +
      'sector banks retained the loss-making rural branches they were obliged to keep open. Lending rates in ' +
      'cities did fall, but the gap between urban and rural borrowing costs widened rather than closed. Only ' +
      'after the regulator tied branch licences to rural expansion did private lenders begin moving outward, and ' +
      'even then they favoured districts that already had reliable electricity and road access.',
    questions: [
      {
        q: 'According to the passage, what did policymakers expect from allowing private banks?',
        ans: 'That competition would reduce the cost of credit',
        near: ['That rural branches would be closed', 'That public sector banks would be privatised', 'That urban customers would pay more'],
      },
      {
        q: 'What was the actual effect on the urban-rural gap in borrowing costs?',
        ans: 'It widened',
        near: ['It closed completely', 'It stayed exactly the same', 'It reversed in favour of rural areas'],
      },
      {
        q: 'What finally pushed private lenders towards rural districts?',
        ans: 'Branch licences were tied to rural expansion',
        near: ['Rural deposits became more profitable', 'Public sector banks withdrew from villages', 'Interest rates were capped by law'],
      },
      {
        q: 'Which rural districts did private banks prefer once they expanded?',
        ans: 'Those with reliable electricity and roads',
        near: ['Those with the largest populations', 'Those farthest from existing branches', 'Those with the highest farm output'],
      },
    ],
  },
  {
    passage:
      'The argument for a cashless economy usually rests on efficiency: digital payments are cheaper to process, ' +
      'harder to steal and easier to tax. Critics rarely dispute these claims. Their objection is that the ' +
      'benefits and the costs fall on different people. A shopkeeper who accepts a card pays a fee on every ' +
      'sale, while the saving from not handling cash accrues largely to the bank. Similarly, the tax authority ' +
      'gains visibility into small transactions that were previously invisible, but the trader gains nothing in ' +
      'return for that visibility. Until the fee structure changes, adoption at the smallest end of the market ' +
      'is likely to remain shallow, driven more by customer demand than by any advantage to the seller.',
    questions: [
      {
        q: 'What is the critics\' main objection to the cashless economy?',
        ans: 'Its benefits and costs fall on different people',
        near: ['Digital payments are not actually cheaper', 'Cash is impossible to tax', 'Banks lose money on card fees'],
      },
      {
        q: 'Who does the passage say gains most from not having to handle cash?',
        ans: 'The bank',
        near: ['The shopkeeper', 'The customer', 'The tax authority'],
      },
      {
        q: 'What does the trader get in exchange for the tax authority\'s new visibility?',
        ans: 'Nothing',
        near: ['A lower tax rate', 'A processing fee waiver', 'Access to cheaper credit'],
      },
      {
        q: 'What does the author say currently drives adoption among the smallest sellers?',
        ans: 'Customer demand',
        near: ['Government mandates', 'Lower processing fees', 'Fear of theft'],
      },
    ],
  },
  {
    passage:
      'Microfinance was built on a simple insight: poor borrowers default less often when they borrow in groups, ' +
      'because social pressure substitutes for collateral. For two decades the model worked well enough to draw ' +
      'in commercial capital. That capital, however, brought growth targets, and loan officers who had once ' +
      'spent weeks assessing a group were soon expected to enrol several each day. Multiple lenders began ' +
      'serving the same villages without knowing what a household already owed. The resulting crisis was not a ' +
      'failure of the original insight but of the speed at which it was scaled. Where growth was deliberately ' +
      'slowed, repayment rates held up almost unchanged.',
    questions: [
      {
        q: 'What substitutes for collateral in the microfinance model?',
        ans: 'Social pressure within the borrowing group',
        near: ['Government guarantees', 'Gold pledged by the household', 'A higher interest rate'],
      },
      {
        q: 'What did commercial capital bring with it?',
        ans: 'Growth targets',
        near: ['Stricter collateral rules', 'Lower interest rates', 'Government supervision'],
      },
      {
        q: 'Why did lenders end up over-lending to the same households?',
        ans: 'They did not know what the household already owed elsewhere',
        near: ['Borrowers hid their income', 'Regulators removed the lending cap', 'Groups deliberately defaulted'],
      },
      {
        q: 'What does the author conclude the crisis was caused by?',
        ans: 'The speed of scaling, not the underlying idea',
        near: ['The idea itself being flawed', 'Borrowers being dishonest', 'A shortage of commercial capital'],
      },
    ],
  },
  {
    passage:
      'Every few years a new technology is described as the end of bank branches, and every few years the branch ' +
      'survives in a slightly altered form. Automated teller machines were supposed to make cashiers redundant; ' +
      'instead they made branches cheap enough to open in far greater numbers. Internet banking was supposed to ' +
      'end the visit altogether, yet the tasks people came in for simply changed: fewer deposits, more advice ' +
      'about loans and investments. The pattern suggests that what a branch offers is not any single service but ' +
      'the presence of someone accountable. Technology has repeatedly removed the routine work and left the ' +
      'conversation behind.',
    questions: [
      {
        q: 'What effect did ATMs actually have on branches?',
        ans: 'They made branches cheap enough to open more of them',
        near: ['They reduced the number of branches sharply', 'They had no measurable effect', 'They increased the number of cashiers'],
      },
      {
        q: 'How did internet banking change what customers came in for?',
        ans: 'Fewer deposits and more advice on loans and investments',
        near: ['More deposits and less advice', 'Only complaints and disputes', 'Nothing changed at all'],
      },
      {
        q: 'What does the author say a branch fundamentally offers?',
        ans: 'The presence of someone accountable',
        near: ['The lowest possible fees', 'Access to physical cash', 'The widest range of products'],
      },
      {
        q: 'What is the overall tone of the passage towards predictions of the branch\'s demise?',
        ans: 'Sceptical',
        near: ['Alarmed', 'Enthusiastic', 'Indifferent'],
      },
    ],
  },
  {
    passage:
      'Financial literacy programmes are popular with governments because they are cheap and appear to place ' +
      'responsibility where it belongs. The evidence for their effectiveness is thin. Studies that follow ' +
      'participants for more than a few months usually find that recall of the material fades quickly and that ' +
      'behaviour returns to its earlier pattern. What does appear to work is changing the moment at which advice ' +
      'is offered. A reminder sent in the week a loan instalment falls due has a larger effect on repayment than ' +
      'a full day of classroom instruction six months earlier. The lesson is not that knowledge is useless but ' +
      'that it decays unless it arrives when a decision is actually being made.',
    questions: [
      {
        q: 'Why are financial literacy programmes popular with governments?',
        ans: 'They are cheap and appear to place responsibility on individuals',
        near: ['They are proven highly effective', 'They generate tax revenue', 'They are demanded by banks'],
      },
      {
        q: 'What do longer-term studies of such programmes usually find?',
        ans: 'Recall fades and behaviour reverts',
        near: ['Behaviour improves permanently', 'Participants earn more', 'Results are impossible to measure'],
      },
      {
        q: 'What does the passage say works better than classroom instruction?',
        ans: 'A reminder timed to when the decision is made',
        near: ['Longer courses', 'Financial penalties', 'Written handbooks'],
      },
      {
        q: 'What is the author\'s conclusion about knowledge?',
        ans: 'It decays unless it arrives at the moment of decision',
        near: ['It is useless in financial matters', 'It should be taught earlier in life', 'It matters more than incentives'],
      },
    ],
  },
  {
    passage:
      'The rupee\'s exchange rate is often read as a report card on the economy, which is a mistake. A currency ' +
      'can weaken because domestic conditions have deteriorated, but it can equally weaken because interest ' +
      'rates have risen somewhere else and capital has moved in search of a better return. The two causes call ' +
      'for opposite responses. Treating an externally driven fall as evidence of domestic weakness invites ' +
      'tightening at exactly the moment when demand is already soft. Distinguishing between the two requires ' +
      'looking at whether other emerging market currencies are moving in the same direction at the same time.',
    questions: [
      {
        q: 'What mistake does the author identify at the start?',
        ans: 'Reading the exchange rate as a report card on the economy',
        near: ['Ignoring the exchange rate entirely', 'Comparing the rupee only to the dollar', 'Publishing the rate too frequently'],
      },
      {
        q: 'Besides domestic deterioration, what else can weaken a currency?',
        ans: 'Higher interest rates abroad pulling capital away',
        near: ['A rise in domestic savings', 'Falling global oil prices', 'An increase in exports'],
      },
      {
        q: 'What is the danger of misreading an externally driven fall?',
        ans: 'Tightening policy when demand is already weak',
        near: ['Cutting rates during an inflation spike', 'Selling too many reserves', 'Overstating export growth'],
      },
      {
        q: 'How does the author suggest telling the two causes apart?',
        ans: 'Check whether other emerging market currencies are moving the same way',
        near: ['Look only at the trade deficit', 'Wait for the next quarter\'s data', 'Compare with the previous decade'],
      },
    ],
  },
] as const;

const SPELLINGS = [
  { ans: 'Accommodate', near: ['Acommodate', 'Accomodate', 'Accommadate'] },
  { ans: 'Occurrence', near: ['Occurence', 'Ocurrence', 'Occurrance'] },
  { ans: 'Embarrass', near: ['Embarass', 'Embarras', 'Emberrass'] },
  { ans: 'Maintenance', near: ['Maintainance', 'Maintenence', 'Maintanance'] },
  { ans: 'Privilege', near: ['Priviledge', 'Privelege', 'Privilage'] },
  { ans: 'Questionnaire', near: ['Questionaire', 'Questionnaire\u200b ', 'Questionnare'] },
  { ans: 'Liaison', near: ['Liason', 'Liaision', 'Liasion'] },
  { ans: 'Entrepreneur', near: ['Enterpreneur', 'Entreprenuer', 'Entrepeneur'] },
  { ans: 'Conscientious', near: ['Consciencious', 'Conscientous', 'Concientious'] },
  { ans: 'Bureaucracy', near: ['Beaurocracy', 'Bureacracy', 'Buraeucracy'] },
  { ans: 'Perseverance', near: ['Perseverence', 'Persaverance', 'Perserverance'] },
  { ans: 'Acquaintance', near: ['Aquaintance', 'Acquaintence', 'Acquiantance'] },
  { ans: 'Recommend', near: ['Recomend', 'Reccommend', 'Recommand'] },
  { ans: 'Grievance', near: ['Greivance', 'Grievence', 'Grivance'] },
  { ans: 'Committee', near: ['Commitee', 'Comittee', 'Committe'] },
  { ans: 'Rhythm', near: ['Rythm', 'Rhythem', 'Rhytm'] },
] as const;

export const ENGLISH_TEMPLATES: Record<string, Template[]> = {
  vocabulary: [
    {
      key: 'vocab-synonym',
      difficulty: 'medium',
      build: (c) => {
        const e = c.pick(VOCAB);
        return {
          text: `Choose the word most nearly SIMILAR in meaning to the word in capitals:\n\n${e.w}`,
          correct: e.syn,
          mistakes: [e.ant, ...e.near],
          explanation: `${e.w} means "${e.syn.toLowerCase()}". Its opposite is "${e.ant.toLowerCase()}", which is the trap option here.`,
          hint: [
            `Pin down the headword in your own words before reading any option: ${e.w} means "${e.syn.toLowerCase()}".`,
            `Scan the choices for the antonym, because papers plant it almost every time. Here it is "${e.ant}" — reject it, the question asked for SIMILAR.`,
            `The remaining choices are spelling look-alikes or belong to an unrelated sense, so none of them can stand in for ${e.w}.`,
            `Test what is left in a sentence: replace ${e.w} with "${e.syn}" and the meaning is unchanged.`,
            `Answer: ${e.syn}.`,
          ],
        };
      },
    },
    {
      key: 'vocab-antonym',
      difficulty: 'medium',
      build: (c) => {
        const e = c.pick(VOCAB);
        return {
          text: `Choose the word most nearly OPPOSITE in meaning to the word in capitals:\n\n${e.w}`,
          correct: e.ant,
          mistakes: [e.syn, ...e.near],
          explanation: `${e.w} means "${e.syn.toLowerCase()}", so its opposite is "${e.ant.toLowerCase()}".`,
          hint: [
            `Start with what the headword itself means: ${e.w} means "${e.syn.toLowerCase()}".`,
            `The question wants the OPPOSITE, so "${e.syn}" sitting in the options is a decoy for anyone who skimmed the instruction. Cross it off.`,
            `Now reverse the meaning you wrote down. The reverse of "${e.syn.toLowerCase()}" is "${e.ant.toLowerCase()}".`,
            `Check the rest — they are spelling near-lookalikes or unrelated words, not reversals of the meaning.`,
            `Answer: ${e.ant}.`,
          ],
        };
      },
    },
  ],

  word_usage: [
    {
      key: 'wu-one-word',
      difficulty: 'medium',
      build: (c) => {
        const e = c.pick(ONE_WORD);
        return {
          text: `Choose the word that best substitutes the given expression:\n\n"${e.clue}"`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `"${e.clue}" is precisely what "${e.ans}" means.`,
          hint: [
            `Break the definition into its parts: "${e.clue}". Every word in it narrows the field.`,
            `The distractors come from the same family and shade the meaning slightly differently, so reject any option that is broader or narrower than the definition.`,
            `Work through them: ${e.near.join(', ')} — each one shifts the scope rather than matching it.`,
            `The word that fits the definition exactly is "${e.ans}".`,
          ],
        };
      },
    },
    {
      key: 'wu-idiom',
      difficulty: 'medium',
      build: (c) => {
        const e = c.pick(IDIOMS);
        return {
          text: `What does the following idiom mean?\n\n"${e.p}"`,
          correct: e.m,
          mistakes: [...e.near],
          explanation: `"${e.p}" means ${e.m.toLowerCase()}.`,
          hint: [
            `The phrase is "${e.p}". An idiom never means what its words literally say, so drop the literal picture straight away.`,
            `The wrong options are built from exactly that literal reading: ${e.near.join('; ')}.`,
            `Instead, recall a situation where you have heard "${e.p}" used and describe what the speaker was actually doing.`,
            `That situation is "${e.m.toLowerCase()}", so the answer is "${e.m}".`,
          ],
        };
      },
    },
    {
      key: 'wu-spelling',
      difficulty: 'easy',
      build: (c) => {
        const e = c.pick(SPELLINGS);
        return {
          text: 'Which of the following words is spelt CORRECTLY?',
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `The correct spelling is "${e.ans}".`,
          hint: [
            `All four options are the same word, so compare them letter by letter rather than reading them whole.`,
            `Check the three classic trouble spots: doubled consonants, the -ance versus -ence ending, and silent or swapped vowels.`,
            `"${e.near[0]}", "${e.near[1]}" and "${e.near[2]}" each slip at one of those spots — a missing double letter, an extra letter, or two letters in the wrong order.`,
            `The correctly spelt word is "${e.ans}".`,
          ],
        };
      },
    },
  ],

  error_spotting: [
    {
      key: 'err-find-part',
      difficulty: 'hard',
      build: (c) => {
        const e = c.pick(ERROR_SENTENCES);
        const bad = e.parts[e.bad];
        const label = 'ABCD'[e.bad];
        const cleanLabels = e.parts.map((_, i) => `(${'ABCD'[i]})`).filter((_, i) => i !== e.bad);
        return {
          text:
            `Read the sentence below and pick the part that contains an error.\n\n` +
            e.parts.map((p, i) => `(${'ABCD'[i]}) ${p}`).join('  '),
          correct: bad,
          mistakes: e.parts.filter((_, i) => i !== e.bad),
          explanation: e.why,
          hint: [
            `Go part by part with a checklist instead of reading for what "sounds odd".`,
            `For each part ask: does the verb agree with the real subject, is the tense consistent with the rest, is the preposition the one the idiom demands, and does any word repeat a meaning already there?`,
            `Watch the subject carefully — phrases like "along with", "as well as" and "together with" never change it, and "each", "every" and "the number of" are singular.`,
            `Parts ${cleanLabels.join(', ')} pass every check.`,
            `Part (${label}) "${bad}" fails: ${e.why}`,
          ],
        };
      },
    },
  ],

  fill_blanks: [
    {
      key: 'fb-single-blank',
      difficulty: 'medium',
      build: (c) => {
        const e = c.pick(FILL_BLANKS);
        return {
          text: `Fill in the blank with the most appropriate option:\n\n${e.s}`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `"${e.ans}" is the only option that fits both the grammar and the sense of the sentence.`,
          hint: [
            `Read the sentence end to end before touching the options: "${e.s}"`,
            `Work out what job the blank has to do — contrast, cause, or plain continuation — and what part of speech the words either side demand.`,
            `Now drop each option in. ${e.near.join(', ')} are near-misses: they either sound like the answer or express the right idea in the wrong grammatical form.`,
            `Only "${e.ans}" satisfies the grammar and the sense at the same time.`,
          ],
        };
      },
    },
  ],

  cloze_test: [
    {
      key: 'cloze-in-context',
      difficulty: 'hard',
      build: (c) => {
        const e = c.pick(FILL_BLANKS);
        const p = c.pick(RC_PASSAGES);
        const lead = p.passage.split('.')[0];
        return {
          text:
            `In the passage below one word has been removed. Choose the option that fits best.\n\n` +
            `${lead}. ${e.s}`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `Within this context only "${e.ans}" keeps the sentence both grammatical and meaningful.`,
          hint: [
            `In a cloze the surrounding text decides the answer, so read the lead-in line first and note the direction the argument is taking.`,
            `Look at the words immediately either side of the gap and settle what part of speech it needs. That alone rules out options in the wrong form.`,
            `Of what survives, ask which one agrees with the argument rather than merely sounding plausible in isolation — ${e.near.join(', ')} all fail on one of those two tests.`,
            `"${e.ans}" is grammatical and consistent with the context, so it is the answer.`,
          ],
        };
      },
    },
  ],

  sentence_improvement: [
    {
      key: 'si-replace-part',
      difficulty: 'hard',
      build: (c) => {
        const e = c.pick(SENTENCE_IMPROVEMENT);
        return {
          text:
            `In the sentence below, the underlined part may need improvement. Choose the best replacement.\n\n` +
            `${e.s}\n\nUnderlined: "${e.bad}"`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `The correct form is "${e.ans}".`,
          hint: [
            `Name the fault in "${e.bad}" before you look at any replacement.`,
            `Run through the usual suspects: a wrong preposition after a fixed verb, a subject that does not agree with its verb, a tense that clashes with the rest, or a word doubling a meaning already present.`,
            `Now judge the replacements against that single fault. ${e.near.join(', ')} either leave it unfixed or introduce a fresh error of their own.`,
            `"${e.ans}" corrects exactly that fault and changes nothing else, so it is the right replacement.`,
          ],
        };
      },
    },
  ],

  para_jumbles: [
    {
      key: 'pj-full-order',
      difficulty: 'hard',
      build: (c) => {
        const e = c.pick(PARA_JUMBLES);
        const lines = (['A', 'B', 'C', 'D'] as const).map((k) => `(${k}) ${e.parts[k]}`).join('\n');
        return {
          text: `Rearrange the following sentences into a coherent paragraph.\n\n${lines}\n\nWhat is the correct order?`,
          correct: e.order,
          mistakes: [...e.wrong],
          explanation:
            `The opening sentence must introduce the subject without depending on anything before it, which ` +
            `gives the order ${e.order}.`,
          hint: [
            `Find the opener first. It names its subject in full and carries no backward-looking word — no "this", "they", "however" or "the result".`,
            `Here that is (${e.order[0]}): "${e.parts[e.order[0] as 'A' | 'B' | 'C' | 'D']}"`,
            `Now chain the rest by following those references. (${e.order[1]}) picks up directly from the opener: "${e.parts[e.order[1] as 'A' | 'B' | 'C' | 'D']}"`,
            `Then (${e.order[2]}) follows from that, and (${e.order[3]}) closes by stating the outcome.`,
            `Read ${e.order} straight through and it flows without a gap, so that is the order.`,
          ],
        };
      },
    },
    {
      key: 'pj-first-sentence',
      difficulty: 'medium',
      build: (c) => {
        const e = c.pick(PARA_JUMBLES);
        const firstKey = e.order[0] as 'A' | 'B' | 'C' | 'D';
        const lines = (['A', 'B', 'C', 'D'] as const).map((k) => `(${k}) ${e.parts[k]}`).join('\n');
        return {
          text: `Which of the following should be the FIRST sentence of the paragraph?\n\n${lines}`,
          correct: e.parts[firstKey],
          mistakes: (['A', 'B', 'C', 'D'] as const).filter((k) => k !== firstKey).map((k) => e.parts[k]),
          explanation: `Sentence (${firstKey}) introduces the topic and does not refer back to anything, so it opens the paragraph.`,
          hint: [
            `Scan all four options for backward-looking markers: pronouns like "they", "them" or "it", and connectors like "this", "however", "therefore", "the result".`,
            `Any sentence carrying one of those depends on information given earlier, so it cannot be first.`,
            `That knocks out the other three here — each refers to something the reader has not been told yet.`,
            `Sentence (${firstKey}) names its subject in full and stands on its own: "${e.parts[firstKey]}"`,
          ],
        };
      },
    },
  ],

  reading_comprehension: [
    {
      key: 'rc-detail',
      difficulty: 'hard',
      build: (c) => {
        const p = c.pick(RC_PASSAGES);
        const q = c.pick(p.questions);
        return {
          text: `Read the passage and answer the question that follows.\n\n${p.passage}\n\n${q.q}`,
          correct: q.ans,
          mistakes: [...q.near],
          explanation: `The passage states this directly; the other options contradict it or are never mentioned.`,
          hint: [
            `Do not answer from your impression of the passage. Go back and find the one sentence that deals with what is asked.`,
            `Read only that sentence and restate it in your own words before looking at the options.`,
            `Now test each option against that wording. ${q.near.join('; ')} — these are either reversals of what the passage says or true-sounding claims it never makes.`,
            `The option that matches the passage's own statement is "${q.ans}".`,
          ],
        };
      },
    },
  ],

  synonyms_antonyms: [
    {
      key: 'synonym-pick',
      difficulty: 'easy',
      build: (c) => {
        const items = [
          { w: 'Abundant', ans: 'Plentiful', near: ['Scarce', 'Tiny', 'Empty', 'Rare'] },
          { w: 'Brief', ans: 'Short', near: ['Long', 'Endless', 'Wide', 'Heavy'] },
          { w: 'Courage', ans: 'Bravery', near: ['Fear', 'Doubt', 'Anger', 'Pride'] },
          { w: 'Diligent', ans: 'Hardworking', near: ['Lazy', 'Careless', 'Slow', 'Quiet'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: `Choose the word nearest in meaning to "${e.w}".`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `"${e.ans}" is a close synonym of "${e.w}".`,
          hint: [`Think of everyday uses of "${e.w}".`, `The closest match is "${e.ans}".`],
        };
      },
    },
    {
      key: 'antonym-pick',
      difficulty: 'easy',
      build: (c) => {
        const items = [
          { w: 'Arrive', ans: 'Depart', near: ['Reach', 'Enter', 'Meet', 'Stay'] },
          { w: 'Ancient', ans: 'Modern', near: ['Old', 'Historic', 'Classic', 'Past'] },
          { w: 'Accept', ans: 'Reject', near: ['Receive', 'Allow', 'Admit', 'Take'] },
          { w: 'Expand', ans: 'Contract', near: ['Grow', 'Widen', 'Increase', 'Spread'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: `Choose the word opposite in meaning to "${e.w}".`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `"${e.ans}" is the antonym of "${e.w}".`,
          hint: [`"${e.w}" means roughly the opposite of…`, `Pick "${e.ans}".`],
        };
      },
    },
  ],

  idioms_phrases: [
    {
      key: 'idiom-meaning',
      difficulty: 'medium',
      build: (c) => {
        const items = [
          { idiom: 'Break the ice', ans: 'Start a conversation', near: ['Shatter glass', 'End a friendship', 'Cause trouble', 'Leave quickly'] },
          { idiom: 'Hit the nail on the head', ans: 'Say exactly the right thing', near: ['Hurt someone', 'Miss the point', 'Work hard', 'Tell a lie'] },
          { idiom: 'Once in a blue moon', ans: 'Very rarely', near: ['Every night', 'Often', 'Never', 'Twice a year only'] },
          { idiom: 'A piece of cake', ans: 'Something very easy', near: ['A dessert', 'A hard task', 'An expensive item', 'A surprise'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: `What does the idiom "${e.idiom}" mean?`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `"${e.idiom}" means: ${e.ans}.`,
          hint: [`Idioms are figurative, not literal.`, `Here it means "${e.ans}".`],
        };
      },
    },
  ],

  one_word_substitution: [
    {
      key: 'ows-pick',
      difficulty: 'medium',
      build: (c) => {
        const items = [
          { def: 'A person who loves books', ans: 'Bibliophile', near: ['Librarian', 'Author', 'Publisher', 'Editor'] },
          { def: 'A person who studies the stars', ans: 'Astronomer', near: ['Astrologer', 'Geologist', 'Pilot', 'Navigator'] },
          { def: 'One who cannot be corrected', ans: 'Incorrigible', near: ['Innocent', 'Flexible', 'Obedient', 'Curious'] },
          { def: 'A place where bees are kept', ans: 'Apiary', near: ['Aviary', 'Aquarium', 'Stable', 'Kennel'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: `Choose one word for: "${e.def}".`,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `The precise one-word substitute is "${e.ans}".`,
          hint: [`Match the definition to the specialist term.`, `Answer: ${e.ans}.`],
        };
      },
    },
  ],

  active_passive: [
    {
      key: 'voice-convert',
      difficulty: 'medium',
      build: (c) => {
        const items = [
          {
            q: 'Change to passive: "The chef cooks the meal."',
            ans: 'The meal is cooked by the chef.',
            near: [
              'The meal cooked the chef.',
              'The chef is cooked by the meal.',
              'The meal was cooking the chef.',
              'The meal cooks by the chef.',
            ],
          },
          {
            q: 'Change to active: "The letter was written by Riya."',
            ans: 'Riya wrote the letter.',
            near: [
              'The letter wrote Riya.',
              'Riya was written by the letter.',
              'Riya is writing the letter.',
              'The letter writes Riya.',
            ],
          },
        ] as const;
        const e = c.pick(items);
        return {
          text: e.q,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.ans,
          hint: [`Identify subject, verb, and object.`, `Flip them carefully for voice change.`],
        };
      },
    },
  ],

  direct_indirect: [
    {
      key: 'speech-convert',
      difficulty: 'medium',
      build: (c) => {
        const items = [
          {
            q: 'Change into indirect speech: He said, "I am tired."',
            ans: 'He said that he was tired.',
            near: [
              'He said that I am tired.',
              'He said that he is tired.',
              'He says that he was tired.',
              'He said he am tired.',
            ],
          },
          {
            q: 'Change into indirect speech: She said, "I will call you."',
            ans: 'She said that she would call me.',
            near: [
              'She said that she will call you.',
              'She said that I would call her.',
              'She says that she would call me.',
              'She said she will call me.',
            ],
          },
        ] as const;
        const e = c.pick(items);
        return {
          text: e.q,
          correct: e.ans,
          mistakes: [...e.near],
          explanation: e.ans,
          hint: [`Shift tense and pronouns for reported speech.`, `Correct form: ${e.ans}`],
        };
      },
    },
  ],

  spelling: [
    {
      key: 'spelling-correct',
      difficulty: 'easy',
      build: (c) => {
        const items = [
          { ans: 'Definitely', near: ['Definately', 'Definatly', 'Definitley', 'Defenitely'] },
          { ans: 'Separate', near: ['Seperate', 'Seperete', 'Separete', 'Seprate'] },
          { ans: 'Occurrence', near: ['Occurence', 'Ocurrence', 'Occurrance', 'Ocurence'] },
          { ans: 'Necessary', near: ['Neccessary', 'Necesary', 'Necassary', 'Neccesary'] },
        ] as const;
        const e = c.pick(items);
        return {
          text: 'Which of the following is spelled correctly?',
          correct: e.ans,
          mistakes: [...e.near],
          explanation: `The correct spelling is "${e.ans}".`,
          hint: [`Only one option matches the standard spelling.`, `Choose "${e.ans}".`],
        };
      },
    },
  ],
};
