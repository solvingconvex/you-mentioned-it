export type Word = { text: string; lift: number; at?: number };
export type TimedWord = { text: string; start: number; end: number };
export type Clip = { file: string; start: number; end: number };
export type HuntIds = { interactionId: string; environmentId: string };
export type Progress = { type: 'search' | 'read' | 'code' | 'check' | 'retry'; text: string };

export type Claim = { id: string; claim: string; url: string };
export type Proof = Claim & { sentence: string; confirmed: boolean };

export type Found = {
  possible_today: boolean;
  match: 'exact' | 'closest';
  kind: 'go' | 'send' | 'book' | 'make';
  headline: string;
  where?: { name: string; address: string; maps_query: string; phone?: string };
  closes_at?: string;
  price?: string;
  if_not_today?: string;
  claims: Claim[];
};

export type Wish = {
  id: string;
  who: string;
  theirWords: string;
  thing: string;
  clues: string[];
  words?: Word[];
  clip?: Clip;
  status: 'hunting' | 'today' | 'waiting' | 'given';
  hunt?: HuntIds & { triggerId?: string; tries: number; lookedAt: string };
  trail?: Progress[];
  ruledOut?: string[];
  answer?: Found & { proof: Proof[]; callFirst: boolean };
  reaction?: { file: string; seconds: number; at: string };
  createdAt: string;
  sample?: boolean;
};

export type NewWish = Pick<Wish, 'who' | 'theirWords' | 'thing' | 'clues' | 'words' | 'clip'>;

export type HuntStep =
  | Progress
  | { type: 'done'; wish: Wish }
  | { type: 'error'; text: string };

export type Moment = {
  quote: string;
  start: number;
  end: number;
  thing: string;
  clues: string[];
  voice: string;
  lift: number;
};

export type VoiceNote = { file: string; words: TimedWord[]; moments: Moment[] };
export type LiveToken = { token: string; model: string; sample?: boolean };
