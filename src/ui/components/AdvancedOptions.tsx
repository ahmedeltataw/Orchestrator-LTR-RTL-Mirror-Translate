import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from './ui/collapsible';
import { ChevronDown, Settings2, HelpCircle, Info } from 'lucide-react';
import { Switch } from './ui/switch';

interface AdvancedOptionsProps {
  smartProtection: boolean;
  mirrorParentComponents: boolean;
  editOriginal: boolean;
  onToggleSmartProtection: () => void;
  onToggleMirrorParentComponents: () => void;
  onToggleEditOriginal: () => void;
}

export function AdvancedOptions(props: AdvancedOptionsProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-2">
      <span className="text-[12px] text-slate-400 pl-1">Options</span>
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <button className="flex items-center justify-between w-full py-2.5 px-3.5 bg-white/5 rounded-xl border border-white/10 hover:bg-white/[0.07] transition-colors">
            <div className="flex items-center gap-2">
              <Settings2 className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-sm text-slate-300 font-medium">Advanced Options</span>
            </div>
            <motion.div
              animate={{ rotate: open ? 180 : 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
            >
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            </motion.div>
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                className="overflow-hidden"
              >
                <div className="mt-2 space-y-2">
                  {/* Edit Original */}
                  <div
                    className="flex items-start justify-between p-3.5 bg-white/5 rounded-xl border border-white/10"
                    title={props.editOriginal
                      ? 'Enabled: Changes are applied to the original frame directly — no copy is created.'
                      : 'Disabled: A clone is created next to your frame and changes are applied to it.'
                    }
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <span className="text-[14px] font-medium text-slate-400">Edit Original</span>
                      <p className="text-[11px] opacity-55 mt-0.5">
                        Apply changes directly to the selected frame — no copy created
                      </p>
                    </div>
                    <Switch checked={props.editOriginal} onCheckedChange={props.onToggleEditOriginal} />
                  </div>

                  {/* Mirror Parent Components */}
                  <div
                    className="flex items-start justify-between p-3.5 bg-white/5 rounded-xl border border-white/10"
                    title={props.mirrorParentComponents
                      ? 'Enabled: Also mirrors parent components when an instance is selected.'
                      : 'Disabled: Only mirrors the selected node.'
                    }
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-medium text-slate-400">Mirror Parent Components</span>
                        <div className="relative group">
                          <Info className="h-3 w-3 text-slate-500 cursor-help" />
                          <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 w-56 px-2.5 py-2 bg-slate-800 border border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none">
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              Targets the main component source of this instance. If deeply nested, it finds the top-level component that defines this instance.
                            </p>
                            <div className="absolute left-1/2 -translate-x-1/2 top-full w-1.5 h-1.5 bg-slate-800 border-r border-b border-slate-700 rotate-45 -mt-0.5" />
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] opacity-55 mt-0.5">Traverses up to mirror parent components of selected instances</p>
                    </div>
                    <Switch checked={props.mirrorParentComponents} onCheckedChange={props.onToggleMirrorParentComponents} />
                  </div>

                  {/* Smart Protection */}
                  <div
                    className="flex items-start justify-between p-3.5 bg-white/5 rounded-xl border border-white/10"
                    title={props.smartProtection
                      ? 'Enabled: Prevents redundant actions to protect your layout.'
                      : 'Disabled: Allows forcing operations regardless of the current state.'
                    }
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <span className="text-[14px] font-medium text-slate-400">Smart Protection</span>
                      <p className="text-[11px] opacity-55 mt-0.5">Prevents re-converting an already-converted frame</p>
                    </div>
                    <Switch checked={props.smartProtection} onCheckedChange={props.onToggleSmartProtection} />
                  </div>

                  {/* Help link */}
                  <a
                    href="https://help.figma.com/hc/en-us/articles/360040316193"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-[11px] text-accent-blue hover:underline opacity-70 hover:opacity-100 transition-opacity"
                  >
                    <HelpCircle className="h-3 w-3" />
                    <span>Did some layers mirror incorrectly?</span>
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
