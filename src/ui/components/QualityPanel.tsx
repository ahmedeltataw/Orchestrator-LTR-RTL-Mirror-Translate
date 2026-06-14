import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from './ui/collapsible';
import { AlertTriangle, Info, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

interface Issue {
  type: string;
  severity: string;
  message: string;
}

interface QualityPanelProps {
  issues: Issue[];
  score: number;
  totalChecked: number;
}

const severityConfig = {
  error: { icon: AlertTriangle, color: 'text-accent-error', bg: 'bg-accent-error/5', border: 'border-accent-error/20' },
  warning: { icon: AlertTriangle, color: 'text-accent-warning', bg: 'bg-accent-warning/5', border: 'border-accent-warning/20' },
  info: { icon: Info, color: 'text-accent-blue', bg: 'bg-accent-blue/5', border: 'border-accent-blue/20' },
};

export function QualityPanel({ issues, score }: QualityPanelProps) {
  const [open, setOpen] = useState(true);

  if (!issues.length) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <Collapsible open={open} onOpenChange={setOpen}>
          <div className="bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-xl transition-all duration-300 ease-in-out">
            <CollapsibleTrigger asChild>
              <button className="flex items-center justify-between w-full px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-100">Quality</span>
                  <span className={cn(
                    'text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                    score >= 80 ? 'bg-accent-success/20 text-accent-success' :
                    score >= 50 ? 'bg-accent-warning/20 text-accent-warning' :
                    'bg-accent-error/20 text-accent-error'
                  )}>
                    {score}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-500">{issues.length} issue{issues.length > 1 ? 's' : ''}</span>
                  <motion.div
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="h-3 w-3 text-slate-500" />
                  </motion.div>
                </div>
              </button>
            </CollapsibleTrigger>

            <div className="px-3 pb-1">
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${score}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className={cn(
                    'h-full rounded-full',
                    score >= 80 ? 'bg-accent-success' : score >= 50 ? 'bg-accent-warning' : 'bg-accent-error',
                  )}
                />
              </div>
            </div>

            <CollapsibleContent>
              <div className="px-3 pb-3 space-y-1">
                {issues.slice(0, 4).map((issue, i) => {
                  const config = severityConfig[issue.severity as keyof typeof severityConfig] || severityConfig.info;
                  const Icon = config.icon;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04, duration: 0.15 }}
                      className={cn('flex items-start gap-1.5 p-1.5 rounded-lg border', config.bg, config.border)}
                    >
                      <Icon className={cn('h-3 w-3 mt-0.5 shrink-0', config.color)} />
                      <span className="text-[10px] text-slate-300 leading-relaxed">{issue.message}</span>
                    </motion.div>
                  );
                })}
                {issues.length > 4 && (
                  <span className="text-[10px] text-slate-500 block text-center pt-0.5">
                    +{issues.length - 4} more
                  </span>
                )}
              </div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      </motion.div>
    </AnimatePresence>
  );
}
