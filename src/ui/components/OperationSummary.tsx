import { motion } from 'framer-motion';
import { cn } from '../lib/utils';
import type { OperationMode, Direction } from '../../shared/types/PluginTypes';
import { CheckCircle2, ArrowRight, Languages, FlipHorizontal } from 'lucide-react';

interface OperationSummaryProps {
  operationMode: OperationMode;
  direction: Direction | null;
  translateOnly: boolean;
  targetLanguage: string;
  hasSelection: boolean;
  onExecute: () => void;
  disabled?: boolean;
}

function directionLabel(d: Direction | null): string {
  if (d === 'ltr-to-rtl') return 'LTR → RTL';
  if (d === 'rtl-to-ltr') return 'RTL → LTR';
  return 'No direction';
}

function modeLabel(m: OperationMode): string {
  if (m === 'translate-and-mirror') return 'Translate & Mirror';
  if (m === 'translate-only') return 'Translate Only';
  return 'Mirror Only';
}

export function OperationSummary({
  operationMode,
  direction,
  translateOnly,
  targetLanguage,
  hasSelection,
  onExecute,
  disabled,
}: OperationSummaryProps) {
  const canExecute = hasSelection && direction !== null;
  const Icon = operationMode === 'mirror-only' ? FlipHorizontal : Languages;

  return (
    <div className="space-y-2">
      <span className="text-[12px] text-slate-400 pl-1">Step 3 · Summary</span>
      <div className="p-3.5 bg-white/5 rounded-xl border border-white/10 space-y-3">
        <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-white/10 rounded-md border border-white/10">
          <Icon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className="text-[14px] font-medium text-slate-300">{modeLabel(operationMode)}</span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px]">
            <ArrowRight className="h-2.5 w-2.5" />
            {direction ? (
              <span className="text-slate-500">Direction: <span className="text-slate-300">{directionLabel(direction)}</span></span>
            ) : (
              <span className="text-accent-error">— not set</span>
            )}
          </div>
          {operationMode === 'translate-and-mirror' && (
            <>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <ArrowRight className="h-2.5 w-2.5" />
                <span>Target: {targetLanguage ? (
                  <span className="text-slate-300">{targetLanguage}</span>
                ) : (
                  <span className="text-slate-500 italic">Auto</span>
                )}</span>
              </div>
              {translateOnly && (
                <div className="flex items-center gap-1.5 text-[10px] text-accent-warning">
                  <ArrowRight className="h-2.5 w-2.5" />
                  <span>Translate only (no layout mirror)</span>
                </div>
              )}
            </>
          )}
        </div>

        <motion.button
          onClick={onExecute}
          disabled={!canExecute || disabled}
          whileTap={canExecute ? { scale: 0.97 } : {}}
          className={cn(
            'w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all duration-200',
            canExecute && !disabled
              ? 'bg-accent-blue text-white hover:opacity-85 shadow-lg shadow-accent-blue/20'
              : 'bg-white/5 text-slate-600 cursor-not-allowed',
          )}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Execute</span>
        </motion.button>
      </div>
    </div>
  );
}
