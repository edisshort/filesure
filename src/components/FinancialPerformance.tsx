import { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Info } from 'lucide-react';
import { formatInr, formatPercent, formatUnitLabel } from '../engine/formatters';
import type { DisplayUnit, FinancialYearRow } from '../engine/types';

interface FinancialPerformanceProps {
  rows: FinancialYearRow[];
  unit: DisplayUnit;
  hasUnitError: boolean;
  adjustUnitError: boolean;
  onToggleAdjustUnitError: (adjust: boolean) => void;
  onSelectFilingId?: (id: string) => void;
}

export function FinancialPerformance({
  rows,
  unit,
  hasUnitError,
  adjustUnitError,
  onToggleAdjustUnitError,
  onSelectFilingId,
}: FinancialPerformanceProps) {
  const [selectedFy, setSelectedFy] = useState<string | null>(null);

  const activeRow = useMemo(() => {
    if (selectedFy) {
      return rows.find((r) => r.financialYear === selectedFy) ?? null;
    }
    // Default to latest non-missing row
    for (let i = rows.length - 1; i >= 0; i--) {
      if (!rows[i].isMissing) return rows[i];
    }
    return rows[0] ?? null;
  }, [rows, selectedFy]);

  if (rows.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-slate-900">
          <BarChart3 className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold">Revenue &amp; Profit Trajectory</h2>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          No financial account filings were found in this dataset to chart revenue and profit.
        </p>
      </section>
    );
  }

  const getRev = (r: FinancialYearRow) =>
    r.isMissing ? null : adjustUnitError && r.hasSuspectedUnitError ? r.adjustedRevenueInr : r.revenueInr;
  const getProf = (r: FinancialYearRow) =>
    r.isMissing ? null : adjustUnitError && r.hasSuspectedUnitError ? r.adjustedProfitInr : r.profitInr;

  // Compute chart scale
  let maxPositive = 0;
  let maxNegative = 0;
  for (const r of rows) {
    const rev = getRev(r);
    const prof = getProf(r);
    if (rev !== null && rev > maxPositive) maxPositive = rev;
    if (prof !== null && prof > maxPositive) maxPositive = prof;
    if (prof !== null && prof < 0 && Math.abs(prof) > maxNegative) {
      maxNegative = Math.abs(prof);
    }
  }
  if (maxPositive === 0) maxPositive = 1;

  // Give comfortable headroom
  const topScale = maxPositive * 1.15;
  const bottomScale = maxNegative > 0 ? Math.max(maxNegative * 1.25, topScale * 0.14) : 0;

  const chartHeight = 250;
  const padTop = 26;
  const padBottom = 34;
  const plotHeight = chartHeight - padTop - padBottom;
  const totalRange = topScale + bottomScale;
  const zeroY = padTop + (topScale / totalRange) * plotHeight;

  const colWidth = 84;
  const padLeft = 16;
  const padRight = 16;
  const svgWidth = Math.max(560, rows.length * colWidth + padLeft + padRight);

  const scaleH = (val: number) => (Math.abs(val) / totalRange) * plotHeight;

  const activeRev = activeRow ? getRev(activeRow) : null;
  const activeProf = activeRow ? getProf(activeRow) : null;
  const activeMargin =
    activeRev !== null && activeRev > 0 && activeProf !== null
      ? (activeProf / activeRev) * 100
      : null;

  return (
    <section
      aria-labelledby="financials-heading"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Header + Unit-Error Toggle */}
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-7">
        <div>
          <h2 id="financials-heading" className="text-lg font-bold tracking-tight text-slate-900">
            Revenue &amp; Profit Trajectory
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            All figures normalized to <span className="font-medium text-slate-700">₹ {unit === 'crores' ? 'Crores' : 'Lakhs'}</span>. Tap or hover any year to inspect.
          </p>
        </div>

        {hasUnitError && (
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <div
              role="group"
              aria-label="Unit error handling mode"
              className="inline-flex rounded-lg border border-amber-200 bg-amber-50/70 p-0.5 text-xs font-medium"
            >
              <button
                type="button"
                onClick={() => onToggleAdjustUnitError(true)}
                className={`rounded-md px-2.5 py-1 transition ${
                  adjustUnitError
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-amber-900 hover:bg-amber-100/70'
                }`}
              >
                Adjusted (Likely Crores)
              </button>
              <button
                type="button"
                onClick={() => onToggleAdjustUnitError(false)}
                className={`rounded-md px-2.5 py-1 transition ${
                  !adjustUnitError
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-amber-900 hover:bg-amber-100/70'
                }`}
              >
                As Filed (Raw)
              </button>
            </div>
            <span className="flex items-center gap-1 text-[11px] text-amber-700">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              FY 2023-24 appears mislabeled in lakhs instead of crores
            </span>
          </div>
        )}
      </div>

      {/* Selected Year Inspector Strip (works cleanly on mobile + desktop) */}
      {activeRow && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-xs sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 font-semibold text-white">
              FY {activeRow.financialYear}
            </span>
            {activeRow.isMissing ? (
              <span className="font-medium text-amber-700">
                No Accounts filing submitted for this year
              </span>
            ) : (
              <>
                <span className="text-slate-600">
                  Revenue:{' '}
                  <strong className="tabular-nums text-slate-900">
                    {formatInr(activeRev, unit)}
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-600">
                  {activeProf !== null && activeProf < 0 ? 'Net Loss' : 'Net Profit'}:{' '}
                  <strong
                    className={`tabular-nums ${
                      activeProf !== null && activeProf < 0
                        ? 'text-rose-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {formatInr(activeProf, unit)}
                  </strong>
                </span>
                {activeMargin !== null && (
                  <>
                    <span className="text-slate-300">|</span>
                    <span className="text-slate-600">
                      Margin:{' '}
                      <strong className="tabular-nums text-slate-900">
                        {formatPercent(activeMargin)}
                      </strong>
                    </span>
                  </>
                )}
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeRow.isRevised && activeRow.supersededFiling && (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                Revised (was {formatInr(activeRow.supersededFiling.revenueInr, unit)} rev)
              </span>
            )}
            {activeRow.hasSuspectedUnitError && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">
                {adjustUnitError
                  ? `Showing ×100 adjusted (filed as ${formatInr(activeRow.revenueInr, unit)})`
                  : 'Showing raw as-filed (suspected 100× unit error)'}
              </span>
            )}
            {activeRow.activeFilingId && onSelectFilingId && (
              <button
                type="button"
                onClick={() => onSelectFilingId(activeRow.activeFilingId!)}
                className="font-mono text-[11px] font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900"
              >
                {activeRow.activeFilingId}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Responsive SVG Bar Chart */}
      <div className="px-3 pt-4 pb-2 sm:px-6">
        <div className="overflow-x-auto pb-2">
          <svg
            viewBox={`0 0 ${svgWidth} ${chartHeight}`}
            className="h-auto w-full min-w-[540px]"
            role="img"
            aria-label="Year-by-year revenue and profit chart"
          >
            <defs>
              <pattern
                id="amberHatch"
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="6" height="6" fill="#FEF3C7" />
                <line x1="0" y1="0" x2="0" y2="6" stroke="#D97706" strokeWidth="2.5" />
              </pattern>
            </defs>

            {/* Horizontal grid lines */}
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const y = zeroY - frac * (zeroY - padTop);
              return (
                <line
                  key={frac}
                  x1={padLeft}
                  x2={svgWidth - padRight}
                  y1={y}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              );
            })}

            {/* Zero Baseline */}
            <line
              x1={padLeft}
              x2={svgWidth - padRight}
              y1={zeroY}
              y2={zeroY}
              stroke="#94A3B8"
              strokeWidth="1.25"
            />

            {rows.map((row, idx) => {
              const xCenter = padLeft + idx * colWidth + colWidth / 2;
              const isSelected = activeRow?.financialYear === row.financialYear;
              const rev = getRev(row);
              const prof = getProf(row);

              const barWidth = 22;
              const gap = 4;

              return (
                <g
                  key={row.financialYear}
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedFy(row.financialYear)}
                  onClick={() => setSelectedFy(row.financialYear)}
                >
                  {/* Hover/Selected Column Backdrop */}
                  <rect
                    x={xCenter - colWidth / 2 + 4}
                    y={padTop - 8}
                    width={colWidth - 8}
                    height={chartHeight - padTop - 4}
                    rx="8"
                    fill={isSelected ? '#EFF6FF' : 'transparent'}
                    className="transition-colors"
                  />

                  {row.isMissing ? (
                    <>
                      {/* Missing Year Dashed Slot */}
                      <rect
                        x={xCenter - 24}
                        y={padTop + 14}
                        width={48}
                        height={Math.max(30, zeroY - padTop - 16)}
                        rx="6"
                        fill="#F8FAFC"
                        stroke="#CBD5E1"
                        strokeDasharray="4 4"
                        strokeWidth="1.5"
                      />
                      <text
                        x={xCenter}
                        y={padTop + (zeroY - padTop) / 2 + 4}
                        textAnchor="middle"
                        className="fill-slate-400 text-[10px] font-medium"
                      >
                        Missing
                      </text>
                    </>
                  ) : (
                    <>
                      {/* Revenue Bar */}
                      {rev !== null && (
                        <>
                          <rect
                            x={xCenter - barWidth - gap / 2}
                            y={zeroY - Math.max(3, scaleH(rev))}
                            width={barWidth}
                            height={Math.max(3, scaleH(rev))}
                            rx="4"
                            fill={
                              row.hasSuspectedUnitError && adjustUnitError
                                ? 'url(#amberHatch)'
                                : row.hasSuspectedUnitError
                                  ? '#F59E0B'
                                  : '#1D4ED8'
                            }
                            stroke={row.hasSuspectedUnitError ? '#D97706' : 'none'}
                            strokeWidth={row.hasSuspectedUnitError ? 1.5 : 0}
                          />
                          {/* Compact value label above bar */}
                          <text
                            x={xCenter - barWidth / 2 - gap / 2}
                            y={zeroY - Math.max(3, scaleH(rev)) - 6}
                            textAnchor="middle"
                            className={`text-[10px] font-semibold tabular-nums ${
                              row.hasSuspectedUnitError ? 'fill-amber-700' : 'fill-slate-700'
                            }`}
                          >
                            {unit === 'crores'
                              ? (rev / 1e7).toFixed(rev >= 1e8 ? 1 : 2)
                              : Math.round(rev / 1e5)}
                          </text>
                        </>
                      )}

                      {/* Profit / Loss Bar */}
                      {prof !== null && (
                        <rect
                          x={xCenter + gap / 2}
                          y={prof >= 0 ? zeroY - Math.max(3, scaleH(prof)) : zeroY}
                          width={barWidth}
                          height={Math.max(3, scaleH(prof))}
                          rx="4"
                          fill={
                            prof < 0
                              ? '#E11D48'
                              : row.hasSuspectedUnitError && adjustUnitError
                                ? '#F59E0B'
                                : '#059669'
                          }
                          opacity={row.hasSuspectedUnitError && adjustUnitError ? 0.75 : 1}
                        />
                      )}

                      {/* Status micro-pill at top */}
                      {row.isRevised && (
                        <text
                          x={xCenter}
                          y={14}
                          textAnchor="middle"
                          className="fill-blue-700 text-[9px] font-semibold"
                        >
                          REVISED
                        </text>
                      )}
                      {row.hasSuspectedUnitError && (
                        <text
                          x={xCenter}
                          y={14}
                          textAnchor="middle"
                          className="fill-amber-700 text-[9px] font-semibold"
                        >
                          {adjustUnitError ? 'EST. CR' : 'UNIT?'}
                        </text>
                      )}
                    </>
                  )}

                  {/* X-Axis FY Label */}
                  <text
                    x={xCenter}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    className={`text-[11px] font-medium tabular-nums ${
                      row.isMissing
                        ? 'fill-slate-400'
                        : isSelected
                          ? 'fill-blue-700 font-semibold'
                          : 'fill-slate-600'
                    }`}
                  >
                    {row.financialYear}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Chart Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-2 pt-3 pb-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-700" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
            Net Profit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" />
            Net Loss
          </span>
          {hasUnitError && (
            <span className="inline-flex items-center gap-1.5">
              <span className="bg-hatched-amber h-2.5 w-2.5 rounded-sm border border-amber-600" />
              Unit-adjusted estimate
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-slate-400 bg-slate-50" />
            Missing filing
          </span>
        </div>
      </div>

      {/* Compact Financial Table */}
      <div className="border-t border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 sm:px-7">FY</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Net Profit</th>
                <th className="hidden px-4 py-3 text-right sm:table-cell">Margin</th>
                <th className="hidden px-4 py-3 md:table-cell">Filed Unit</th>
                <th className="px-5 py-3 sm:px-7">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const rev = getRev(row);
                const prof = getProf(row);
                const margin =
                  rev !== null && rev > 0 && prof !== null ? (prof / rev) * 100 : null;
                const isSelected = activeRow?.financialYear === row.financialYear;

                return (
                  <tr
                    key={row.financialYear}
                    onClick={() => setSelectedFy(row.financialYear)}
                    className={`cursor-pointer transition-colors ${
                      row.isMissing
                        ? 'bg-slate-50/60 text-slate-400'
                        : isSelected
                          ? 'bg-blue-50/40'
                          : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="whitespace-nowrap px-5 py-3 font-medium tabular-nums text-slate-900 sm:px-7">
                      {row.financialYear}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                      {row.isMissing ? '—' : formatInr(rev, unit)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums ${
                        prof !== null && prof < 0
                          ? 'text-rose-600'
                          : prof !== null && prof > 0
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                      }`}
                    >
                      {row.isMissing ? '—' : formatInr(prof, unit)}
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600 sm:table-cell">
                      {row.isMissing ? '—' : formatPercent(margin)}
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-xs text-slate-500 md:table-cell">
                      {row.isMissing ? '—' : formatUnitLabel(row.rawUnit)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs sm:px-7">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {row.isMissing && (
                          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 font-medium text-slate-600">
                            No filing
                          </span>
                        )}
                        {row.isRevised && (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                            Revised
                          </span>
                        )}
                        {row.hasSuspectedUnitError && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">
                            <Info className="h-3 w-3" />
                            {adjustUnitError ? 'Adjusted (Cr)' : 'Unit flag'}
                          </span>
                        )}
                        {!row.isMissing && !row.isRevised && !row.hasSuspectedUnitError && (
                          <span className="text-slate-400">Verified</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
