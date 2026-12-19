import type { Milestone, Resource, Settings, Track } from './types';

// Starting data, written to Firestore on your first sign-in.
// After that everything lives in Firestore and is edited in the app;
// changing this file does not touch existing data.

let n = 0;
const ms = (...titles: string[]): Milestone[] =>
  titles.map((title) => ({ id: `m${++n}`, title, done: false, doneAt: null }));
const res = (...items: [string, string][]): Resource[] =>
  items.map(([title, url]) => ({ id: `r${++n}`, title, url }));

type SeedTrack = Omit<Track, 'order' | 'notes' | 'optional' | 'kind' | 'aiPolicy' | 'resources'> &
  Partial<Pick<Track, 'notes' | 'optional' | 'kind' | 'aiPolicy' | 'resources'>>;

const tracks: SeedTrack[] = [
  {
    id: 'admin',
    name: 'Admin / logistics',
    description: 'Penn paperwork and questions. Checklist only, no hours.',
    kind: 'checklist',
    estMinHours: null,
    estMaxHours: null,
    milestones: ms(
      'Send official AP scores to Penn (ETS code 2926)',
      'Email M&T office / Penn Engineering advising with credit questions (see notes)',
      'Register for NSO math credit exams (link opens ~10 days before, late August)',
      'Keep senior-year grades up (admission is conditional)',
    ),
    notes: [
      'Questions for M&T office / Penn Engineering advising:',
      '- Does MATH 2400 credit fill the CMPE linear algebra (ESE 2030) requirement?',
      '- Any way to place out of CIS 1600?',
      '- Does AP Micro waive BEPP 1000?',
      '- How will my Calc BC 5 (MATH 1300 credit) count for engineering?',
    ].join('\n'),
  },
  {
    id: 'math-placement',
    name: 'Math placement exams',
    description: 'Penn credit-by-exam for MATH 1400, 1410 and 2400, taken at NSO in August.',
    estMinHours: 15,
    estMaxHours: 30,
    resources: res(
      ['Penn Math calculus course homepages (old finals)', 'https://www.math.upenn.edu/undergraduate/calculus-homepages'],
      ['MATH 1400 homepage (old finals)', 'https://www.math.upenn.edu/undergraduate/calculus-homepages/calculus/mathematics-104'],
      ['Penn Math undergraduate FAQ', 'https://www.math.upenn.edu/undergraduate/frequently-asked-questions'],
    ),
    milestones: ms(
      'Download past finals (1400, 1410, 2400)',
      'Timed diagnostic: MATH 1400',
      'Timed diagnostic: MATH 1410',
      'Timed diagnostic: MATH 2400',
      'Review weak topics',
      'Second timed round',
      'Take credit exams at NSO (August)',
    ),
  },
  {
    id: 'c-memory',
    name: 'C and memory',
    description: 'Pointers, memory layout and debugging, all done by hand.',
    aiPolicy: 'no-ai',
    estMinHours: 20,
    estMaxHours: 30,
    resources: res(
      ['CS50x (weeks 1–5)', 'https://cs50.harvard.edu/x/'],
      ["Beej's Guide to C Programming", 'https://beej.us/guide/bgc/'],
      ["Beej's Quick Guide to GDB", 'https://beej.us/guide/bggdb/'],
      ['Valgrind quick start', 'https://valgrind.org/docs/manual/quick-start.html'],
      ['CS:APP / CMU 15-213 (optional)', 'https://www.cs.cmu.edu/~213/'],
    ),
    milestones: ms(
      'CS50 weeks 1–5 problem sets',
      'Linked list by hand',
      'Hash table by hand',
      'File-reading text program',
      'Debug my own code with gdb + Valgrind',
      '(stretch) My own malloc',
    ),
  },
  {
    id: 'pico',
    name: 'Microcontroller (Pico, C SDK)',
    description: 'Raspberry Pi Pico with the C SDK: GPIO, sensors, buses, one real device.',
    aiPolicy: 'no-ai',
    estMinHours: 10,
    estMaxHours: 20,
    resources: res(
      ['Getting started with Raspberry Pi Pico (PDF)', 'https://datasheets.raspberrypi.com/pico/getting-started-with-pico.pdf'],
      ['Pico C SDK documentation', 'https://www.raspberrypi.com/documentation/pico-sdk/'],
      ['pico-examples', 'https://github.com/raspberrypi/pico-examples'],
    ),
    milestones: ms(
      'Buy a Pico',
      'Set up the C SDK',
      'Blink LED',
      'Read a button',
      'Read a sensor',
      'Drive a display over I2C or SPI',
      'One small useful device',
    ),
  },
  {
    id: 'nand2tetris',
    name: 'Nand2Tetris Part 1',
    description: 'Build a computer from NAND gates up to the assembler.',
    aiPolicy: 'no-ai',
    optional: true,
    estMinHours: 30,
    estMaxHours: 50,
    resources: res(
      ['Nand2Tetris', 'https://www.nand2tetris.org/'],
      ['Coursera: Build a Modern Computer (Part 1)', 'https://www.coursera.org/learn/build-a-computer'],
    ),
    milestones: ms(
      'Project 1: Boolean logic',
      'Project 2: Boolean arithmetic',
      'Project 3: Memory',
      'Project 4: Machine language',
      'Project 5: Computer architecture',
      'Project 6: Assembler',
    ),
  },
  {
    id: 'leetcode',
    name: 'Interview practice (LeetCode)',
    description: 'Data structures and algorithms practice for internship interviews.',
    estMinHours: 20,
    estMaxHours: 30,
    resources: res(['LeetCode', 'https://leetcode.com/'], ['NeetCode roadmap', 'https://neetcode.io/roadmap']),
    milestones: ms(
      '25 problems solved',
      '50 problems solved',
      'Note freshman internship programs (quant / big tech) and their application dates',
    ),
  },
  {
    id: 'ship',
    name: 'Ship one project',
    description: 'Build something real that other people use.',
    aiPolicy: 'ai-allowed',
    estMinHours: null,
    estMaxHours: null,
    milestones: ms('Pick idea', 'MVP', 'First real users', 'Public launch', 'Can explain every part of the architecture'),
  },
  {
    id: 'competition-math',
    name: 'Competition math',
    description: 'Time logging only. Problem-level detail lives in the AIME logger.',
    estMinHours: null,
    estMaxHours: null,
    resources: res(
      ['AIME logger', 'https://michaelsong5713.github.io/aimelogger/'],
      ['AIME logger repo', 'https://github.com/michaelsong5713/aimelogger'],
    ),
    milestones: ms('Feb 2027 AIME', 'USAMO (if qualified)'),
  },
];

export const SEED_TRACKS: Track[] = tracks.map((t, i) => ({
  kind: 'study',
  aiPolicy: 'none',
  optional: false,
  notes: '',
  resources: [],
  ...t,
  order: i,
}));

export const DEFAULT_SETTINGS: Settings = {
  weeklyTargetHours: 5,
  phases: [
    {
      id: 'p1',
      name: 'AIME season',
      start: '2026-12-01',
      end: '2027-02-14',
      focus: 'Light only. Competition math (AIME) comes first.',
      trackIds: ['competition-math', 'admin'],
    },
    {
      id: 'p2',
      name: 'USAMO or early spring',
      start: '2027-02-15',
      end: '2027-03-31',
      focus: 'USAMO prep if I qualify; otherwise start Spring early.',
      trackIds: ['competition-math', 'c-memory', 'admin'],
    },
    {
      id: 'p3',
      name: 'Spring',
      start: '2027-04-01',
      end: '2027-05-31',
      focus: 'C and memory, then Pico, then Nand2Tetris.',
      trackIds: ['c-memory', 'pico', 'nand2tetris', 'admin'],
    },
    {
      id: 'p4',
      name: 'Summer',
      start: '2027-06-01',
      end: '2027-08-31',
      focus: 'Placement review, LeetCode, ship the project.',
      trackIds: ['math-placement', 'leetcode', 'ship', 'admin'],
    },
  ],
};
