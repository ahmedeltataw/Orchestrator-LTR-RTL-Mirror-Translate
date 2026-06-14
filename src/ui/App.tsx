import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollArea } from './components/ui/scroll-area';
import { StatusBar } from './components/StatusBar';
import { Button } from './components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './components/ui/select';
import { Switch } from './components/ui/switch';

import { ToastArea } from './components/ToastArea';
import { Bug, ChevronDown, Loader2, X, CheckCircle } from 'lucide-react';
import { cn } from './lib/utils';
import type { Direction } from '../shared/types/PluginTypes';
import type { UIMessage, SettingsResponse, AvailableFont, DirectionDetectedResponse, FontListMessage } from '../shared/types/Messages';

interface StatusInfo {
  text: string;
  type: 'idle' | 'processing' | 'done' | 'error';
}

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'error' | 'warning' | 'default';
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

interface AppState {
  nodeCount: number;
  hasSelection: boolean;
  loading: boolean;
  detecting: boolean;
  activeDirection: Direction | null;
  enableFontMapping: boolean;
  rtlDisabled: boolean;
  ltrDisabled: boolean;
  status: StatusInfo;
  translationProgress: TranslationProgress | null;
  commandProgress: CommandProgress | null;
  mirrorOnly: boolean;
  translateOnly: boolean;
  editOriginal: boolean;
  variantComponents: boolean;
  arabicFont: string;
  englishFont: string;
  availableFonts: AvailableFont[];
  documentFonts: string[];
  settingsLoaded: boolean;
  targetLanguage: string;
  showSuccess: boolean;
}

// @ts-expect-error import.meta requires esnext module, Vite handles at build time
const isDev = import.meta.env.DEV;

let toastCounter = 0;
function nextToastId() {
  return `toast-${++toastCounter}`;
}

const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.25, ease: 'easeOut' as const },
};

export function App() {
  const [state, setState] = useState<AppState>({
    nodeCount: 0,
    hasSelection: false,
    loading: false,
    detecting: false,
    activeDirection: null,
    enableFontMapping: true,
    rtlDisabled: false,
    ltrDisabled: false,
    status: { text: '', type: 'idle' },
    translationProgress: null,
    commandProgress: null,
    mirrorOnly: false,
    translateOnly: false,
    editOriginal: false,
    variantComponents: false,
    arabicFont: '',
    englishFont: '',
    availableFonts: [],
    documentFonts: [],
    settingsLoaded: false,
    targetLanguage: '',
    showSuccess: false,
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeTab, setActiveTab] = useState<'mirror' | 'fontSetting'>('mirror');
  const [showConsole, setShowConsole] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  const logsRef = useRef<string[]>([]);
  const showConsoleRef = useRef(false);
  useEffect(() => { showConsoleRef.current = showConsole; }, [showConsole]);
  const [, forceUpdate] = useState(0);

  const addLog = useCallback((msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    logsRef.current.push(`[${timestamp}] ${msg}`);
  }, []);

  const addToast = useCallback((title: string, variant?: ToastItem['variant'], description?: string) => {
    const id = nextToastId();
    setToasts((prev) => [...prev, { id, title, description, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    parent.postMessage({ pluginMessage: { type: 'get-settings' } }, '*');
  }, []);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data.pluginMessage as UIMessage;
      if (!msg) return;

      addLog(`[UI] onmessage: ${msg.type}`);

      if (msg.type === 'selection-info') {
        setState((prev) => ({
          ...prev,
          nodeCount: msg.nodeCount,
          hasSelection: msg.hasSelection,
          rtlDisabled: msg.rtlDisabled,
          ltrDisabled: msg.ltrDisabled,
        }));
      }

      if (msg.type === 'transform-result') {
        if (msg.success) {
          let text = `${msg.nodesTransformed} propert${msg.nodesTransformed === 1 ? 'y' : 'ies'} transformed`;
          if (msg.pendingTranslations && msg.pendingTranslations > 0) {
            text += ` | ${msg.pendingTranslations} pending translation`;
            if (msg.pendingTranslations > 1) text += 's';
          }
          setState((prev) => ({
            ...prev,
            loading: false,
            activeDirection: null,
            status: { text: 'Done! ' + text, type: 'done' },
            translationProgress: null,
            commandProgress: null,
            showSuccess: true,
          }));
          addToast('Transform completed', 'success', `${msg.nodesTransformed} nodes transformed successfully`);
          setTimeout(() => {
            setState((prev) => ({ ...prev, showSuccess: false }));
          }, 2500);
        } else {
          setState((prev) => ({
            ...prev,
            loading: false,
            activeDirection: null,
            status: { text: `Error: ${msg.error ?? 'Unknown error'}`, type: 'error' },
            translationProgress: null,
            commandProgress: null,
          }));
          addToast('Transform failed', 'error', msg.error ?? 'Unknown error');
          setErrorCount((prev) => prev + 1);
          if (!showConsoleRef.current) setShowConsole(true);
        }
      }

      if (msg.type === 'translation-progress') {
        setState((prev) => ({
          ...prev,
          translationProgress: { current: msg.current, total: msg.total, message: msg.message },
        }));
      }

      if (msg.type === 'command-progress') {
        setState((prev) => ({
          ...prev,
          commandProgress: { current: msg.current, total: msg.total, phase: msg.phase },
        }));
      }

      if (msg.type === 'settings') {
        const settings = msg as SettingsResponse;
        setState((prev) => {
          if (prev.settingsLoaded) return prev;
          return {
            ...prev,
            settingsLoaded: true,
            availableFonts: settings.availableFonts,
            documentFonts: settings.documentFonts,
            arabicFont: settings.fontMapping.arabic?.family ?? '',
            englishFont: settings.fontMapping.english?.family ?? '',
            enableFontMapping: settings.enableFontMapping ?? true,
            translateOnly: settings.translateOnly ?? false,
            editOriginal: settings.editOriginal ?? false,
            variantComponents: settings.variantComponents ?? false,
            activeDirection: settings.translateOnly ? 'ltr-to-rtl' : null,
            targetLanguage: settings.targetLanguage ?? '',
          };
        });
      }

      if (msg.type === 'direction-detected') {
        const detected = msg as DirectionDetectedResponse;
        setState((prev) => ({ ...prev, detecting: false, activeDirection: detected.direction }));
      }

      if (msg.type === 'FONT_LIST') {
        setState((prev) => {
          if (prev.documentFonts.length > 0) return prev;
          const allFonts = (msg as FontListMessage).fonts.map(f => f.family);
          return { ...prev, documentFonts: [...new Set(allFonts)].sort() };
        });
      }

      if (msg.type === 'font-loaded') {
        if (msg.success) {
          addToast(`Font "${msg.family}" loaded`, 'success');
        } else {
          addToast(`Font "${msg.family}" failed to load`, 'error');
        }
      }

      if (msg.type === 'rate-limit-exhausted') {
        setState((prev) => ({
          ...prev,
          loading: false,
          status: { text: `Rate limited — retry in ~${msg.waitMinutes} min`, type: 'error' },
        }));
        addToast('⏳ API Limit Reached', 'warning', `Both Groq and Gemini are rate limited. Retry in ~${msg.waitMinutes} min.`);
      }

    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [addLog, addToast]);

  const handleToggleFontMapping = useCallback(() => {
    const next = !state.enableFontMapping;
    setState((prev) => ({ ...prev, enableFontMapping: next }));
    parent.postMessage({ pluginMessage: { type: 'toggle-font-mapping', enabled: next } }, '*');
  }, [state.enableFontMapping]);

  const handleTargetLanguageChange = useCallback((language: string) => {
    const normalized = language === '__AUTO__' ? '' : language;
    setState((prev) => ({ ...prev, targetLanguage: normalized }));
    parent.postMessage({ pluginMessage: { type: 'set-target-language', language: normalized } }, '*');
  }, []);

  const handleAutoDirection = useCallback(() => {
    addLog('[UI] handleAutoDirection');
    setState((prev) => ({
      ...prev,
      activeDirection: null,
      detecting: true,
      status: { text: 'Detecting direction...', type: 'processing' },
    }));
    parent.postMessage({ pluginMessage: { type: 'detect-direction' } }, '*');
  }, [addLog]);

  const handleToggleEditOriginal = useCallback(() => {
    const next = !state.editOriginal;
    setState((prev) => ({ ...prev, editOriginal: next }));
    parent.postMessage({ pluginMessage: { type: 'toggle-edit-original', enabled: next } }, '*');
  }, [state.editOriginal]);

  const handleToggleVariantComponents = useCallback(() => {
    const next = !state.variantComponents;
    setState((prev) => ({ ...prev, variantComponents: next }));
    parent.postMessage({ pluginMessage: { type: 'toggle-variant-components', enabled: next } }, '*');
  }, [state.variantComponents]);

  const handleExecute = useCallback(() => {
    if (!state.activeDirection) return;

    if (state.mirrorOnly && !state.translateOnly) {
      addLog(`[UI] mirrorOnly: ${state.activeDirection}`);
      setState((prev) => ({
        ...prev,
        loading: true,
        status: { text: 'Mirroring layout...', type: 'processing' },
      }));
      parent.postMessage({
        pluginMessage: {
          type: 'mirror-only',
          direction: state.activeDirection,
          editOriginal: state.editOriginal,
          variantComponents: state.variantComponents,
        },
      }, '*');
    } else if (state.translateOnly && !state.mirrorOnly) {
      addLog(`[UI] translateOnly: ${state.activeDirection}`);
      setState((prev) => ({
        ...prev,
        loading: true,
        status: { text: 'Translating...', type: 'processing' },
      }));
      parent.postMessage({
        pluginMessage: {
          type: 'transform',
          direction: state.activeDirection,
          translateOnly: true,
          targetLanguage: state.targetLanguage,
          editOriginal: state.editOriginal,
          variantComponents: state.variantComponents,
        },
      }, '*');
    } else {
      addLog(`[UI] transform: ${state.activeDirection}`);
      setState((prev) => ({
        ...prev,
        loading: true,
        status: { text: 'Processing...', type: 'processing' },
      }));
      parent.postMessage({
        pluginMessage: {
          type: 'transform',
          direction: state.activeDirection,
          translateOnly: false,
          targetLanguage: state.targetLanguage,
          editOriginal: state.editOriginal,
          variantComponents: state.variantComponents,
        },
      }, '*');
    }
  }, [addLog, state.activeDirection, state.mirrorOnly, state.translateOnly, state.targetLanguage, state.editOriginal, state.variantComponents]);

  const canAct = state.hasSelection && !state.loading && !state.detecting;

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-950 flex flex-col">
      <ToastArea toasts={toasts} onDismiss={dismissToast} />

      {/* Header row + tabs */}
      <div className="shrink-0 p-3 pb-0 space-y-3">
        <motion.div {...fadeUp}>
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] shadow-2xl">
            {/* Gradient background with subtle shimmer */}
            <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" />
            <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent_20%,rgba(255,255,255,0.03)_40%,transparent_60%)] animate-[shimmer_4s_infinite]" />
            <div className="absolute -top-6 -right-6 w-24 h-24 bg-accent-blue/10 rounded-full blur-2xl" />
            <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-accent-purple/10 rounded-full blur-2xl" />

            <div className="relative flex items-center gap-3 p-3.5">
              <div className="flex flex-col gap-0.5">
                <span className="text-base font-bold tracking-tight bg-gradient-to-r from-slate-100 via-white to-slate-200 bg-clip-text text-transparent">
                  LTR <span className="text-slate-500 font-light">↔</span> RTL
                </span>
                <div className="flex items-center gap-1.5">
                  <div className={cn(
                    'h-2 w-2 rounded-full shrink-0 transition-all duration-300',
                    state.hasSelection
                      ? 'bg-accent-success shadow-[0_0_6px_rgba(52,211,153,0.5)]'
                      : 'bg-slate-600'
                  )} />
                  <span className="text-[11px] text-slate-400">
                    {state.hasSelection
                      ? `${state.nodeCount} node${state.nodeCount === 1 ? '' : 's'} selected`
                      : 'No selection'}
                  </span>
                </div>
              </div>
              <div className="flex-1" />
              <span className={cn(
                'text-[10px] font-semibold px-2.5 py-1 rounded-full border shrink-0 transition-all duration-300',
                state.loading
                  ? 'bg-accent-warning/10 text-accent-warning border-accent-warning/20'
                  : state.status.type === 'error'
                  ? 'bg-accent-error/10 text-accent-error border-accent-error/20 shadow-[0_0_8px_rgba(239,68,68,0.15)]'
                  : 'bg-accent-success/10 text-accent-success border-accent-success/20 shadow-[0_0_8px_rgba(52,211,153,0.15)]',
              )}>
                {state.loading ? 'Processing...' : state.status.type === 'error' ? 'Error' : 'Ready'}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Tab navigation — 2 tabs */}
        <div className="flex gap-1 bg-white/5 rounded-xl border border-white/10 p-1">
          <button
            onClick={() => setActiveTab('mirror')}
            className={cn(
              'flex-1 py-2 text-xs font-medium rounded-lg transition-colors',
              activeTab === 'mirror'
                ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30'
                : 'text-slate-400 hover:text-slate-200',
            )}
          >
            Mirror
          </button>
          <button
            onClick={() => setActiveTab('fontSetting')}
            className={cn(
              'flex-1 py-2 text-xs font-medium rounded-lg transition-colors',
              activeTab === 'fontSetting'
                ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30'
                : 'text-slate-400 hover:text-slate-200',
            )}
          >
            FontSetting
          </button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4 min-h-full">

          {activeTab === 'mirror' && (
            <>
              {/* Status bar */}
              <StatusBar
                status={state.status}
                translationProgress={state.translationProgress}
                commandProgress={state.commandProgress}
              />

              {/* Success animation */}
              <AnimatePresence>
                {state.showSuccess && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="flex items-center justify-center gap-2 py-2.5 bg-accent-success/10 rounded-xl border border-accent-success/20"
                  >
                    <CheckCircle className="h-4 w-4 text-accent-success" />
                    <span className="text-xs font-medium text-accent-success">Success</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Loading state with progress tracking and cancel button */}
              <AnimatePresence mode="wait">
                {state.loading && (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2"
                  >
                    <div className="flex items-center justify-center gap-2 py-3 bg-white/5 rounded-xl border border-white/10">
                      <Loader2 className="h-4 w-4 animate-spin text-accent-blue" />
                      <span className="text-xs text-slate-300">
                        {state.commandProgress?.phase || state.translationProgress?.message || 'Processing...'}
                      </span>
                    </div>
                    {/* Multi-step progress bar */}
                    <div className="bg-white/5 rounded-xl border border-white/10 p-3 space-y-1.5">
                      {[
                        { key: 'mirror', label: 'Mirroring layout', phase: 'Mirroring' },
                        { key: 'translate', label: 'Translating text', phase: 'Translating' },
                        { key: 'fonts', label: 'Loading fonts', phase: 'Loading fonts' },
                        { key: 'apply', label: 'Applying changes', phase: 'Applying' },
                      ].map((step) => {
                        const active = state.commandProgress?.phase?.includes(step.phase)
                          || state.translationProgress?.message?.includes(step.phase);
                        const done = state.commandProgress?.phase
                          ? !active && (
                            (step.key === 'mirror' && !state.commandProgress.phase.includes('Mirror'))
                            || (step.key === 'translate' && state.commandProgress.phase !== 'Mirroring')
                            || (step.key === 'fonts' && !['Mirroring', 'Translating'].includes(state.commandProgress.phase))
                            || (step.key === 'apply' && state.commandProgress.phase === 'Applying')
                          )
                          : false;
                        return (
                          <div key={step.key} className="flex items-center gap-2">
                            <div className={cn(
                              'h-2 w-2 rounded-full shrink-0',
                              done ? 'bg-accent-success' : active ? 'bg-accent-blue animate-pulse' : 'bg-slate-700',
                            )} />
                            <span className={cn(
                              'text-[11px]',
                              done ? 'text-slate-400' : active ? 'text-slate-200' : 'text-slate-600',
                            )}>{step.label}</span>
                          </div>
                        );
                      })}
                      {/* Progress bar */}
                      {(state.commandProgress || state.translationProgress) && (
                        <div className="mt-1.5">
                          <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent-blue rounded-full transition-all duration-300"
                              style={{
                                width: `${
                                  state.commandProgress
                                    ? (state.commandProgress.current / state.commandProgress.total) * 100
                                    : state.translationProgress
                                    ? (state.translationProgress.current / state.translationProgress.total) * 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-500 mt-0.5 block text-right">
                            {state.commandProgress
                              ? `${state.commandProgress.current}/${state.commandProgress.total}`
                              : state.translationProgress
                              ? `${state.translationProgress.current}/${state.translationProgress.total}`
                              : ''}
                          </span>
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => parent.postMessage({ pluginMessage: { type: 'cancel-transform' } }, '*')}
                      className="gap-1.5"
                    >
                      <X className="h-3 w-3" />
                      <span>Cancel</span>
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Direction Sub-Tabs — hidden during loading */}
              <AnimatePresence>
                {!state.loading && (
                  <motion.div
                    key="direction-tabs"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="space-y-2">
                      <span className="text-[12px] text-slate-400 pl-1">Direction</span>
                      <div className="flex gap-1 bg-white/5 rounded-xl border border-white/10 p-1">
                        <button
                          onClick={() => setState((prev) => ({ ...prev, activeDirection: 'rtl-to-ltr', detecting: false }))}
                          className={cn(
                            'flex-1 py-2 text-xs font-medium rounded-lg transition-colors',
                            state.activeDirection === 'rtl-to-ltr' && !state.detecting
                              ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30'
                              : 'text-slate-400 hover:text-slate-200',
                          )}
                        >
                          LTR
                        </button>
                        <button
                          onClick={() => setState((prev) => ({ ...prev, activeDirection: 'ltr-to-rtl', detecting: false }))}
                          className={cn(
                            'flex-1 py-2 text-xs font-medium rounded-lg transition-colors',
                            state.activeDirection === 'ltr-to-rtl' && !state.detecting
                              ? 'bg-accent-teal/15 text-accent-teal border border-accent-teal/30'
                              : 'text-slate-400 hover:text-slate-200',
                          )}
                        >
                          RTL
                        </button>
                        <button
                          onClick={handleAutoDirection}
                          disabled={state.detecting}
                          className={cn(
                            'flex-1 py-2 text-xs font-medium rounded-lg transition-colors',
                            state.detecting
                              ? 'bg-accent-warning/15 text-accent-warning border border-accent-warning/30'
                              : 'text-slate-400 hover:text-slate-200',
                          )}
                        >
                          {state.detecting ? (
                            <span className="flex items-center justify-center gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Auto
                            </span>
                          ) : 'Auto'}
                        </button>
                      </div>
                      {state.detecting && (
                        <p className="text-[11px] text-accent-warning/70 pl-1">Detecting direction from selected frame...</p>
                      )}
                      {state.activeDirection && !state.detecting && (
                        <p className="text-[11px] text-slate-500 pl-1">
                          Direction: {state.activeDirection === 'ltr-to-rtl' ? 'LTR → RTL' : 'RTL → LTR'}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Mirror Only Toggle — hidden during loading */}
              <AnimatePresence>
                {!state.loading && (
                  <motion.div
                    key="mirror-toggle"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex items-center justify-between p-3.5 bg-white/5 rounded-xl border border-white/10">
                      <div className="flex-1 min-w-0 mr-3">
                        <span className="text-[14px] font-medium text-slate-300">Mirror Only</span>
                        <p className="text-[11px] opacity-55 mt-0.5">Flip layout without translation</p>
                      </div>
                      <Switch
                        checked={state.mirrorOnly}
                        onCheckedChange={(checked) =>
                          setState((prev) => ({ ...prev, mirrorOnly: checked }))
                        }
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Translate Only Toggle — hidden during loading */}
              <AnimatePresence>
                {!state.loading && (
                  <motion.div
                    key="translate-toggle"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex items-center justify-between p-3.5 bg-white/5 rounded-xl border border-white/10">
                      <div className="flex-1 min-w-0 mr-3">
                        <span className="text-[14px] font-medium text-slate-300">Translate Only</span>
                        <p className="text-[11px] opacity-55 mt-0.5">Translate content in-place without layout mirror</p>
                      </div>
                      <Switch
                        checked={state.translateOnly}
                        onCheckedChange={(checked) =>
                          setState((prev) => ({ ...prev, translateOnly: checked }))
                        }
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Edit Original Toggle — hidden during loading */}
              <AnimatePresence>
                {!state.loading && (
                  <motion.div
                    key="edit-original-toggle"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex items-center justify-between p-3.5 bg-white/5 rounded-xl border border-white/10">
                      <div className="flex-1 min-w-0 mr-3">
                        <span className="text-[14px] font-medium text-slate-300">Edit Original</span>
                        <p className="text-[11px] opacity-55 mt-0.5">Apply changes directly to the original frame (no clone)</p>
                      </div>
                      <Switch
                        checked={state.editOriginal}
                        onCheckedChange={handleToggleEditOriginal}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Variant Components Toggle — hidden during loading */}
              <AnimatePresence>
                {!state.loading && (
                  <motion.div
                    key="variant-components-toggle"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex items-center justify-between p-3.5 bg-white/5 rounded-xl border border-white/10">
                      <div className="flex-1 min-w-0 mr-3">
                        <span className="text-[14px] font-medium text-slate-300">Variant Components</span>
                        <p className="text-[11px] opacity-55 mt-0.5">Create variants instead of detaching instances — preserves main components</p>
                      </div>
                      <Switch
                        checked={state.variantComponents}
                        onCheckedChange={handleToggleVariantComponents}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Execute Button — hidden during loading */}
              <AnimatePresence>
                {!state.loading && (
                  <motion.button
                    key="execute-btn"
                    onClick={handleExecute}
                    disabled={!canAct || !state.activeDirection || state.detecting}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className={cn(
                      'w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all duration-200',
                      canAct && state.activeDirection && !state.detecting
                        ? 'bg-accent-blue text-white hover:opacity-85 shadow-lg shadow-accent-blue/20'
                        : 'bg-white/5 text-slate-600 cursor-not-allowed',
                    )}
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>Execute</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </>
          )}

          {activeTab === 'fontSetting' && (
            <div className="space-y-3">
              {/* Target Language */}
              <div className="space-y-2">
                <span className="text-[12px] text-slate-400 pl-1">Target Language</span>
                <div className="p-3.5 bg-white/5 rounded-xl border border-white/10">
                  <Select value={state.targetLanguage || '__AUTO__'} onValueChange={handleTargetLanguageChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Auto (default) — matches direction">
                        {state.targetLanguage || 'Auto (default) — matches direction'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__AUTO__">Auto (default) — matches direction</SelectItem>
                      <SelectItem value="Arabic">Arabic</SelectItem>
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="French">French</SelectItem>
                      <SelectItem value="Spanish">Spanish</SelectItem>
                      <SelectItem value="German">German</SelectItem>
                      <SelectItem value="Turkish">Turkish</SelectItem>
                      <SelectItem value="Hebrew">Hebrew</SelectItem>
                      <SelectItem value="Persian">Persian (Farsi)</SelectItem>
                      <SelectItem value="Urdu">Urdu</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] opacity-50 mt-1.5">Overrides the auto-detected target language</p>
                </div>
              </div>

              {/* Font Mapping Toggle */}
              <div
                className="flex items-start justify-between p-3.5 bg-white/5 rounded-xl border border-white/10"
                title={state.enableFontMapping
                  ? 'Enabled: Auto-switches fonts (e.g. 29LT Kaff → Outfit)'
                  : 'Disabled: Keeps original fonts unchanged'
                }
              >
                <div className="flex-1 min-w-0 mr-3">
                  <span className="text-[14px] font-medium text-slate-300">Font Mapping</span>
                  <p className="text-[11px] opacity-55 mt-0.5">Swaps fonts based on target script (Arabic ↔ Latin)</p>
                </div>
                <Switch checked={state.enableFontMapping} onCheckedChange={handleToggleFontMapping} />
              </div>
            </div>
          )}

          {/* Console toggle */}
          <div className="pt-0.5">
            <button
              onClick={() => { forceUpdate((n) => n + 1); setShowConsole((v) => !v); setErrorCount(0); }}
              className="flex items-center justify-center gap-1.5 w-full py-1 text-[10px] text-slate-600 hover:text-slate-400 transition-colors"
            >
              <Bug className="h-3 w-3" />
              <span>Console</span>
              {errorCount > 0 && !showConsole && (
                <span className="bg-accent-error/20 text-accent-error text-[9px] font-bold px-1 rounded-full">
                  {errorCount}
                </span>
              )}
              <motion.div
                animate={{ rotate: showConsole ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="h-3 w-3" />
              </motion.div>
            </button>
            <AnimatePresence>
              {showConsole && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-xl p-2 mt-1 transition-all duration-300 ease-in-out">
                    <div className="max-h-[80px] overflow-y-auto scrollbar-thin font-mono text-[10px] text-slate-500 space-y-0.5">
                      {logsRef.current.length === 0
                        ? <span className="text-slate-700">No logs yet</span>
                        : logsRef.current.map((entry, i) => (
                            <div key={i}>{entry}</div>
                          ))
                      }
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom padding for scroll safety */}
          <div className="h-3" />
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="shrink-0 p-3 pt-0">
        <div className="bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-xl p-2 flex items-center justify-between transition-all duration-300 ease-in-out">
          <span className="text-[10px] text-slate-500">License: <span className="text-slate-400">Free</span></span>
          <button
            onClick={() => parent.postMessage({ pluginMessage: { type: 'upgrade' } }, '*')}
            className="text-[10px] font-medium text-accent-blue hover:underline"
          >
            Upgrade to Pro
          </button>
        </div>
      </div>
    </div>
  );
}