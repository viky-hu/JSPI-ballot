export type ElectionStatus = "draft" | "open" | "closed";

export type VoteChoice = "agree" | "disagree" | "abstain";

export interface Candidate {
  id: string;
  name: string;
  note?: string;
}

export interface SecondCandidate {
  id: string;
  name: string;
  group: string;
}

export interface SecondBallotConfig {
  id: string;
  title: string;
  ballotTitle: string;
  maxApprovals: number;
  maxPerGroup: number;
  groupLabel: string;
  rules: string[];
  candidates: SecondCandidate[];
}

export interface BallotConfig {
  title: string;
  subtitle: string;
  ballotTitle: string;
  year: number;
  candidates: Candidate[];
  maxApprovals: number;
  rules: string[];
  secondBallot: SecondBallotConfig;
}

export interface PublicState {
  ok: true;
  title: string;
  subtitle: string;
  ballotTitle: string;
  secondBallotTitle: string;
  year: number;
  status: ElectionStatus;
  round: number;
  openedAt: string | null;
  closedAt: string | null;
  submitted: number;
  codeCount: number;
  expectedVoters: number;
  voteUrls: string[];
  serverTime: string;
}

export interface CandidateResult {
  id: string;
  name: string;
  note?: string;
  agree: number;
  disagree: number;
  abstain: number;
  rate: number;
}

export interface SecondCandidateResult {
  id: string;
  name: string;
  group: string;
  agree: number;
  disagree: number;
  abstain: number;
  rate: number;
}

export interface WriteInResult {
  name: string;
  agree: number;
}

export interface ScreenState extends PublicState {
  validBallots?: number;
  invalidBallots?: number;
  turnout?: number;
  results?: CandidateResult[];
  writeIns?: WriteInResult[];
  secondResults?: SecondCandidateResult[];
  secondWriteIns?: WriteInResult[];
  secondSubmitted?: number;
  secondValidBallots?: number;
  secondInvalidBallots?: number;
}

export interface AdminState {
  ok: true;
  title: string;
  subtitle: string;
  ballotTitle: string;
  year: number;
  status: ElectionStatus;
  round: number;
  createdAt: string;
  openedAt: string | null;
  closedAt: string | null;
  expectedVoters: number;
  maxApprovals: number;
  candidates: Candidate[];
  rules: string[];
  totalCodes: number;
  usedCodes: number;
  unusedCodes: number;
  submitted: number;
  validBallots: number;
  invalidBallots: number;
  turnout: number;
  results: CandidateResult[];
  writeIns: WriteInResult[];
  secondBallot: SecondBallotConfig;
  secondSubmitted: number;
  secondValidBallots: number;
  secondInvalidBallots: number;
  secondResults: SecondCandidateResult[];
  secondWriteIns: WriteInResult[];
  voteUrls: string[];
  updatedAt: string;
}

export interface VoteCheckResponse {
  ok: true;
  ballot: BallotConfig;
}

export interface VoteSubmitPayload {
  code: string;
  submissionId: string;
  votes: Record<string, VoteChoice>;
  writeIns: string[];
  secondVotes: Record<string, VoteChoice>;
  secondWriteIns: string[];
}

export interface VoteSubmitResponse {
  ok: true;
  alreadyRecorded?: boolean;
}

export interface GenerateCodesResponse {
  ok: true;
  count: number;
  codes: string[];
}

export interface ResetInfo {
  archiveFile: string;
  archivedAt: string;
  previous: {
    round: number;
    status: ElectionStatus;
    submitted: number;
    totalCodes: number;
    usedCodes: number;
  };
}

export interface ResetResponse extends AdminState {
  resetInfo?: ResetInfo;
}

export interface AdminSessionResponse {
  ok: true;
  authenticated: boolean;
}

export interface ApiErrorPayload {
  ok: false;
  code?: string;
  message?: string;
}
