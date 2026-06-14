import { cn } from '../lib/utils';
import type { OperationMode } from '../../shared/types/PluginTypes';
import { Languages, FlipHorizontal, ArrowRightLeft } from 'lucide-react';

interface OperationSelectorProps {
  operationMode: OperationMode;
  onModeChange: (mode: OperationMode) => void;
  disabled?: boolean;
}

const modes: { value: OperationMode; label: string; icon: typeof Languages; description: string }[] = [
  { value: 'translate-and-mirror', label: 'Translate & Mirror', icon: Languages, description: 'Mirror layout + translate content' },
  { value: 'mirror-only', label: 'Mirror Only', icon: FlipHorizontal, description: 'Flip layout without translation' },
  { value: 'translate-only', label: 'Translate Only', icon: ArrowRightLeft, description: 'Translate content in-place' },
];

export function OperationSelector({ operationMode, onModeChange, disabled }: OperationSelectorProps) {
  return (
    <div className="space-y-2">
      <span className="text-[12px] text-slate-400 pl-1">Step 1 · Operation</span>
      <div className={cn(
        'space-y-2',
        disabled && 'opacity-40 pointer-events-none',
      )}>
        {modes.map((mode) => {
          const Icon = mode.icon;
          const isActive = operationMode === mode.value;
          return (
            <button
              key={mode.value}
              onClick={() => onModeChange(mode.value)}
              className={cn(
                'relative w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 border text-left group',
                isActive
                  ? 'bg-accent-blue/15 border-accent-blue/40 shadow-[0_0_18px_rgba(59,130,246,0.18)]'
                  : 'bg-white/5 border-white/10 hover:bg-white/[0.08] hover:border-white/20',
              )}
            >
              <div className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200',
                isActive ? 'bg-accent-blue/20 border-accent-blue/40 text-accent-blue' : 'bg-white/5 border-white/10 text-slate-400 group-hover:text-slate-200',
              )}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <span className={cn(
                  'text-[15px] font-semibold',
                  isActive ? 'text-slate-100' : 'text-slate-200',
                )}>
                  {mode.label}
                </span>
                <p className="text-[11px] mt-0.5 text-slate-400">{mode.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
