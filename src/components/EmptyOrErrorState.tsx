import { AlertOctagon, FileJson2, Inbox, RotateCcw } from 'lucide-react';
import type { CompanyStoryResult } from '../engine/types';

interface EmptyOrErrorStateProps {
  data: CompanyStoryResult;
  onResetToSample: () => void;
  onOpenInput: () => void;
}

export function EmptyOrErrorState({
  data,
  onResetToSample,
  onOpenInput,
}: EmptyOrErrorStateProps) {
  const isError = data.status === 'error';

  return (
    <section className="mx-auto max-w-2xl py-8">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
            isError ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'
          }`}
        >
          {isError ? <AlertOctagon className="h-6 w-6" /> : <Inbox className="h-6 w-6" />}
        </div>

        <h1 className="mt-4 text-xl font-bold text-slate-900">
          {isError
            ? data.errorMessage || 'Unable to read filings JSON'
            : `No filings found for ${data.companyName}`}
        </h1>

        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          {isError
            ? data.errorDetail ||
              'Please check that the JSON is valid and contains a "filings" array.'
            : 'This company record currently has an empty filings list. Load a JSON file with MCA filings to generate its financial story and timeline.'}
        </p>

        {/* Helpful expected schema snippet */}
        <div className="mx-auto mt-6 max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Expected JSON Structure
          </div>
          <pre className="mt-2 overflow-x-auto font-mono text-xs text-slate-700">{`{
  "company": "Tarangini Packaging Private Limited",
  "filings": [
    {
      "id": "S1014",
      "form": "Accounts",
      "filed": "2017-10-28",
      "financial_year": "2016-17",
      "unit": "lakhs",
      "revenue": 18.4,
      "profit": -3.1
    }
  ]
}`}</pre>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onResetToSample}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            <RotateCcw className="h-4 w-4" />
            Load Tarangini Sample
          </button>
          <button
            type="button"
            onClick={onOpenInput}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <FileJson2 className="h-4 w-4 text-blue-600" />
            Edit / Paste JSON
          </button>
        </div>
      </div>
    </section>
  );
}
