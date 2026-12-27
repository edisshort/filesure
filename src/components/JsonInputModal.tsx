import { useRef, useState } from 'react';
import { FileJson2, Upload, X } from 'lucide-react';
import { DATA_PRESETS } from '../engine/presets';

interface JsonInputModalProps {
  isOpen: boolean;
  currentJson: string;
  onClose: () => void;
  onApply: (jsonText: string, label: string) => void;
}

export function JsonInputModal({
  isOpen,
  currentJson,
  onClose,
  onApply,
}: JsonInputModalProps) {
  const [draft, setDraft] = useState(currentJson);
  const [draftLabel, setDraftLabel] = useState('Custom JSON');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setDraft(text);
      setDraftLabel(file.name);
    };
    reader.readAsText(file);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileJson2 className="h-5 w-5 text-blue-600" />
            <h2 id="json-modal-title" className="text-base font-bold text-slate-900">
              Load Company Filings JSON
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* 1-Click Presets */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick Presets &amp; Edge-Case Tests
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DATA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onApply(preset.json, preset.label);
                    onClose();
                  }}
                  className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                      {preset.label}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{preset.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Upload or Paste */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="raw-json-input"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Or Paste / Upload Custom JSON
              </label>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5 text-blue-600" />
                  Upload .json file
                </button>
              </div>
            </div>

            <textarea
              id="raw-json-input"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setDraftLabel('Custom JSON');
              }}
              rows={10}
              spellCheck={false}
              placeholder='{ "company": "Example Pvt Ltd", "filings": [ ... ] }'
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft, draftLabel);
              onClose();
            }}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            Analyze Filings
          </button>
        </div>
      </div>
    </div>
  );
}
