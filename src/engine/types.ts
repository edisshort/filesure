export type DisplayUnit = 'lakhs' | 'crores';

export type FilingCategory =
  | 'financial'
  | 'leadership'
  | 'funding'
  | 'governance'
  | 'other';

export type IssueSeverity = 'critical' | 'warning' | 'info';

export type IssueCategory =
  | 'unit_error'
  | 'date_paradox'
  | 'missing_data'
  | 'duplicate'
  | 'revision'
  | 'mixed_units'
  | 'date_format'
  | 'ordering'
  | 'invalid_record';

export interface RawFiling {
  id?: string;
  form?: string;
  filed?: string;
  financial_year?: string | null;
  unit?: string;
  revenue?: number;
  profit?: number;
  directors?: string[];
  capital_inr?: number;
  shareholders?: number;
  shares?: number;
  raised_inr?: number;
  lender?: string;
  amount_inr?: number;
  name?: string;
  note?: string;
  [key: string]: unknown;
}

export interface RawFilingsDocument {
  note?: string;
  company?: string;
  filings?: unknown[];
}

export interface NormalizedFiling {
  key: string;
  id: string;
  form: string;
  category: FilingCategory;
  filedRaw: string;
  filedDate: string | null; // ISO YYYY-MM-DD
  filedTimestamp: number | null;
  filedYear: number | null;
  dateFormatIssue: boolean;
  financialYear: string | null;
  rawUnit: string | null;
  revenueInr: number | null;
  profitInr: number | null;
  capitalInr: number | null;
  raisedInr: number | null;
  shares: number | null;
  shareholders: number | null;
  lender: string | null;
  loanAmountInr: number | null;
  directors: string[];
  personName: string | null;
  note: string | null;
  status: 'active' | 'superseded' | 'anomalous';
  headline: string;
  detail: string;
  flags: string[];
  rawIndex: number;
  raw: Record<string, unknown>;
}

export interface FinancialYearRow {
  financialYear: string;
  startYear: number;
  isMissing: boolean;
  activeFilingId: string | null;
  filedDate: string | null;
  rawUnit: string | null;
  revenueInr: number | null;
  profitInr: number | null;
  adjustedRevenueInr: number | null;
  adjustedProfitInr: number | null;
  hasSuspectedUnitError: boolean;
  suspectedUnitNote: string | null;
  isRevised: boolean;
  supersededFiling: {
    id: string;
    filedDate: string | null;
    revenueInr: number;
    profitInr: number;
  } | null;
  shareholders: number | null;
  annualReturnMissing: boolean;
}

export interface LoanSummary {
  lender: string;
  amountInr: number;
  registeredDate: string | null;
  registeredFilingId: string | null;
  repaidDate: string | null;
  repaidFilingId: string | null;
  status: 'active' | 'repaid' | 'date_conflict';
  conflictReason: string | null;
}

export interface DataIssue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  title: string;
  summary: string;
  howHandled: string;
  affectedFilingIds: string[];
  financialYear?: string;
}

export interface SkippedRecord {
  index: number;
  reason: string;
  raw: unknown;
}

export interface CompanyStoryResult {
  status: 'ok' | 'empty' | 'error';
  errorMessage?: string;
  errorDetail?: string;
  companyName: string;
  note: string | null;
  incorporationDate: string | null;
  initialCapitalInr: number | null;
  totalEquityRaisedInr: number;
  currentDirectors: string[];
  formerDirectors: string[];
  latestShareholders: number | null;
  loans: LoanSummary[];
  financialYears: FinancialYearRow[];
  timeline: NormalizedFiling[];
  duplicatesRemoved: NormalizedFiling[];
  skippedRecords: SkippedRecord[];
  issues: DataIssue[];
  narrative: {
    headline: string;
    summary: string;
    keyTakeaways: string[];
  };
  stats: {
    totalRawFilings: number;
    validFilings: number;
    yearsCovered: number;
    missingYearsCount: number;
    hasUnitError: boolean;
    hasOutOfOrder: boolean;
  };
}
