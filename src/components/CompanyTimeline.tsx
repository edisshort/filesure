import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronUp,
  Code2,
  FileText,
  Landmark,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatDateHuman, formatInr } from '../engine/formatters';
import type { DisplayUnit, FilingCategory, NormalizedFiling } from '../engine/types';

interface CompanyTimelineProps {
  timeline: NormalizedFiling[];
  unit: DisplayUnit;
  highlightedFilingId: string | null;
}

type FilterOption = 'all' | FilingCategory | 'flagged';

const PAGE_SIZE = 25;

const CATEGORY_META: Record<
  FilingCategory,
  { label: string; dot: string; badge: string; Icon: typeof FileText }
> = {
  financial: {
    label: 'Financials',
    dot: 'bg-blue-600',
    badge: 'bg-blue-50 text-blue-700',
    Icon: TrendingUp,
  },
  leadership: {
    label: 'Leadership',
    dot: 'bg-violet-600',
    badge: 'bg-violet-50 text-violet-700',
    Icon: Users,
  },
  funding: {
    label: 'Funding & Debt',
    dot: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700',
    Icon: Landmark,
  },
  governance: {
    label: 'Governance',
    dot: 'bg-slate-600',
    badge: 'bg-slate-100 text-slate-700',
    Icon: Building2,
  },
  other: {
    label: 'Other',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-600',
    Icon: FileText,
  },
};

export function CompanyTimeline({
  timeline,
  unit,
  highlightedFilingId,
}: CompanyTimelineProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expandedJsonKeys, setExpandedJsonKeys] = useState<Record<string, boolean>>({});

  const flaggedCount = useMemo(
    () => timeline.filter((f) => f.flags.length > 0 || f.status !== 'active').length,
    [timeline]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return timeline.filter((f) => {
      if (filter === 'flagged') {
        if (f.flags.length === 0 && f.status === 'active') return false;
      } else if (filter !== 'all' && f.category !== filter) {
        return false;
      }

      if (!q) return true;
      return (
        f.id.toLowerCase().includes(q) ||
        f.form.toLowerCase().includes(q) ||
        f.headline.toLowerCase().includes(q) ||
        f.detail.toLowerCase().includes(q) ||
        (f.financialYear ?? '').toLowerCase().includes(q) ||
        (f.personName ?? '').toLowerCase().includes(q) ||
        (f.lender ?? '').toLowerCase().includes(q)
      );
    });
  }, [timeline, filter, search]);

  // If a highlighted filing is beyond current page size, expand automatically
  const effectiveVisibleCount = useMemo(() => {
    if (!highlightedFilingId) return visibleCount;
    const idx = filtered.findIndex((f) => f.id === highlightedFilingId);
    if (idx >= visibleCount) return idx + 5;
    return visibleCount;
  }, [filtered, highlightedFilingId, visibleCount]);

  const visibleItems = filtered.slice(0, effectiveVisibleCount);
  const remainingCount = Math.max(0, filtered.length - visibleItems.length);

  // Group by calendar year
  const groupedByYear = useMemo(() => {
    const groups: { yearLabel: string; items: NormalizedFiling[] }[] = [];
    for (const item of visibleItems) {
      const yearLabel = item.filedYear ? String(item.filedYear) : 'Unknown Date';
      const last = groups[groups.length - 1];
      if (last && last.yearLabel === yearLabel) {
        last.items.push(item);
      } else {
        groups.push({ yearLabel, items: [item] });
      }
    }
    return groups;
  }, [visibleItems]);

  const toggleJson = (key: string) => {
    setExpandedJsonKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filterButtons: { id: FilterOption; label: string }[] = [
    { id: 'all', label: `All (${timeline.length})` },
    { id: 'financial', label: 'Financials' },
    { id: 'funding', label: 'Funding & Debt' },
    { id: 'leadership', label: 'Leadership' },
    { id: 'governance', label: 'Governance' },
    ...(flaggedCount > 0 ? [{ id: 'flagged' as const, label: `Flagged (${flaggedCount})` }] : []),
  ];

  return (
    <section
      id="timeline"
      aria-labelledby="timeline-heading"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Header + Filters */}
      <div className="space-y-4 border-b border-slate-100 px-5 py-5 sm:px-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="timeline-heading"
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              Year-by-Year Company Timeline
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Every filing sorted chronologically, translated into plain English.
            </p>
          </div>

          {/* Search input for quick lookup / very long datasets */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search ID, director, FY..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setFilter(btn.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filter === btn.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline Body */}
      <div className="px-5 py-6 sm:px-7">
        {groupedByYear.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No filings match your current filter or search query.
          </div>
        ) : (
          <div className="space-y-8">
            {groupedByYear.map((group) => (
              <div key={group.yearLabel} className="relative">
                {/* Year Sticky Pill */}
                <div className="mb-3 flex items-center gap-3">
                  <span className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-1 text-xs font-bold tracking-wide text-white tabular-nums">
                    {group.yearLabel}
                  </span>
                  <div className="h-px flex-1 bg-slate-100" />
                </div>

                {/* Events in this year */}
                <div className="relative ml-2.5 space-y-3 border-l-2 border-slate-200 pl-5 sm:ml-3 sm:pl-6">
                  {group.items.map((item) => {
                    const meta = CATEGORY_META[item.category];
                    const isHighlighted = highlightedFilingId === item.id;
                    const isJsonOpen = Boolean(expandedJsonKeys[item.key]);

                    return (
                      <article
                        key={item.key}
                        id={`filing-${item.id}`}
                        className={`relative scroll-mt-24 rounded-xl border p-4 transition-all ${
                          isHighlighted
                            ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20'
                            : item.status === 'anomalous'
                              ? 'border-amber-200 bg-amber-50/30'
                              : item.status === 'superseded'
                                ? 'border-slate-200 bg-slate-50/70 opacity-80'
                                : 'border-slate-200/90 bg-white hover:border-slate-300'
                        }`}
                      >
                        {/* Timeline node dot */}
                        <span
                          className={`absolute top-5 -left-[27px] h-3 w-3 rounded-full ring-4 ring-white sm:-left-[31px] ${
                            item.status === 'anomalous'
                              ? 'bg-amber-500'
                              : item.status === 'superseded'
                                ? 'bg-slate-400'
                                : meta.dot
                          }`}
                        />

                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-medium text-slate-500 tabular-nums">
                                {formatDateHuman(item.filedDate, item.filedRaw)}
                              </span>
                              <span className="font-mono text-[11px] font-medium text-slate-400">
                                {item.id}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
                              >
                                {item.form}
                              </span>
                              {item.status === 'superseded' && (
                                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                  Superseded
                                </span>
                              )}
                              {item.status === 'anomalous' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                                  <AlertTriangle className="h-3 w-3" />
                                  Flagged
                                </span>
                              )}
                            </div>

                            <h3
                              className={`mt-1.5 text-sm font-semibold sm:text-base ${
                                item.status === 'superseded'
                                  ? 'text-slate-600 line-through decoration-slate-400'
                                  : 'text-slate-900'
                              }`}
                            >
                              {item.headline}
                            </h3>

                            <p className="mt-1 text-sm text-slate-600">
                              {item.category === 'financial' && item.revenueInr !== null ? (
                                <>
                                  Revenue{' '}
                                  <strong className="tabular-nums text-slate-900">
                                    {formatInr(item.revenueInr, unit)}
                                  </strong>
                                  {' · '}
                                  {item.profitInr !== null && item.profitInr < 0
                                    ? 'Net loss '
                                    : 'Net profit '}
                                  <strong
                                    className={`tabular-nums ${
                                      item.profitInr !== null && item.profitInr < 0
                                        ? 'text-rose-600'
                                        : 'text-emerald-700'
                                    }`}
                                  >
                                    {formatInr(item.profitInr, unit)}
                                  </strong>
                                  {item.rawUnit ? ` (filed in ${item.rawUnit})` : ''}
                                </>
                              ) : (
                                item.detail
                              )}
                            </p>

                            {/* Inline Data Flags */}
                            {item.flags.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {item.flags.map((flag, fi) => (
                                  <span
                                    key={fi}
                                    className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900"
                                  >
                                    <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" />
                                    {flag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Raw JSON Toggle */}
                          <button
                            type="button"
                            onClick={() => toggleJson(item.key)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Code2 className="h-3.5 w-3.5" />
                            <span>Raw</span>
                            {isJsonOpen ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                        </div>

                        {isJsonOpen && (
                          <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100">
                            {JSON.stringify(item.raw, null, 2)}
                          </pre>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Load More Pagination for Very Long Datasets */}
        {remainingCount > 0 && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Show more filings ({remainingCount} remaining)
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
