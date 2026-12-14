export const SCHEMA_VERSION = 1;

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function iso(baseMs, offsetMs) {
  return new Date(baseMs + offsetMs).toISOString();
}

export function createSeedData(now = Date.now()) {
  const members = [
    { id: 'm1', name: 'Aarav Mehta', avatarColor: '#C85A32', role: 'CS & Guitar' },
    { id: 'm2', name: 'Diya Nair', avatarColor: '#2F6F5E', role: 'UI Design & French' },
    { id: 'm3', name: 'Kabir Sharma', avatarColor: '#5B4B8A', role: 'Maths & Python' },
    { id: 'm4', name: 'Ananya Iyer', avatarColor: '#B45309', role: 'Writing & Carnatic' },
    { id: 'm5', name: 'Rohan Kulkarni', avatarColor: '#2563EB', role: 'Video & Calisthenics' },
    { id: 'm6', name: 'Meera Krishnan', avatarColor: '#9D174D', role: 'Figma & Data Viz' },
  ];

  const offers = [
    {
      id: 'o1',
      title: 'React Hooks & State Patterns',
      description:
        'Untangle useEffect, custom hooks, and state lifting with real mini-components. Bring a buggy component or start from scratch together.',
      mentorId: 'm1',
      category: 'Programming',
      level: 'Intermediate',
      duration: 60,
      cost: 3,
      seedRatingSum: 14,
      seedRatingCount: 3,
      slots: [
        { id: 's1-1', startTime: iso(now, -2 * HOUR), bookingId: 'SS-PAST01' }, // past booked, m1 can complete
        { id: 's1-2', startTime: iso(now, 6 * HOUR), bookingId: null },
        { id: 's1-3', startTime: iso(now, 1 * DAY + 3 * HOUR), bookingId: null },
        { id: 's1-4', startTime: iso(now, 3 * DAY + 5 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o2',
      title: 'Figma Auto-Layout Clinic',
      description:
        'Build responsive cards, navbars, and forms in Figma without fighting constraints. We will refactor one messy screen into clean components.',
      mentorId: 'm2',
      category: 'Design',
      level: 'Beginner',
      duration: 60,
      cost: 3,
      seedRatingSum: 19,
      seedRatingCount: 4,
      slots: [
        { id: 's2-1', startTime: iso(now, 90 * MIN), bookingId: 'SS-90MIN1' }, // ~90 min from now, booked by m1 (50% refund test)
        { id: 's2-2', startTime: iso(now, 5 * HOUR + 30 * MIN), bookingId: 'SS-5HR001' }, // 5+ hours from now, booked by m1 (full refund test)
        { id: 's2-3', startTime: iso(now, 2 * DAY + 2 * HOUR), bookingId: null },
        { id: 's2-4', startTime: iso(now, -3 * HOUR), bookingId: null }, // past open slot for past-slot error test
      ],
    },
    {
      id: 'o3',
      title: 'Fingerstyle Acoustic Basics',
      description:
        'Learn thumb-independence and clean chord transitions on acoustic guitar. Ideal if you know 4 basic chords and want to play melodies.',
      mentorId: 'm1',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      seedRatingSum: 9,
      seedRatingCount: 2,
      slots: [
        { id: 's3-1', startTime: iso(now, 1 * DAY + 4 * HOUR), bookingId: null },
        { id: 's3-2', startTime: iso(now, 2 * DAY + 6 * HOUR), bookingId: null },
        { id: 's3-3', startTime: iso(now, 4 * DAY + 2 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o4',
      title: 'Linear Algebra Intuition',
      description:
        'See eigenvalues, projections, and matrix transforms visually instead of memorizing formulas. Great prep for ML or graphics coursework.',
      mentorId: 'm3',
      category: 'Maths',
      level: 'Intermediate',
      duration: 60,
      cost: 3,
      seedRatingSum: 15,
      seedRatingCount: 3,
      slots: [
        { id: 's4-1', startTime: iso(now, 5 * HOUR + 45 * MIN), bookingId: null }, // overlaps with s2-2 (5h30m, 60m) for overlap test!
        { id: 's4-2', startTime: iso(now, 8 * HOUR), bookingId: 'SS-TAKEN1' }, // taken by m4
        { id: 's4-3', startTime: iso(now, 2 * DAY + 4 * HOUR), bookingId: null },
        { id: 's4-4', startTime: iso(now, 5 * DAY + 1 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o5',
      title: 'Conversational French Coffee Hour',
      description:
        'Practice everyday spoken French without textbook stiffness—ordering, campus chat, and travel phrases. Friendly corrections as we talk.',
      mentorId: 'm2',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      seedRatingSum: 10,
      seedRatingCount: 2,
      slots: [
        { id: 's5-1', startTime: iso(now, -90 * MIN), bookingId: 'SS-PAST02' }, // past booked, m2 can complete
        { id: 's5-2', startTime: iso(now, 1 * DAY + 7 * HOUR), bookingId: null },
        { id: 's5-3', startTime: iso(now, 3 * DAY + 3 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o6',
      title: 'DaVinci Resolve Cut & Color',
      description:
        'Turn raw phone or camera clips into a crisp 60-second reel with J-cuts and balanced skin tones. We use free Resolve tools only.',
      mentorId: 'm5',
      category: 'Video Editing',
      level: 'Beginner',
      duration: 60,
      cost: 4,
      seedRatingSum: 14,
      seedRatingCount: 3,
      slots: [
        { id: 's6-1', startTime: iso(now, 1 * DAY + 5 * HOUR), bookingId: 'SS-FULL01' },
        { id: 's6-2', startTime: iso(now, 2 * DAY + 5 * HOUR), bookingId: 'SS-FULL02' },
        { id: 's6-3', startTime: iso(now, 3 * DAY + 5 * HOUR), bookingId: 'SS-FULL03' },
      ], // Fully booked offer!
    },
    {
      id: 'o7',
      title: 'Technical Essay & SOP Review',
      description:
        'Tighten your internship cover letter, research statement, or blog draft line by line. You leave with a clear structure and sharper verbs.',
      mentorId: 'm4',
      category: 'Writing',
      level: 'Advanced',
      duration: 30,
      cost: 2,
      seedRatingSum: 15,
      seedRatingCount: 3,
      slots: [
        { id: 's7-1', startTime: iso(now, 10 * HOUR), bookingId: null },
        { id: 's7-2', startTime: iso(now, 2 * DAY + 1 * HOUR), bookingId: null },
        { id: 's7-3', startTime: iso(now, 4 * DAY + 4 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o8',
      title: 'Bodyweight Mobility & Posture',
      description:
        'Undo long desk-study hours with a 30-minute routine for hips, shoulders, and thoracic spine. No equipment needed, just floor space.',
      mentorId: 'm5',
      category: 'Fitness',
      level: 'Beginner',
      duration: 30,
      cost: 1,
      seedRatingSum: 10,
      seedRatingCount: 2,
      slots: [
        { id: 's8-1', startTime: iso(now, 7 * HOUR), bookingId: null },
        { id: 's8-2', startTime: iso(now, 1 * DAY + 8 * HOUR), bookingId: null },
        { id: 's8-3', startTime: iso(now, 3 * DAY + 8 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o9',
      title: 'Python Data Cleaning with Pandas',
      description:
        'Handle missing values, messy CSVs, and group-by aggregations without copy-pasting StackOverflow. Bring your own dataset if you have one.',
      mentorId: 'm3',
      category: 'Programming',
      level: 'Beginner',
      duration: 60,
      cost: 3,
      seedRatingSum: 13,
      seedRatingCount: 3,
      slots: [
        { id: 's9-1', startTime: iso(now, 12 * HOUR), bookingId: null },
        { id: 's9-2', startTime: iso(now, 2 * DAY + 7 * HOUR), bookingId: null },
        { id: 's9-3', startTime: iso(now, 4 * DAY + 6 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o10',
      title: 'Typography & Grid Systems',
      description:
        'Pair display and body fonts and build a modular 8px layout grid that feels intentional. We will critique two live sites together.',
      mentorId: 'm6',
      category: 'Design',
      level: 'Intermediate',
      duration: 60,
      cost: 4,
      seedRatingSum: 18,
      seedRatingCount: 4,
      slots: [
        { id: 's10-1', startTime: iso(now, 14 * HOUR), bookingId: null },
        { id: 's10-2', startTime: iso(now, 3 * DAY + 1 * HOUR), bookingId: null },
        { id: 's10-3', startTime: iso(now, 5 * DAY + 3 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o11',
      title: 'Carnatic Rhythm & Tala Intro',
      description:
        'Understand Adi tala, konnakol syllables, and how to keep steady beat while singing or playing. Open to any musical background.',
      mentorId: 'm4',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      cost: 2,
      seedRatingSum: 9,
      seedRatingCount: 2,
      slots: [
        { id: 's11-1', startTime: iso(now, 1 * DAY + 2 * HOUR), bookingId: null },
        { id: 's11-2', startTime: iso(now, 3 * DAY + 4 * HOUR), bookingId: null },
        { id: 's11-3', startTime: iso(now, 6 * DAY + 2 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o12',
      title: 'Calculus: Integration Tricks',
      description:
        'Master substitution, integration by parts, and spotting symmetry so exam problems take half the time. Includes 5 worked examples.',
      mentorId: 'm3',
      category: 'Maths',
      level: 'Advanced',
      duration: 60,
      cost: 4,
      seedRatingSum: 14,
      seedRatingCount: 3,
      slots: [
        { id: 's12-1', startTime: iso(now, 1 * DAY + 9 * HOUR), bookingId: null },
        { id: 's12-2', startTime: iso(now, 4 * DAY + 5 * HOUR), bookingId: null },
        { id: 's12-3', startTime: iso(now, 6 * DAY + 4 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o13',
      title: 'Hindi Script & Reading Practice',
      description:
        'Read Devanagari signs, short stories, and menus with confidence. We focus on matras, conjuncts, and natural pronunciation.',
      mentorId: 'm4',
      category: 'Languages',
      level: 'Intermediate',
      duration: 30,
      cost: 1,
      seedRatingSum: 8,
      seedRatingCount: 2,
      slots: [
        { id: 's13-1', startTime: iso(now, 2 * DAY + 3 * HOUR), bookingId: null },
        { id: 's13-2', startTime: iso(now, 5 * DAY + 2 * HOUR), bookingId: null },
        { id: 's13-3', startTime: iso(now, 6 * DAY + 6 * HOUR), bookingId: null },
      ],
    },
    {
      id: 'o14',
      title: 'Handstand & Core Foundations',
      description:
        'Safe wall-drills, wrist warmups, and hollow-body holds to build your first 10-second handstand. Tailored to your current strength.',
      mentorId: 'm5',
      category: 'Fitness',
      level: 'Intermediate',
      duration: 30,
      cost: 2,
      seedRatingSum: 9,
      seedRatingCount: 2,
      slots: [
        { id: 's14-1', startTime: iso(now, 1 * DAY + 6 * HOUR), bookingId: null },
        { id: 's14-2', startTime: iso(now, 3 * DAY + 7 * HOUR), bookingId: null },
        { id: 's14-3', startTime: iso(now, 5 * DAY + 5 * HOUR), bookingId: null },
      ],
    },
  ];

  // Seeded bookings
  const bookings = [
    {
      id: 'SS-90MIN1',
      offerId: 'o2',
      slotId: 's2-1',
      learnerId: 'm1',
      status: 'Booked',
      cost: 3,
      rating: null,
      createdAt: iso(now, -4 * HOUR),
    },
    {
      id: 'SS-5HR001',
      offerId: 'o2',
      slotId: 's2-2',
      learnerId: 'm1',
      status: 'Booked',
      cost: 3,
      rating: null,
      createdAt: iso(now, -3 * HOUR),
    },
    {
      id: 'SS-PAST01',
      offerId: 'o1',
      slotId: 's1-1',
      learnerId: 'm3',
      status: 'Booked',
      cost: 3,
      rating: null,
      createdAt: iso(now, -1 * DAY),
    },
    {
      id: 'SS-PAST02',
      offerId: 'o5',
      slotId: 's5-1',
      learnerId: 'm6',
      status: 'Booked',
      cost: 2,
      rating: null,
      createdAt: iso(now, -1 * DAY),
    },
    {
      id: 'SS-TAKEN1',
      offerId: 'o4',
      slotId: 's4-2',
      learnerId: 'm4',
      status: 'Booked',
      cost: 3,
      rating: null,
      createdAt: iso(now, -5 * HOUR),
    },
    {
      id: 'SS-FULL01',
      offerId: 'o6',
      slotId: 's6-1',
      learnerId: 'm2',
      status: 'Booked',
      cost: 4,
      rating: null,
      createdAt: iso(now, -6 * HOUR),
    },
    {
      id: 'SS-FULL02',
      offerId: 'o6',
      slotId: 's6-2',
      learnerId: 'm3',
      status: 'Booked',
      cost: 4,
      rating: null,
      createdAt: iso(now, -5 * HOUR),
    },
    {
      id: 'SS-FULL03',
      offerId: 'o6',
      slotId: 's6-3',
      learnerId: 'm4',
      status: 'Booked',
      cost: 4,
      rating: null,
      createdAt: iso(now, -4 * HOUR),
    },
    {
      id: 'SS-DONE01',
      offerId: 'o1',
      slotId: 's1-done',
      learnerId: 'm2',
      status: 'Completed',
      cost: 3,
      rating: 5,
      createdAt: iso(now, -3 * DAY),
    },
  ];

  // Ledger entries reconciling 1-to-1 with every seeded booking
  const ledger = [
    {
      id: 'LED-90MIN1',
      memberId: 'm1',
      type: 'booking',
      amount: -3,
      bookingId: 'SS-90MIN1',
      offerTitle: 'Figma Auto-Layout Clinic',
      date: iso(now, -4 * HOUR),
    },
    {
      id: 'LED-5HR001',
      memberId: 'm1',
      type: 'booking',
      amount: -3,
      bookingId: 'SS-5HR001',
      offerTitle: 'Figma Auto-Layout Clinic',
      date: iso(now, -3 * HOUR),
    },
    {
      id: 'LED-PAST01',
      memberId: 'm3',
      type: 'booking',
      amount: -3,
      bookingId: 'SS-PAST01',
      offerTitle: 'React Hooks & State Patterns',
      date: iso(now, -1 * DAY),
    },
    {
      id: 'LED-PAST02',
      memberId: 'm6',
      type: 'booking',
      amount: -2,
      bookingId: 'SS-PAST02',
      offerTitle: 'Conversational French Coffee Hour',
      date: iso(now, -1 * DAY),
    },
    {
      id: 'LED-TAKEN1',
      memberId: 'm4',
      type: 'booking',
      amount: -3,
      bookingId: 'SS-TAKEN1',
      offerTitle: 'Linear Algebra Intuition',
      date: iso(now, -5 * HOUR),
    },
    {
      id: 'LED-FULL01',
      memberId: 'm2',
      type: 'booking',
      amount: -4,
      bookingId: 'SS-FULL01',
      offerTitle: 'DaVinci Resolve Cut & Color',
      date: iso(now, -6 * HOUR),
    },
    {
      id: 'LED-FULL02',
      memberId: 'm3',
      type: 'booking',
      amount: -4,
      bookingId: 'SS-FULL02',
      offerTitle: 'DaVinci Resolve Cut & Color',
      date: iso(now, -5 * HOUR),
    },
    {
      id: 'LED-FULL03',
      memberId: 'm4',
      type: 'booking',
      amount: -4,
      bookingId: 'SS-FULL03',
      offerTitle: 'DaVinci Resolve Cut & Color',
      date: iso(now, -4 * HOUR),
    },
    {
      id: 'LED-DONE01-B',
      memberId: 'm2',
      type: 'booking',
      amount: -3,
      bookingId: 'SS-DONE01',
      offerTitle: 'React Hooks & State Patterns',
      date: iso(now, -3 * DAY),
    },
    {
      id: 'LED-DONE01-E',
      memberId: 'm1',
      type: 'earning',
      amount: 3,
      bookingId: 'SS-DONE01',
      offerTitle: 'React Hooks & State Patterns',
      date: iso(now, -2 * DAY),
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    activeMemberId: 'm1',
    members,
    offers,
    bookings,
    ledger,
  };
}
