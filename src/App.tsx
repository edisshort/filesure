import { useMemo, useState } from 'react';
import { CompanyTimeline } from './components/CompanyTimeline';
import { DataQualityReport } from './components/DataQualityReport';
import { EmptyOrErrorState } from './components/EmptyOrErrorState';
import { ExecutiveSummary } from './components/ExecutiveSummary';
import { FinancialPerformance } from './components/FinancialPerformance';
import { JsonInputModal } from './components/JsonInputModal';
import { Navbar } from './components/Navbar';
import { analyzeFilingsInput } from './engine/analyzer';
import { DATA_PRESETS, DEFAULT_TARANGINI_JSON } from './engine/presets';
import type { DisplayUnit } from './engine/types';

export function App() {
  const [rawJson, setRawJson] = useState<string>(DEFAULT_TARANGINI_JSON);
  const [sourceLabel, setSourceLabel] = useState<string>(DATA_PRESETS[0].label);
  const [unit, setUnit] = useState<DisplayUnit>('lakhs');
  const [adjustUnitError, setAdjustUnitError] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [highlightedFilingId, setHighlightedFilingId] = useState<string | null>(null);

  const story = useMemo(() => analyzeFilingsInput(rawJson), [rawJson]);

  const handleApplyJson = (jsonText: string, label: string) => {
    setRawJson(jsonText);
    setSourceLabel(label);
    setHighlightedFilingId(null);
    setAdjustUnitError(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetToSample = () => {
    handleApplyJson(DEFAULT_TARANGINI_JSON, DATA_PRESETS[0].label);
  };

  const handleJumpToIssues = () => {
    document.getElementById('data-quality')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectFilingId = (id: string) => {
    setHighlightedFilingId(id);
    // Defer scroll slightly so pagination expansion renders first
    requestAnimationFrame(() => {
      document.getElementById(`filing-${id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        unit={unit}
        onUnitChange={setUnit}
        onOpenInput={() => setIsModalOpen(true)}
        activePresetLabel={sourceLabel}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
        {story.status !== 'ok' ? (
          <EmptyOrErrorState
            data={story}
            onResetToSample={handleResetToSample}
            onOpenInput={() => setIsModalOpen(true)}
          />
        ) : (
          <>
            <ExecutiveSummary
              data={story}
              unit={unit}
              adjustUnitError={adjustUnitError}
              onJumpToIssues={handleJumpToIssues}
            />

            <FinancialPerformance
              rows={story.financialYears}
              unit={unit}
              hasUnitError={story.stats.hasUnitError}
              adjustUnitError={adjustUnitError}
              onToggleAdjustUnitError={setAdjustUnitError}
              onSelectFilingId={handleSelectFilingId}
            />

            <DataQualityReport
              issues={story.issues}
              onSelectFilingId={handleSelectFilingId}
            />

            <CompanyTimeline
              timeline={story.timeline}
              unit={unit}
              highlightedFilingId={highlightedFilingId}
            />
          </>
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
          <span>
            <strong className="font-semibold text-slate-700">FileSure</strong> · Corporate Filing Intelligence
          </span>
          <span>
            Source: <strong className="font-medium text-slate-700">{sourceLabel}</strong> · All calculations run locally in your browser.
          </span>
        </div>
      </footer>

      <JsonInputModal
        key={isModalOpen ? 'open' : 'closed'}
        isOpen={isModalOpen}
        currentJson={rawJson}
        onClose={() => setIsModalOpen(false)}
        onApply={handleApplyJson}
      />
    </div>
  );
}

export default App;
