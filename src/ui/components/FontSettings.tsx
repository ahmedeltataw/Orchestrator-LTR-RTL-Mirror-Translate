import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from './ui/collapsible';
import { Button } from './ui/button';
import { ChevronDown, Settings2 } from 'lucide-react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';

interface FontSettingsProps {
  documentFonts: string[];
  arabicFont: string;
  englishFont: string;
  disabled?: boolean;
  onArabicFontChange: (val: string) => void;
  onEnglishFontChange: (val: string) => void;
  onSave: () => void;
}

export function FontSettings({
  documentFonts,
  arabicFont,
  englishFont,
  disabled,
  onArabicFontChange,
  onEnglishFontChange,
  onSave,
}: FontSettingsProps) {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings2 className="h-3.5 w-3.5" />
          <span>Font Settings</span>
          <motion.div
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="ml-auto"
          >
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </motion.div>
        </Button>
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
              <div className={`bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-2xl mt-2 space-y-3 p-3 transition-all duration-300 ease-in-out ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
                <div className="space-y-2">
                  <span className="text-xs text-slate-400">Arabic Fallback</span>
                  <Select value={arabicFont} onValueChange={onArabicFontChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Arabic font..." />
                    </SelectTrigger>
                    <SelectContent>
                      {documentFonts.map((f) => (
                        <SelectItem key={`ar-${f}`} value={f}>{f}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <span className="text-xs text-slate-400">English Fallback</span>
                  <Select value={englishFont} onValueChange={onEnglishFontChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select English font..." />
                    </SelectTrigger>
                    <SelectContent>
                      {documentFonts.map((f) => (
                        <SelectItem key={`en-${f}`} value={f}>{f}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button variant="default" size="sm" onClick={onSave}>
                  Save Settings
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CollapsibleContent>
    </Collapsible>
  );
}
