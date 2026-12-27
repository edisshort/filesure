import { formatCompactInr, formatDateHuman, formatPercent } from './formatters';
import type {
  CompanyStoryResult,
  DataIssue,
  FilingCategory,
  FinancialYearRow,
  LoanSummary,
  NormalizedFiling,
  RawFiling,
  RawFilingsDocument,
  SkippedRecord,
} from './types';

interface ParsedDate {
  iso: string | null;
  timestamp: number | null;
  year: number | null;
  nonStandardFormat: boolean;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1800 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function parseFilingDate(raw: unknown): ParsedDate {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { iso: null, timestamp: null, year: null, nonStandardFormat: false };
  }
  const value = raw.trim();

  // Standard ISO: YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    if (isValidCalendarDate(year, month, day)) {
      return {
        iso: `${y}-${m}-${d}`,
        timestamp: Date.UTC(year, month - 1, day),
        year,
        nonStandardFormat: false,
      };
    }
    return { iso: null, timestamp: null, year: null, nonStandardFormat: true };
  }

  // Indian / Slash / Dash DMY: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return {
        iso: `${year}-${mm}-${dd}`,
        timestamp: Date.UTC(year, month - 1, day),
        year,
        nonStandardFormat: true,
      };
    }
  }

  // Slash YMD: YYYY/MM/DD
  const ymdSlash = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(value);
  if (ymdSlash) {
    const year = Number(ymdSlash[1]);
    const month = Number(ymdSlash[2]);
    const day = Number(ymdSlash[3]);
    if (isValidCalendarDate(year, month, day)) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      return {
        iso: `${year}-${mm}-${dd}`,
        timestamp: Date.UTC(year, month - 1, day),
        year,
        nonStandardFormat: true,
      };
    }
  }

  return { iso: null, timestamp: null, year: null, nonStandardFormat: true };
}

function unitMultiplier(unit: string | null): number | null {
  if (!unit) return null;
  const u = unit.trim().toLowerCase();
  if (u === 'rupees' || u === 'rupee' || u === 'inr') return 1;
  if (u === 'lakhs' || u === 'lakh' || u === 'lac' || u === 'lacs') return 1e5;
  if (u === 'crores' || u === 'crore' || u === 'cr') return 1e7;
  if (u === 'thousands' || u === 'thousand') return 1e3;
  return null;
}

function parseFinancialYearStart(fy: string | null): number | null {
  if (!fy) return null;
  const m = /^(\d{4})\s*-\s*(\d{2,4})$/.exec(fy.trim());
  if (!m) return null;
  return Number(m[1]);
}

function formatFy(startYear: number): string {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

function classifyForm(form: string): FilingCategory {
  const f = form.toLowerCase();
  if (f.includes('account') || f.includes('financial') || f.includes('balance')) return 'financial';
  if (f.includes('director') || f.includes('kmp') || f.includes('ceo')) return 'leadership';
  if (f.includes('share') || f.includes('loan') || f.includes('charge') || f.includes('allotment') || f.includes('debt')) {
    return 'funding';
  }
  if (f.includes('incorporat') || f.includes('annual return') || f.includes('resolution')) return 'governance';
  return 'other';
}

function safeNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return null;
}

function buildFilingSummary(f: Omit<NormalizedFiling, 'headline' | 'detail'>): {
  headline: string;
  detail: string;
} {
  const lower = f.form.toLowerCase();

  if (lower.includes('incorporat')) {
    const dirList =
      f.directors.length > 0
        ? `with ${f.directors.length === 1 ? f.directors[0] : `${f.directors.length} founding directors (${f.directors.slice(0, 3).join(', ')}${f.directors.length > 3 ? ` +${f.directors.length - 3} more` : ''})`}`
        : '';
    const cap = f.capitalInr !== null ? ` and initial capital of ${formatCompactInr(f.capitalInr)}` : '';
    return {
      headline: 'Company Incorporated',
      detail: `Registered ${dirList}${cap}.`.replace(/\s+/g, ' ').trim(),
    };
  }

  if (lower.includes('account')) {
    const fyLabel = f.financialYear ? `FY ${f.financialYear}` : 'Financial';
    const revStr = f.revenueInr !== null ? `Revenue ${formatCompactInr(f.revenueInr)}` : 'Revenue N/A';
    const profStr =
      f.profitInr !== null
        ? `${f.profitInr < 0 ? 'Net loss' : 'Net profit'} ${formatCompactInr(Math.abs(f.profitInr))}`
        : 'Profit N/A';
    const revTag = f.note ? ` (${f.note})` : '';
    return {
      headline: `${fyLabel} Accounts Filed${revTag}`,
      detail: `${revStr} · ${profStr}${f.rawUnit ? ` · Filed in ${f.rawUnit}` : ''}.`,
    };
  }

  if (lower.includes('annual return')) {
    const fyLabel = f.financialYear ? `FY ${f.financialYear} ` : '';
    const sh =
      f.shareholders !== null
        ? `${f.shareholders} shareholder${f.shareholders === 1 ? '' : 's'} on record.`
        : 'Annual compliance return submitted.';
    return {
      headline: `${fyLabel}Annual Return`,
      detail: sh,
    };
  }

  if (lower.includes('share allotment')) {
    const raised = f.raisedInr !== null ? `Raised ${formatCompactInr(f.raisedInr)}` : 'Issued equity shares';
    const count = f.shares !== null ? ` by allotting ${f.shares.toLocaleString('en-IN')} shares` : '';
    return {
      headline: `Equity Funding — ${f.raisedInr !== null ? formatCompactInr(f.raisedInr) : 'Share Allotment'}`,
      detail: `${raised}${count}.`,
    };
  }

  if (lower.includes('loan registered')) {
    const amt = f.loanAmountInr !== null ? formatCompactInr(f.loanAmountInr) : 'Loan';
    const lender = f.lender ? ` from ${f.lender}` : '';
    return {
      headline: `Loan Registered — ${amt}`,
      detail: `Registered debt facility of ${amt}${lender}.`,
    };
  }

  if (lower.includes('loan repaid')) {
    const amt = f.loanAmountInr !== null ? formatCompactInr(f.loanAmountInr) : 'Loan';
    const lender = f.lender ? ` to ${f.lender}` : '';
    return {
      headline: `Loan Repaid — ${amt}`,
      detail: `Recorded satisfaction/repayment of ${amt}${lender}.`,
    };
  }

  if (lower.includes('director left')) {
    return {
      headline: `Director Stepped Down — ${f.personName || 'Unnamed'}`,
      detail: `${f.personName || 'A director'} ceased to be a director of the company.`,
    };
  }

  if (lower.includes('director joined')) {
    return {
      headline: `New Director Appointed — ${f.personName || 'Unnamed'}`,
      detail: `${f.personName || 'A new director'} joined the board of directors.`,
    };
  }

  return {
    headline: f.form,
    detail: f.note || 'Corporate filing recorded.',
  };
}

function emptyResult(companyName: string, note: string | null = null): CompanyStoryResult {
  return {
    status: 'empty',
    companyName,
    note,
    incorporationDate: null,
    initialCapitalInr: null,
    totalEquityRaisedInr: 0,
    currentDirectors: [],
    formerDirectors: [],
    latestShareholders: null,
    loans: [],
    financialYears: [],
    timeline: [],
    duplicatesRemoved: [],
    skippedRecords: [],
    issues: [],
    narrative: {
      headline: 'No filings available yet',
      summary: 'This dataset does not contain any corporate filings to build a company story.',
      keyTakeaways: [],
    },
    stats: {
      totalRawFilings: 0,
      validFilings: 0,
      yearsCovered: 0,
      missingYearsCount: 0,
      hasUnitError: false,
      hasOutOfOrder: false,
    },
  };
}

function errorResult(errorMessage: string, errorDetail?: string): CompanyStoryResult {
  return {
    ...emptyResult('Unreadable Input'),
    status: 'error',
    errorMessage,
    errorDetail,
  };
}

export function analyzeFilingsInput(input: string | RawFilingsDocument): CompanyStoryResult {
  let doc: RawFilingsDocument;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return emptyResult('No Company Loaded');
    }
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return errorResult(
          'Expected a JSON object at the root.',
          'The input should look like { "company": "Company Name", "filings": [ ... ] }.'
        );
      }
      doc = parsed as RawFilingsDocument;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Syntax error while parsing JSON.';
      return errorResult('Invalid JSON syntax', msg);
    }
  } else if (input && typeof input === 'object' && !Array.isArray(input)) {
    doc = input;
  } else {
    return errorResult('Invalid input format', 'Provide a JSON object containing a "filings" array.');
  }

  const companyName =
    typeof doc.company === 'string' && doc.company.trim()
      ? doc.company.trim()
      : 'Unnamed Company';
  const note = typeof doc.note === 'string' && doc.note.trim() ? doc.note.trim() : null;

  if (doc.filings === undefined) {
    return errorResult(
      'Missing "filings" array',
      'The JSON object does not contain a "filings" field.'
    );
  }

  if (!Array.isArray(doc.filings)) {
    return errorResult(
      '"filings" must be an array',
      `Received ${typeof doc.filings} instead of a list of filing objects.`
    );
  }

  if (doc.filings.length === 0) {
    return emptyResult(companyName, note);
  }

  const skippedRecords: SkippedRecord[] = [];
  const parsedFilings: NormalizedFiling[] = [];
  const issues: DataIssue[] = [];

  // 1. Validate & normalize each raw filing
  doc.filings.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      skippedRecords.push({
        index: idx,
        reason: 'Entry is not a valid JSON object.',
        raw: rawItem,
      });
      return;
    }

    const r = rawItem as RawFiling;
    if (typeof r.form !== 'string' || !r.form.trim()) {
      skippedRecords.push({
        index: idx,
        reason: 'Missing required "form" field.',
        raw: rawItem,
      });
      return;
    }

    const form = r.form.trim();
    const id = typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `ROW-${idx + 1}`;
    const filedRaw = typeof r.filed === 'string' ? r.filed.trim() : '';
    const parsedDate = parseFilingDate(r.filed);
    const flags: string[] = [];

    if (!parsedDate.iso) {
      flags.push('Invalid or missing filing date');
    } else if (parsedDate.nonStandardFormat) {
      flags.push(`Non-standard date format ("${filedRaw}")`);
    }

    const rawUnit = typeof r.unit === 'string' && r.unit.trim() ? r.unit.trim().toLowerCase() : null;
    let revenueInr: number | null = null;
    let profitInr: number | null = null;

    if (form.toLowerCase().includes('account')) {
      const revRaw = safeNumber(r.revenue);
      const profRaw = safeNumber(r.profit);
      const mult = unitMultiplier(rawUnit);

      if (r.revenue !== undefined && revRaw === null) {
        skippedRecords.push({
          index: idx,
          reason: `Accounts filing ${id} has non-numeric revenue (${JSON.stringify(r.revenue)}).`,
          raw: rawItem,
        });
        return;
      }
      if (r.profit !== undefined && profRaw === null) {
        skippedRecords.push({
          index: idx,
          reason: `Accounts filing ${id} has non-numeric profit (${JSON.stringify(r.profit)}).`,
          raw: rawItem,
        });
        return;
      }

      if (mult !== null) {
        revenueInr = revRaw !== null ? revRaw * mult : null;
        profitInr = profRaw !== null ? profRaw * mult : null;
      } else if (revRaw !== null || profRaw !== null) {
        // Fallback if unit missing/unknown
        revenueInr = revRaw;
        profitInr = profRaw;
        flags.push(rawUnit ? `Unknown unit "${rawUnit}"` : 'Missing currency unit');
      }
    }

    const directors = Array.isArray(r.directors)
      ? r.directors.filter((d): d is string => typeof d === 'string' && d.trim().length > 0).map((d) => d.trim())
      : [];

    const base: Omit<NormalizedFiling, 'headline' | 'detail'> = {
      key: `${id}-${idx}`,
      id,
      form,
      category: classifyForm(form),
      filedRaw,
      filedDate: parsedDate.iso,
      filedTimestamp: parsedDate.timestamp,
      filedYear: parsedDate.year,
      dateFormatIssue: parsedDate.nonStandardFormat,
      financialYear: typeof r.financial_year === 'string' && r.financial_year.trim() ? r.financial_year.trim() : null,
      rawUnit,
      revenueInr,
      profitInr,
      capitalInr: safeNumber(r.capital_inr),
      raisedInr: safeNumber(r.raised_inr),
      shares: safeNumber(r.shares),
      shareholders: safeNumber(r.shareholders),
      lender: typeof r.lender === 'string' && r.lender.trim() ? r.lender.trim() : null,
      loanAmountInr: safeNumber(r.amount_inr),
      directors,
      personName: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : null,
      note: typeof r.note === 'string' && r.note.trim() ? r.note.trim() : null,
      status: 'active',
      flags,
      rawIndex: idx,
      raw: r as Record<string, unknown>,
    };

    const { headline, detail } = buildFilingSummary(base);
    parsedFilings.push({ ...base, headline, detail });
  });

  if (skippedRecords.length > 0) {
    issues.push({
      id: 'issue-invalid-records',
      severity: 'warning',
      category: 'invalid_record',
      title: `${skippedRecords.length} malformed filing${skippedRecords.length === 1 ? '' : 's'} skipped`,
      summary: `Some entries in the input could not be parsed cleanly (${skippedRecords
        .slice(0, 3)
        .map((s) => `row #${s.index + 1}: ${s.reason}`)
        .join('; ')}).`,
      howHandled: 'Skipped malformed rows so the rest of the company story renders accurately without crashing.',
      affectedFilingIds: [],
    });
  }

  if (parsedFilings.length === 0) {
    return errorResult(
      'No valid filings found',
      `All ${doc.filings.length} entries in "filings" were invalid or missing required fields.`
    );
  }

  // 2. Flag non-standard date formats (before deduplication so we capture the raw date issue)
  const nonStandardDateFilings = parsedFilings.filter((f) => f.dateFormatIssue && f.filedDate !== null);
  const invalidDateFilings = parsedFilings.filter((f) => f.filedDate === null);

  if (nonStandardDateFilings.length > 0) {
    const sample = nonStandardDateFilings[0];
    issues.push({
      id: 'issue-date-format',
      severity: 'info',
      category: 'date_format',
      title: `Non-standard date format in ${nonStandardDateFilings.length} filing${nonStandardDateFilings.length === 1 ? '' : 's'}`,
      summary: `Filing ${sample.id} uses "${sample.filedRaw}" (DD/MM/YYYY) instead of ISO YYYY-MM-DD used across other records.`,
      howHandled: 'Normalized all dates to ISO YYYY-MM-DD internally before deduplicating and sorting the timeline.',
      affectedFilingIds: Array.from(new Set(nonStandardDateFilings.map((f) => f.id))),
    });
  }

  if (invalidDateFilings.length > 0) {
    issues.push({
      id: 'issue-invalid-dates',
      severity: 'warning',
      category: 'date_format',
      title: `${invalidDateFilings.length} filing${invalidDateFilings.length === 1 ? '' : 's'} missing a valid date`,
      summary: `Could not parse the filing date for ${invalidDateFilings.map((f) => f.id).join(', ')}.`,
      howHandled: 'Kept these records visible at the end of the timeline with an "Unknown date" marker.',
      affectedFilingIds: invalidDateFilings.map((f) => f.id),
    });
  }

  // 3. Deduplicate exact duplicates (same id + form + normalized date + core figures)
  const dedupMap = new Map<string, NormalizedFiling>();
  const duplicatesRemoved: NormalizedFiling[] = [];

  for (const f of parsedFilings) {
    const sig = [
      f.id,
      f.form.toLowerCase(),
      f.filedDate ?? f.filedRaw,
      f.financialYear ?? '',
      f.revenueInr ?? '',
      f.profitInr ?? '',
      f.loanAmountInr ?? '',
      f.raisedInr ?? '',
      f.personName ?? '',
    ].join('|');

    const existing = dedupMap.get(sig);
    if (!existing) {
      dedupMap.set(sig, f);
    } else {
      // Prefer the entry with clean ISO date format
      if (existing.dateFormatIssue && !f.dateFormatIssue) {
        duplicatesRemoved.push(existing);
        dedupMap.set(sig, {
          ...f,
          flags: Array.from(new Set([...f.flags, 'Duplicate entry removed'])),
        });
      } else {
        duplicatesRemoved.push(f);
        existing.flags = Array.from(new Set([...existing.flags, 'Duplicate entry removed']));
      }
    }
  }

  const activeFilings = Array.from(dedupMap.values());

  if (duplicatesRemoved.length > 0) {
    const dupIds = Array.from(new Set(duplicatesRemoved.map((d) => d.id)));
    issues.push({
      id: 'issue-duplicates',
      severity: 'warning',
      category: 'duplicate',
      title: `Duplicate filing${duplicatesRemoved.length === 1 ? '' : 's'} detected (${dupIds.join(', ')})`,
      summary: `Filing ${dupIds.join(', ')} appeared twice with identical financial figures and dates (one formatted as DD/MM/YYYY and one as YYYY-MM-DD).`,
      howHandled: 'Collapsed exact duplicates into a single record (keeping the ISO-dated entry) so revenue, profit, and timeline counts are never double-counted.',
      affectedFilingIds: dupIds,
      financialYear: duplicatesRemoved[0].financialYear ?? undefined,
    });
  }

  // 4. Detect out-of-order entries in raw file sequence
  const inRawOrder = [...activeFilings].sort((a, b) => a.rawIndex - b.rawIndex);
  const outOfOrderIds: string[] = [];
  let maxSeenTs = -Infinity;
  for (const f of inRawOrder) {
    if (f.filedTimestamp !== null) {
      if (f.filedTimestamp < maxSeenTs) {
        outOfOrderIds.push(f.id);
      } else {
        maxSeenTs = f.filedTimestamp;
      }
    }
  }
  const hasOutOfOrder = outOfOrderIds.length > 0;
  if (hasOutOfOrder) {
    issues.push({
      id: 'issue-out-of-order',
      severity: 'info',
      category: 'ordering',
      title: 'Filings were out of chronological order',
      summary: `Records ${outOfOrderIds.join(', ')} appeared after later-dated filings in the raw JSON array.`,
      howHandled: 'Sorted the company timeline strictly by normalized filing date so the story reads in true chronological order.',
      affectedFilingIds: outOfOrderIds,
    });
  }

  // 5. Sort chronologically for timeline & corporate state tracking
  const timeline = [...activeFilings].sort((a, b) => {
    if (a.filedTimestamp === null && b.filedTimestamp === null) return a.rawIndex - b.rawIndex;
    if (a.filedTimestamp === null) return 1;
    if (b.filedTimestamp === null) return -1;
    if (a.filedTimestamp !== b.filedTimestamp) return a.filedTimestamp - b.filedTimestamp;
    return a.rawIndex - b.rawIndex;
  });

  // 6. Corporate metadata: Incorporation, Directors, Capital, Equity, Shareholders
  let incorporationDate: string | null = null;
  let incorporationTs: number | null = null;
  let initialCapitalInr: number | null = null;
  let totalEquityRaisedInr = 0;
  const directorSet = new Set<string>();
  const formerDirectorSet = new Set<string>();
  let latestShareholders: number | null = null;

  const annualReturnByFy = new Map<string, NormalizedFiling>();

  for (const f of timeline) {
    const lower = f.form.toLowerCase();
    if (lower.includes('incorporat')) {
      if (!incorporationDate) {
        incorporationDate = f.filedDate;
        incorporationTs = f.filedTimestamp;
      }
      if (f.capitalInr !== null && initialCapitalInr === null) {
        initialCapitalInr = f.capitalInr;
      }
      f.directors.forEach((d) => directorSet.add(d));
    } else if (lower.includes('director joined') && f.personName) {
      directorSet.add(f.personName);
      formerDirectorSet.delete(f.personName);
    } else if (lower.includes('director left') && f.personName) {
      directorSet.delete(f.personName);
      formerDirectorSet.add(f.personName);
    } else if (lower.includes('share allotment') && f.raisedInr !== null) {
      totalEquityRaisedInr += f.raisedInr;
    } else if (lower.includes('annual return')) {
      if (f.shareholders !== null) {
        latestShareholders = f.shareholders;
      }
      if (f.financialYear) {
        annualReturnByFy.set(f.financialYear, f);
      }
    }
  }

  // Check if any filing predates incorporation
  if (incorporationTs !== null) {
    const preIncorp = timeline.filter(
      (f) =>
        !f.form.toLowerCase().includes('incorporat') &&
        f.filedTimestamp !== null &&
        f.filedTimestamp < incorporationTs!
    );
    if (preIncorp.length > 0) {
      preIncorp.forEach((f) => {
        f.status = 'anomalous';
        f.flags.push('Dated before company incorporation');
      });
      issues.push({
        id: 'issue-pre-incorporation',
        severity: 'critical',
        category: 'date_paradox',
        title: 'Filing dated before company incorporation',
        summary: `${preIncorp.map((f) => `${f.id} (${formatDateHuman(f.filedDate)})`).join(', ')} is dated earlier than incorporation (${formatDateHuman(incorporationDate)}).`,
        howHandled: 'Flagged as a date paradox in the timeline without altering the source date.',
        affectedFilingIds: preIncorp.map((f) => f.id),
      });
    }
  }

  // 7. Loan matching & impossible date paradox detection
  const loanRegistrations = timeline.filter((f) => f.form.toLowerCase().includes('loan registered'));
  const loanRepayments = timeline.filter((f) => f.form.toLowerCase().includes('loan repaid'));
  const loans: LoanSummary[] = [];
  const usedRepayments = new Set<string>();

  for (const reg of loanRegistrations) {
    const match = loanRepayments.find(
      (rep) =>
        !usedRepayments.has(rep.key) &&
        (rep.lender ?? '').toLowerCase() === (reg.lender ?? '').toLowerCase() &&
        rep.loanAmountInr === reg.loanAmountInr
    );

    if (match) {
      usedRepayments.add(match.key);
      const isImpossible =
        reg.filedTimestamp !== null &&
        match.filedTimestamp !== null &&
        match.filedTimestamp < reg.filedTimestamp;

      let conflictReason: string | null = null;
      if (isImpossible) {
        match.status = 'anomalous';
        match.flags.push('Repayment date precedes loan registration');

        // Look at neighbors in raw array to provide helpful forensic context
        const prevNeighbor = inRawOrder.find((x) => x.rawIndex === match.rawIndex - 1);
        const nextNeighbor = inRawOrder.find((x) => x.rawIndex === match.rawIndex + 1);
        const neighborHint =
          prevNeighbor?.filedDate && nextNeighbor?.filedDate
            ? ` Notably, its filing ID (${match.id}) sits between ${prevNeighbor.id} (${formatDateHuman(prevNeighbor.filedDate)}) and ${nextNeighbor.id} (${formatDateHuman(nextNeighbor.filedDate)}), suggesting a likely year typo in the filing date.`
            : '';

        conflictReason = `Recorded as repaid on ${formatDateHuman(match.filedDate)}, which is before the loan was registered on ${formatDateHuman(reg.filedDate)}.${neighborHint}`;

        issues.push({
          id: `issue-loan-paradox-${match.id}`,
          severity: 'critical',
          category: 'date_paradox',
          title: `Loan repaid before it was registered (${match.id})`,
          summary: `The ${formatCompactInr(reg.loanAmountInr)} ${reg.lender || ''} loan was registered on ${formatDateHuman(reg.filedDate)} (${reg.id}), but its repayment (${match.id}) is dated ${formatDateHuman(match.filedDate)} — earlier than registration.${neighborHint}`,
          howHandled: 'Preserved the original date as filed rather than guessing a replacement date, and marked the loan status as "Needs Verification".',
          affectedFilingIds: [reg.id, match.id],
        });
      }

      loans.push({
        lender: reg.lender || 'Lender',
        amountInr: reg.loanAmountInr ?? 0,
        registeredDate: reg.filedDate,
        registeredFilingId: reg.id,
        repaidDate: match.filedDate,
        repaidFilingId: match.id,
        status: isImpossible ? 'date_conflict' : 'repaid',
        conflictReason,
      });
    } else {
      loans.push({
        lender: reg.lender || 'Lender',
        amountInr: reg.loanAmountInr ?? 0,
        registeredDate: reg.filedDate,
        registeredFilingId: reg.id,
        repaidDate: null,
        repaidFilingId: null,
        status: 'active',
        conflictReason: null,
      });
    }
  }

  // Unmatched repayments
  for (const rep of loanRepayments) {
    if (!usedRepayments.has(rep.key)) {
      loans.push({
        lender: rep.lender || 'Lender',
        amountInr: rep.loanAmountInr ?? 0,
        registeredDate: null,
        registeredFilingId: null,
        repaidDate: rep.filedDate,
        repaidFilingId: rep.id,
        status: 'repaid',
        conflictReason: null,
      });
    }
  }

  // 8. Financial years: revisions, missing years, mixed units, suspected unit errors
  const accountsFilings = timeline.filter(
    (f) => f.form.toLowerCase().includes('account') && f.financialYear !== null
  );

  const accountsByFy = new Map<string, NormalizedFiling[]>();
  for (const f of accountsFilings) {
    const fy = f.financialYear!;
    const list = accountsByFy.get(fy) ?? [];
    list.push(f);
    accountsByFy.set(fy, list);
  }

  const fyStartYears: number[] = [];
  for (const fy of accountsByFy.keys()) {
    const sy = parseFinancialYearStart(fy);
    if (sy !== null) fyStartYears.push(sy);
  }

  const financialYears: FinancialYearRow[] = [];
  const distinctUnits = new Set<string>();

  if (fyStartYears.length > 0) {
    const minStart = Math.min(...fyStartYears);
    const maxStart = Math.max(...fyStartYears);

    for (let y = minStart; y <= maxStart; y++) {
      const fy = formatFy(y);
      const list = accountsByFy.get(fy);
      const ar = annualReturnByFy.get(fy);

      if (!list || list.length === 0) {
        financialYears.push({
          financialYear: fy,
          startYear: y,
          isMissing: true,
          activeFilingId: null,
          filedDate: null,
          rawUnit: null,
          revenueInr: null,
          profitInr: null,
          adjustedRevenueInr: null,
          adjustedProfitInr: null,
          hasSuspectedUnitError: false,
          suspectedUnitNote: null,
          isRevised: false,
          supersededFiling: null,
          shareholders: ar?.shareholders ?? null,
          annualReturnMissing: !ar,
        });
        continue;
      }

      // Resolve revisions: prefer explicit "revised" note, then latest date
      const sorted = [...list].sort((a, b) => {
        const aRev = (a.note ?? '').toLowerCase().includes('revised') ? 1 : 0;
        const bRev = (b.note ?? '').toLowerCase().includes('revised') ? 1 : 0;
        if (aRev !== bRev) return bRev - aRev;
        return (b.filedTimestamp ?? 0) - (a.filedTimestamp ?? 0);
      });

      const active = sorted[0];
      const superseded = sorted.length > 1 ? sorted[1] : null;
      const isRevised = sorted.length > 1 || (active.note ?? '').toLowerCase().includes('revised');

      if (active.rawUnit) {
        distinctUnits.add(active.rawUnit);
      }

      if (superseded) {
        superseded.status = 'superseded';
        superseded.flags.push(`Superseded by revised filing ${active.id}`);
        active.flags.push(`Revised filing (supersedes ${superseded.id})`);

        const revDiff =
          active.revenueInr !== null && superseded.revenueInr !== null
            ? active.revenueInr - superseded.revenueInr
            : null;
        const profDiff =
          active.profitInr !== null && superseded.profitInr !== null
            ? active.profitInr - superseded.profitInr
            : null;

        issues.push({
          id: `issue-revised-${fy}`,
          severity: 'warning',
          category: 'revision',
          title: `Revised accounts for FY ${fy} (${superseded.id} → ${active.id})`,
          summary: `Two Accounts filings exist for FY ${fy}. ${active.id} (filed ${formatDateHuman(active.filedDate)}) revised revenue from ${formatCompactInr(superseded.revenueInr)} to ${formatCompactInr(active.revenueInr)}${revDiff !== null ? ` (${revDiff >= 0 ? '+' : ''}${formatCompactInr(revDiff)})` : ''} and profit from ${formatCompactInr(superseded.profitInr)} to ${formatCompactInr(active.profitInr)}${profDiff !== null ? ` (${profDiff >= 0 ? '+' : ''}${formatCompactInr(profDiff)})` : ''}.`,
          howHandled: `Used the revised figures from ${active.id} in all charts and KPIs, and marked ${superseded.id} as superseded in the timeline.`,
          affectedFilingIds: [superseded.id, active.id],
          financialYear: fy,
        });
      }

      financialYears.push({
        financialYear: fy,
        startYear: y,
        isMissing: false,
        activeFilingId: active.id,
        filedDate: active.filedDate,
        rawUnit: active.rawUnit,
        revenueInr: active.revenueInr,
        profitInr: active.profitInr,
        adjustedRevenueInr: active.revenueInr,
        adjustedProfitInr: active.profitInr,
        hasSuspectedUnitError: false,
        suspectedUnitNote: null,
        isRevised,
        supersededFiling:
          superseded && superseded.revenueInr !== null && superseded.profitInr !== null
            ? {
                id: superseded.id,
                filedDate: superseded.filedDate,
                revenueInr: superseded.revenueInr,
                profitInr: superseded.profitInr,
              }
            : null,
        shareholders: ar?.shareholders ?? null,
        annualReturnMissing: !ar,
      });
    }
  }

  // Flag missing financial years
  const missingYears = financialYears.filter((r) => r.isMissing);
  if (missingYears.length > 0) {
    issues.push({
      id: 'issue-missing-fy',
      severity: 'warning',
      category: 'missing_data',
      title: `Missing financial accounts for ${missingYears.map((m) => `FY ${m.financialYear}`).join(', ')}`,
      summary: `No Accounts filing was found for ${missingYears.map((m) => `FY ${m.financialYear}`).join(', ')}.`,
      howHandled: 'Rendered an explicit gap on the revenue/profit chart and table instead of connecting across the missing year.',
      affectedFilingIds: [],
      financialYear: missingYears[0].financialYear,
    });
  }

  // Flag mixed units across years
  if (distinctUnits.size > 1) {
    const unitList = Array.from(distinctUnits).join(', ');
    issues.push({
      id: 'issue-mixed-units',
      severity: 'info',
      category: 'mixed_units',
      title: `Mixed currency units across years (${unitList})`,
      summary: `Accounts filings switch between ${unitList} across different financial years, making raw numbers misleading if compared directly.`,
      howHandled: 'Converted every filing into base Indian Rupees (INR) and provided a single Lakhs / Crores toggle across the entire page.',
      affectedFilingIds: financialYears
        .filter((r) => !r.isMissing && r.activeFilingId)
        .map((r) => r.activeFilingId!),
    });
  }

  // 9. Detect suspected unit mislabeling (e.g. lakhs labeled instead of crores = 100x off)
  let hasUnitError = false;
  for (let i = 0; i < financialYears.length; i++) {
    const row = financialYears[i];
    if (row.isMissing || row.revenueInr === null || row.revenueInr <= 0) continue;

    // Find nearest non-missing previous and next rows
    let prev: FinancialYearRow | null = null;
    for (let p = i - 1; p >= 0; p--) {
      if (!financialYears[p].isMissing && (financialYears[p].revenueInr ?? 0) > 0) {
        prev = financialYears[p];
        break;
      }
    }
    let next: FinancialYearRow | null = null;
    for (let n = i + 1; n < financialYears.length; n++) {
      if (!financialYears[n].isMissing && (financialYears[n].revenueInr ?? 0) > 0) {
        next = financialYears[n];
        break;
      }
    }

    if (prev && next && prev.revenueInr && next.revenueInr) {
      const isSharpDrop =
        row.revenueInr < prev.revenueInr * 0.15 && row.revenueInr < next.revenueInr * 0.15;

      if (isSharpDrop && row.rawUnit === 'lakhs') {
        const scaled100 = row.revenueInr * 100; // if actually crores
        const minNeighbor = Math.min(prev.revenueInr, next.revenueInr);
        const maxNeighbor = Math.max(prev.revenueInr, next.revenueInr);

        if (scaled100 >= minNeighbor * 0.4 && scaled100 <= maxNeighbor * 2.5) {
          hasUnitError = true;
          row.hasSuspectedUnitError = true;
          row.adjustedRevenueInr = scaled100;
          row.adjustedProfitInr = row.profitInr !== null ? row.profitInr * 100 : null;

          const margin =
            row.profitInr !== null ? formatPercent((row.profitInr / row.revenueInr) * 100) : null;

          row.suspectedUnitNote = `Filed as ${formatCompactInr(row.revenueInr)} ("lakhs"), which is a ~99% drop between FY ${prev.financialYear} (${formatCompactInr(prev.revenueInr)}) and FY ${next.financialYear} (${formatCompactInr(next.revenueInr)}). Likely mislabeled as lakhs instead of crores (${formatCompactInr(scaled100)}).`;

          // Annotate the timeline filing too
          const tf = timeline.find((t) => t.id === row.activeFilingId);
          if (tf) {
            tf.status = 'anomalous';
            tf.flags.push('Suspected unit error: labeled "lakhs" instead of "crores"');
          }

          issues.push({
            id: `issue-unit-error-${row.financialYear}`,
            severity: 'critical',
            category: 'unit_error',
            title: `Suspected unit error in FY ${row.financialYear} (${row.activeFilingId})`,
            summary: `FY ${row.financialYear} is labeled "lakhs" (${formatCompactInr(row.revenueInr)} revenue, ${formatCompactInr(row.profitInr)} profit), sitting directly between FY ${prev.financialYear} (${formatCompactInr(prev.revenueInr)}) and FY ${next.financialYear} (${formatCompactInr(next.revenueInr)}). If the true unit is "crores" (${formatCompactInr(scaled100)} revenue, ${formatCompactInr(row.adjustedProfitInr)} profit${margin ? `, ${margin} margin` : ''}), it fits the multi-year trajectory smoothly.`,
            howHandled: 'Flagged prominently on the chart and table with an interactive toggle to switch between "Adjusted (Crores)" and "As Filed (Lakhs)".',
            affectedFilingIds: row.activeFilingId ? [row.activeFilingId] : [],
            financialYear: row.financialYear,
          });
        }
      }
    }
  }

  // Note incomplete Annual Returns if some exist and others are missing
  if (annualReturnByFy.size > 0 && financialYears.length > annualReturnByFy.size) {
    const missingArYears = financialYears
      .filter((r) => r.annualReturnMissing)
      .map((r) => r.financialYear);
    if (missingArYears.length > 0) {
      issues.push({
        id: 'issue-missing-ar',
        severity: 'info',
        category: 'missing_data',
        title: `Annual returns absent for ${missingArYears.length} financial year${missingArYears.length === 1 ? '' : 's'}`,
        summary: `Annual return filings (shareholder counts) are present for ${annualReturnByFy.size} of ${financialYears.length} years; none are recorded for FY ${missingArYears.slice(0, 4).join(', ')}${missingArYears.length > 4 ? ` +${missingArYears.length - 4} more` : ''}.`,
        howHandled: 'Displayed the latest verified shareholder count on record without assuming counts for unfiled years.',
        affectedFilingIds: [],
      });
    }
  }

  // Sort issues by severity: critical -> warning -> info
  const severityRank = { critical: 0, warning: 1, info: 2 };
  issues.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  // 10. Build dynamic plain-English executive narrative
  const validFyRows = financialYears.filter((r) => !r.isMissing && r.revenueInr !== null);
  const firstFy = validFyRows[0] ?? null;
  const latestFy = validFyRows[validFyRows.length - 1] ?? null;

  const narrativeParts: string[] = [];
  if (incorporationDate) {
    narrativeParts.push(
      `Incorporated on ${formatDateHuman(incorporationDate)}${initialCapitalInr ? ` with ${formatCompactInr(initialCapitalInr)} initial capital` : ''}.`
    );
  }
  if (totalEquityRaisedInr > 0) {
    narrativeParts.push(`Raised ${formatCompactInr(totalEquityRaisedInr)} through equity share allotments.`);
  }
  if (firstFy && latestFy && firstFy !== latestFy && firstFy.revenueInr && latestFy.revenueInr) {
    const mult = latestFy.revenueInr / firstFy.revenueInr;
    const growthPhrase =
      mult >= 1.5
        ? `grew ${mult.toFixed(1)}× from ${formatCompactInr(firstFy.revenueInr)} in FY ${firstFy.financialYear} to ${formatCompactInr(latestFy.revenueInr)} in FY ${latestFy.financialYear}`
        : `moved from ${formatCompactInr(firstFy.revenueInr)} in FY ${firstFy.financialYear} to ${formatCompactInr(latestFy.revenueInr)} in FY ${latestFy.financialYear}`;
    const profStatus =
      latestFy.profitInr !== null
        ? latestFy.profitInr >= 0
          ? `, generating ${formatCompactInr(latestFy.profitInr)} in net profit (${formatPercent((latestFy.profitInr / latestFy.revenueInr) * 100)} margin)`
          : `, posting a net loss of ${formatCompactInr(Math.abs(latestFy.profitInr))}`
        : '';
    narrativeParts.push(`Annual revenue ${growthPhrase}${profStatus}.`);
  } else if (latestFy && latestFy.revenueInr !== null) {
    narrativeParts.push(
      `Latest reported revenue is ${formatCompactInr(latestFy.revenueInr)} (FY ${latestFy.financialYear}).`
    );
  }

  const lossYears = validFyRows.filter((r) => (r.profitInr ?? 0) < 0);
  if (lossYears.length > 0 && latestFy && (latestFy.profitInr ?? 0) > 0) {
    narrativeParts.push(
      `Turned profitable after posting losses in ${lossYears.map((l) => `FY ${l.financialYear}`).join(' & ')}.`
    );
  }

  const keyTakeaways: string[] = [];
  if (latestFy && latestFy.revenueInr !== null && latestFy.profitInr !== null) {
    keyTakeaways.push(
      `Latest FY ${latestFy.financialYear}: ${formatCompactInr(latestFy.revenueInr)} revenue, ${formatCompactInr(latestFy.profitInr)} net ${latestFy.profitInr >= 0 ? 'profit' : 'loss'}.`
    );
  }
  if (directorSet.size > 0) {
    const dirs = Array.from(directorSet);
    keyTakeaways.push(
      `Active board: ${dirs.slice(0, 3).join(', ')}${dirs.length > 3 ? ` +${dirs.length - 3} more` : ''}${formerDirectorSet.size > 0 ? ` (${formerDirectorSet.size} former director${formerDirectorSet.size === 1 ? '' : 's'})` : ''}.`
    );
  }
  if (issues.length > 0) {
    const critCount = issues.filter((i) => i.severity === 'critical').length;
    keyTakeaways.push(
      `${issues.length} data quality issue${issues.length === 1 ? '' : 's'} detected${critCount > 0 ? ` (${critCount} critical requiring verification)` : ''}.`
    );
  }

  const headline =
    firstFy && latestFy && firstFy !== latestFy && firstFy.revenueInr && latestFy.revenueInr && latestFy.revenueInr > firstFy.revenueInr
      ? `Scaled ${(latestFy.revenueInr / firstFy.revenueInr).toFixed(0)}× from ${formatCompactInr(firstFy.revenueInr)} to ${formatCompactInr(latestFy.revenueInr)} revenue across ${financialYears.length} financial years`
      : `${companyName} — ${timeline.length} verified filing${timeline.length === 1 ? '' : 's'} analyzed`;

  return {
    status: 'ok',
    companyName,
    note,
    incorporationDate,
    initialCapitalInr,
    totalEquityRaisedInr,
    currentDirectors: Array.from(directorSet),
    formerDirectors: Array.from(formerDirectorSet),
    latestShareholders,
    loans,
    financialYears,
    timeline,
    duplicatesRemoved,
    skippedRecords,
    issues,
    narrative: {
      headline,
      summary: narrativeParts.join(' ') || `Analyzed ${timeline.length} corporate filings for ${companyName}.`,
      keyTakeaways,
    },
    stats: {
      totalRawFilings: doc.filings.length,
      validFilings: timeline.length,
      yearsCovered: financialYears.length,
      missingYearsCount: missingYears.length,
      hasUnitError,
      hasOutOfOrder,
    },
  };
}
