import { FileJson2, ShieldCheck } from 'lucide-react';
import type { DisplayUnit } from '../engine/types';

interface NavbarProps {
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
  onOpenInput: () => void;
  activePresetLabel: string;
}

export function Navbar({ unit, onUnitChange, onOpenInput, activePresetLabel }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:gap-3 sm:px-6">
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
            <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.2} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="whitespace-nowrap text-base font-bold tracking-tight text-slate-900">
              FileSure
            </span>
            <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 sm:inline-block">
              Company Story
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {/* Unit Switcher */}
          <div
            role="group"
            aria-label="Currency display unit"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-xs font-medium"
          >
            <button
              type="button"
              onClick={() => onUnitChange('lakhs')}
              className={`whitespace-nowrap rounded-md px-2 py-1 transition-all sm:px-2.5 ${
                unit === 'lakhs'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="sm:hidden">₹ L</span>
              <span className="hidden sm:inline">₹ Lakhs</span>
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('crores')}
              className={`whitespace-nowrap rounded-md px-2 py-1 transition-all sm:px-2.5 ${
                unit === 'crores'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="sm:hidden">₹ Cr</span>
              <span className="hidden sm:inline">₹ Crores</span>
            </button>
          </div>

          {/* Load / Test JSON Button */}
          <button
            type="button"
            onClick={onOpenInput}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100 sm:px-3 sm:text-sm"
            title={`Current source: ${activePresetLabel}`}
          >
            <FileJson2 className="h-4 w-4 text-blue-600" />
            <span className="sm:hidden">JSON</span>
            <span className="hidden sm:inline">Load JSON</span>
          </button>
        </div>
      </div>
    </header>
  );
}
