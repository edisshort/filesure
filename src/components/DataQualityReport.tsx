import { AlertOctagon, AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { DataIssue } from '../engine/types';

interface DataQualityReportProps {
  issues: DataIssue[];
  onSelectFilingId: (id: string) => void;
}

const SEVERITY_STYLES = {
  critical: {
    border: 'border-l-rose-500',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    label: 'Needs Verification',
    Icon: AlertOctagon,
    iconColor: 'text-rose-600',
  },
  warning: {
    border: 'border-l-amber-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    label: 'Data Warning',
    Icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  info: {
    border: 'border-l-blue-500',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    label: 'Auto-Normalized',
    Icon: Info,
    iconColor: 'text-blue-600',
  },
} as const;

export function DataQualityReport({ issues, onSelectFilingId }: DataQualityReportProps) {
  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;

  return (
    <section
      id="data-quality"
      aria-labelledby="data-quality-heading"
      className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            <h2
              id="data-quality-heading"
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              Data Quality &amp; Audit Notes
            </h2>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Problems hidden in the raw filings, and exactly how this page handled each one.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
          {criticalCount > 0 && (
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-700">
              {criticalCount} Critical
            </span>
          )}
          {warningCount > 0 && (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-800">
              {warningCount} Warning{warningCount === 1 ? '' : 's'}
            </span>
          )}
          {infoCount > 0 && (
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-blue-700">
              {infoCount} Cleaned
            </span>
          )}
          {issues.length === 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              No issues found
            </span>
          )}
        </div>
      </div>

      {issues.length === 0 ? (
        <div className="px-5 py-8 text-center sm:px-7">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
          <p className="mt-2 text-sm font-medium text-slate-800">
            All filings passed consistency, date, and unit checks.
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            No duplicates, missing financial years, date conflicts, or unit errors were detected.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {issues.map((issue) => {
            const style = SEVERITY_STYLES[issue.severity];
            const Icon = style.Icon;
            return (
              <article
                key={issue.id}
                className={`border-l-4 ${style.border} px-5 py-4 transition-colors hover:bg-slate-50/60 sm:px-7`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
                    <h3 className="text-sm font-semibold text-slate-900">{issue.title}</h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${style.badge}`}
                  >
                    {style.label}
                  </span>
                </div>

                <p className="mt-2 pl-6.5 text-sm leading-relaxed text-slate-600">
                  {issue.summary}
                </p>

                <div className="mt-2.5 ml-0 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 sm:ml-6">
                  <span className="font-semibold text-slate-900">How we handled it: </span>
                  {issue.howHandled}
                </div>

                {issue.affectedFilingIds.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-0 text-xs sm:pl-6">
                    <span className="text-slate-400">Filings:</span>
                    {issue.affectedFilingIds.slice(0, 8).map((fid) => (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => onSelectFilingId(fid)}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        {fid}
                      </button>
                    ))}
                    {issue.affectedFilingIds.length > 8 && (
                      <span className="text-slate-400">
                        +{issue.affectedFilingIds.length - 8} more
                      </span>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
