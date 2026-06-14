import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from './ui/collapsible';
import { Button } from './ui/button';
import { ChevronDown, Server, CheckCircle2, AlertCircle } from 'lucide-react';

interface ApiSettingsProps {
  proxyUrl: string;
  proxyApiKey: string;
  onSaveProxyConfig: (url: string, apiKey: string) => void;
}

export function ApiSettings({ proxyUrl, proxyApiKey, onSaveProxyConfig }: ApiSettingsProps) {
  const [open, setOpen] = useState(false);
  const [proxyUrlInput, setProxyUrlInput] = useState(proxyUrl);
  const [proxyApiKeyInput, setProxyApiKeyInput] = useState(proxyApiKey);
  const [savedProxy, setSavedProxy] = useState(false);

  const hasConfig = !!proxyUrl;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button className="flex items-center gap-2 w-full px-3 py-2 text-xs font-semibold rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
          <Server className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-slate-300">Proxy</span>
          <span className="flex-1" />
          {hasConfig ? (
            <span className="flex items-center gap-1 text-[10px] text-accent-success">
              <CheckCircle2 className="h-3 w-3" />
              Connected
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-accent-warning">
              <AlertCircle className="h-3 w-3" />
              Required
            </span>
          )}
          <motion.div
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
          >
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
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
              <div className="bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-2xl mt-2 space-y-3 p-3">
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Route AI translation through your own proxy (e.g. a Cloudflare Worker) to avoid exposing API keys in the client.
                </p>

                <div className="space-y-2">
                  <span className="text-xs text-slate-400">Proxy URL</span>
                  <input
                    type="text"
                    value={proxyUrlInput}
                    onChange={(e) => setProxyUrlInput(e.target.value)}
                    placeholder="https://your-worker.workers.dev"
                    className="w-full px-2.5 py-1.5 text-xs bg-white/5 border border-white/10 rounded-lg text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-accent-blue/50 focus:border-accent-blue/50 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-xs text-slate-400">API Key</span>
                  <input
                    type="password"
                    value={proxyApiKeyInput}
                    onChange={(e) => setProxyApiKeyInput(e.target.value)}
                    placeholder="Internal API key"
                    className="w-full px-2.5 py-1.5 text-xs bg-white/5 border border-white/10 rounded-lg text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-accent-blue/50 focus:border-accent-blue/50 transition-colors"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onSaveProxyConfig(proxyUrlInput.trim(), proxyApiKeyInput.trim());
                      setSavedProxy(true);
                      setTimeout(() => setSavedProxy(false), 2000);
                    }}
                    disabled={!proxyUrlInput.trim() || !proxyApiKeyInput.trim()}
                    className="w-full"
                  >
                    {savedProxy ? 'Saved!' : 'Save Proxy Config'}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CollapsibleContent>
    </Collapsible>
  );
}
