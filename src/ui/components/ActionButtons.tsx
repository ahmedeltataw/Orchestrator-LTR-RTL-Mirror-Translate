import { motion } from 'framer-motion';
import { RotateCw, Square, FlipHorizontal } from 'lucide-react';
import type { Direction } from '../../shared/types/PluginTypes';

interface ActionButtonsProps {
  canAct: boolean;
  loading: boolean;
  detecting: boolean;
  activeDirection: Direction | null;
  rtlDisabled: boolean;
  ltrDisabled: boolean;
  smartProtection: boolean;
  onAutoDetect: () => void;
  onTransform: (direction: Direction) => void;
  onMirrorOnly: (direction: Direction) => void;
  onCancel: () => void;
}

const base =
  'relative flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg ' +
  'border border-transparent ' +
  'transition-all duration-200 ease-in-out ' +
  'hover:bg-white/10 hover:border-white/20 ' +
  'active:scale-95 ' +
  'cursor-pointer ' +
  'disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100';

export function ActionButtons({ canAct, loading, detecting, activeDirection, rtlDisabled, ltrDisabled, smartProtection, onAutoDetect, onTransform, onMirrorOnly, onCancel }: ActionButtonsProps) {
  if (loading) {
    return (
      <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
        <div className="flex-1 text-center py-2 text-xs text-slate-400 animate-pulse">
          Transforming...
        </div>
        <button
          onClick={onCancel}
          className="px-3 py-2 text-xs font-semibold rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/40 transition-colors flex items-center gap-1"
        >
          <Square className="h-3 w-3 fill-current" />
          Stop
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="space-y-2"
    >
      <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
        {/* Auto */}
        <button
          disabled={!canAct && !detecting}
          onClick={onAutoDetect}
          className={base}
        >
          {detecting ? (
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
            >
              <RotateCw className="h-3.5 w-3.5 text-slate-400" />
            </motion.span>
          ) : (
            <span className="text-slate-400 group-hover:text-slate-200 transition-colors duration-200">
              Auto
            </span>
          )}
        </button>

        {/* LTR */}
        <button
          disabled={!canAct || (smartProtection && ltrDisabled)}
          onClick={() => onTransform('rtl-to-ltr')}
          className={base}
        >
          {activeDirection === 'rtl-to-ltr' && (
            <motion.div
              layoutId="active-bg"
              className="absolute inset-0 rounded-lg bg-blue-600 shadow-[0_0_15px_rgba(59,130,246,0.5)] hover:brightness-110"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
          <span className="relative z-10 text-slate-400 group-hover:text-slate-200 transition-colors duration-200">
            LTR
          </span>
        </button>

        {/* RTL */}
        <button
          disabled={!canAct || (smartProtection && rtlDisabled)}
          onClick={() => onTransform('ltr-to-rtl')}
          className={base}
        >
          {activeDirection === 'ltr-to-rtl' && (
            <motion.div
              layoutId="active-bg"
              className="absolute inset-0 rounded-lg bg-teal-600 shadow-[0_0_15px_rgba(13,148,136,0.5)] hover:brightness-110"
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
          <span className="relative z-10 text-slate-400 group-hover:text-slate-200 transition-colors duration-200">
            RTL
          </span>
        </button>
      </div>

      {/* Mirror Only Row */}
      <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
        <button
          disabled={!canAct || (smartProtection && ltrDisabled)}
          onClick={() => onMirrorOnly('rtl-to-ltr')}
          className={base + ' !flex-none !px-2'}
          title="Mirror layout to LTR without translation"
        >
          <FlipHorizontal className="h-3 w-3 text-slate-500" />
          <span className="text-[10px] text-slate-500">LTR</span>
        </button>
        <span className="flex items-center text-[10px] text-slate-600">Mirror Only</span>
        <button
          disabled={!canAct || (smartProtection && rtlDisabled)}
          onClick={() => onMirrorOnly('ltr-to-rtl')}
          className={base + ' !flex-none !px-2'}
          title="Mirror layout to RTL without translation"
        >
          <span className="text-[10px] text-slate-500">RTL</span>
          <FlipHorizontal className="h-3 w-3 text-slate-500" />
        </button>
      </div>
    </motion.div>
  );
}
