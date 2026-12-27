import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Landmark,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatDateHuman, formatInr, formatPercent } from '../engine/formatters';
import type { CompanyStoryResult, DisplayUnit, FinancialYearRow } from '../engine/types';

interface ExecutiveSummaryProps {
  data: CompanyStoryResult;
  unit: DisplayUnit;
  adjustUnitError: boolean;
  onJumpToIssues: () => void;
}

export function ExecutiveSummary({
  data,
  unit,
  adjustUnitError,
  onJumpToIssues,
}: ExecutiveSummaryProps) {
  const [showAllDirectors, setShowAllDirectors] = useState(false);

  const validRows = data.financialYears.filter((r) => !r.isMissing && r.revenueInr !== null);
  const latestFy = validRows[validRows.length - 1] ?? null;
  const prevFy = validRows.length >= 2 ? validRows[validRows.length - 2] : null;

  const getRev = (r: FinancialYearRow | null) =>
    !r ? null : adjustUnitError && r.hasSuspectedUnitError ? r.adjustedRevenueInr : r.revenueInr;
  const getProf = (r: FinancialYearRow | null) =>
    !r ? null : adjustUnitError && r.hasSuspectedUnitError ? r.adjustedProfitInr : r.profitInr;

  const latestRev = getRev(latestFy);
  const prevRev = getRev(prevFy);
  const latestProf = getProf(latestFy);

  const yoyGrowth =
    latestRev !== null && prevRev !== null && prevRev > 0
      ? ((latestRev - prevRev) / prevRev) * 100
      : null;

  const latestMargin =
    latestRev !== null && latestRev > 0 && latestProf !== null
      ? (latestProf / latestRev) * 100
      : null;

  const criticalCount = data.issues.filter((i) => i.severity === 'critical').length;
  const conflictLoan = data.loans.find((l) => l.status === 'date_conflict');

  const visibleDirectors = showAllDirectors
    ? data.currentDirectors
    : data.currentDirectors.slice(0, 3);
  const hiddenDirectorCount = Math.max(0, data.currentDirectors.length - 3);

  return (
    <section aria-labelledby="company-heading" className="space-y-5">
      {/* Main Company Header Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700">
              <Building2 className="h-3.5 w-3.5" />
              MCA Filing Story
            </span>
            {data.incorporationDate && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Incorporated {formatDateHuman(data.incorporationDate)}
              </span>
            )}
            <span className="text-slate-300">•</span>
            <span>{data.stats.validFilings} filings analyzed</span>
            {data.note && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-slate-500">
                {data.note}
              </span>
            )}
          </div>

          <h1
            id="company-heading"
            className="mt-3 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            {data.companyName}
          </h1>

          {/* 60-Second Story Callout */}
          <div className="mt-4 rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50/70 via-white to-slate-50/60 p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              The Story in 60 Seconds
            </div>
            <p className="mt-1.5 text-base font-semibold text-slate-900 sm:text-lg">
              {data.narrative.headline}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {data.narrative.summary}
            </p>
          </div>
        </div>

        {/* 4-Card KPI Strip */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {/* KPI 1: Latest Revenue */}
          <div className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Latest Revenue</span>
              <TrendingUp className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="tabular-nums text-2xl font-bold text-slate-900">
                {formatInr(latestRev, unit)}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              {latestFy && <span className="text-slate-500">FY {latestFy.financialYear}</span>}
              {yoyGrowth !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium tabular-nums ${
                    yoyGrowth >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {yoyGrowth >= 0 ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {formatPercent(yoyGrowth, true)} YoY
                </span>
              )}
            </div>
          </div>

          {/* KPI 2: Latest Profit */}
          <div className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Latest Net Profit</span>
              <span
                className={`h-2 w-2 rounded-full ${
                  latestProf === null
                    ? 'bg-slate-300'
                    : latestProf >= 0
                      ? 'bg-emerald-500'
                      : 'bg-rose-500'
                }`}
              />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`tabular-nums text-2xl font-bold ${
                  latestProf !== null && latestProf < 0 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {formatInr(latestProf, unit)}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              {latestFy && <span className="text-slate-500">FY {latestFy.financialYear}</span>}
              {latestMargin !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 font-medium tabular-nums ${
                    latestMargin >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {formatPercent(latestMargin)} margin
                </span>
              )}
            </div>
          </div>

          {/* KPI 3: Capital & Debt */}
          <div className="p-5 sm:border-t sm:border-slate-100 lg:border-t-0">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Capital &amp; Debt</span>
              <Landmark className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {data.totalEquityRaisedInr > 0
                ? formatInr(data.totalEquityRaisedInr, unit)
                : formatInr(data.initialCapitalInr, unit)}
            </div>
            <div className="mt-1.5 space-y-1 text-xs text-slate-500">
              <div>
                {data.totalEquityRaisedInr > 0 ? 'Equity raised' : 'Initial capital'}
                {data.initialCapitalInr !== null && data.totalEquityRaisedInr > 0
                  ? ` · Start cap ${formatInr(data.initialCapitalInr, unit)}`
                  : ''}
              </div>
              {conflictLoan ? (
                <button
                  type="button"
                  onClick={onJumpToIssues}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800 hover:bg-amber-100"
                >
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Loan date conflict ({formatInr(conflictLoan.amountInr, unit)})
                </button>
              ) : data.loans.length > 0 ? (
                <div className="text-slate-600">
                  {data.loans.length} loan {data.loans.length === 1 ? 'facility' : 'facilities'} recorded
                </div>
              ) : null}
            </div>
          </div>

          {/* KPI 4: Board & Data Health */}
          <div className="p-5 sm:border-t sm:border-slate-100 lg:border-t-0">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Board &amp; Data Health</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-sm font-semibold text-slate-900">
              {data.currentDirectors.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {visibleDirectors.map((dir) => (
                    <span
                      key={dir}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800"
                    >
                      {dir}
                    </span>
                  ))}
                  {hiddenDirectorCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllDirectors((v) => !v)}
                      className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                    >
                      {showAllDirectors ? 'Show less' : `+${hiddenDirectorCount} more`}
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-slate-400">No directors listed</span>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              {data.latestShareholders !== null && (
                <span className="text-slate-500">
                  {data.latestShareholders} shareholders
                </span>
              )}
              {data.issues.length > 0 ? (
                <button
                  type="button"
                  onClick={onJumpToIssues}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold transition ${
                    criticalCount > 0
                      ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  <AlertTriangle className="h-3 w-3" />
                  {data.issues.length} data issue{data.issues.length === 1 ? '' : 's'} ↓
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Clean records
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
