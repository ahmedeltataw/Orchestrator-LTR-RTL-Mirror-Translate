import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';

interface StatusInfo {
  text: string;
  type: 'idle' | 'processing' | 'done' | 'error';
}

interface TranslationProgress {
  current: number;
  total: number;
  message: string;
}

interface CommandProgress {
  current: number;
  total: number;
  phase: string;
}

interface StatusBarProps {
  status: StatusInfo;
  translationProgress: TranslationProgress | null;
  commandProgress: CommandProgress | null;
}

export function StatusBar({ status, translationProgress, commandProgress }: StatusBarProps) {
  const hasProgress = translationProgress || commandProgress;

  return (
    <AnimatePresence>
      {(status.text || hasProgress) && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-xl px-3 py-2 transition-all duration-300 ease-in-out"
        >
          <div className="flex items-center gap-2">
            {status.type === 'processing' && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                className="h-2.5 w-2.5 rounded-full border-2 border-accent-blue border-t-transparent shrink-0"
              />
            )}
            <span
              className={cn(
                'text-[11px] font-medium leading-tight',
                status.type === 'processing' && 'text-accent-warning',
                status.type === 'done' && 'text-accent-success',
                status.type === 'error' && 'text-accent-error',
                status.type === 'idle' && 'text-slate-400',
              )}
            >
              {status.text}
            </span>
          </div>

          {translationProgress && (
            <div className="mt-1.5 space-y-0.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400">{translationProgress.message}</span>
                <span className="text-slate-500 tabular-nums">{translationProgress.current}/{translationProgress.total}</span>
              </div>
              <div className="h-0.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(translationProgress.current / translationProgress.total) * 100}%` }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-accent-blue to-accent-purple rounded-full"
                />
              </div>
            </div>
          )}

          {commandProgress && (
            <div className="mt-1.5 space-y-0.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400">{commandProgress.phase}</span>
                <span className="text-slate-500 tabular-nums">{commandProgress.current}/{commandProgress.total}</span>
              </div>
              <div className="h-0.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(commandProgress.current / commandProgress.total) * 100}%` }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-accent-purple to-accent-blue rounded-full"
                />
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
