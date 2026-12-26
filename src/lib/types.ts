export type DeskId = 'D' | 'B';

export type SlipType = 'slate' | 'safest4' | 'medium' | 'mega' | 'joint_mid_mega' | 'ht_x_7' | 'first7' | 'correct-score';

export type SlipStatus = 'Landed' | 'Lost' | 'Superseded' | 'Replaced' | 'Unsettled';

export type Outcome = 'won' | 'lost' | 'void' | 'pending' | 'unverified';

export type Leg = {
  fixture: string;
  competition: string | null;
  market: string | null;
  odds: number | null;
  score: string | null;
  scoreNote: string | null;
  scoreKind?: 'ft' | 'ht';
  outcome: Outcome;
  source: string | null;
  kickoff: string | null;
};

export type Slip = {
  id: string;
  date: string;
  desk: DeskId;
  type: SlipType;
  label: string;
  code: string | null;
  totalOdds: number | null;
  target: string | null;
  note: string | null;
  won: number;
  lost: number;
  void: number;
  pending: number;
  unverified: number;
  strikeRate: number | null;
  countsInTotal: boolean;
  status: SlipStatus;
  legs: Leg[];
};

export type Rejection = {
  fixture: string;
  competition: string | null;
  kickoff: string | null;
  seatScore: number | null;
  reason: string;
};

export type Day = {
  date: string;
  desk: DeskId;
  won: number;
  lost: number;
  void: number;
  settled: number;
  strikeRate: number | null;
  auditedAt: string | null;
  notes: string[];
  rejections: Rejection[];
};

export type Lesson = {
  id: string;
  date: string;
  desk: DeskId;
  text: string;
};

export type DeskTotals = {
  id: DeskId;
  name: string;
  role: string;
  won: number;
  lost: number;
  void: number;
  settled: number;
  strikeRate: number | null;
  days: number;
  from: string | null;
  to: string | null;
  slips: number;
};

export type HockeyLeg = {
  sport: string | null;
  competition: string | null;
  fixture: string;
  startUk: string | null;
  market: string | null;
  selection: string | null;
  odds: number | null;
  tier: string | null;
  confidence: string | null;
};

export type HockeyAcca = {
  id: string;
  key: string;
  name: string;
  code: string;
  totalOdds: number | null;
  legs: HockeyLeg[];
  excluded: string[];
};

export type HockeyDay = {
  date: string;
  dayLabel: string;
  generatedAt: string | null;
  sourceBot: string;
  bookingSite: string | null;
  notes: string | null;
  accas: HockeyAcca[];
};

export type Ledger = {
  desks: Record<DeskId, DeskTotals>;
  days: Day[];
  slips: Slip[];
  lessons: Lesson[];
  basketballHockey: HockeyDay[];
};
