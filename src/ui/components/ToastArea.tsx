import { motion, AnimatePresence } from 'framer-motion';
import {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
} from './ui/toast';
import { CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'error' | 'warning' | 'default';
}

interface ToastAreaProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const icons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  default: Info,
};

export function ToastArea({ toasts, onDismiss }: ToastAreaProps) {
  return (
    <ToastProvider>
      <AnimatePresence>
        {toasts.map((item) => {
          const Icon = icons[item.variant || 'default'];
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: -16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            >
              <Toast variant={item.variant} onOpenChange={() => onDismiss(item.id)}>
                <div className="flex items-start gap-2.5">
                  <Icon className="h-4 w-4 mt-0.5 shrink-0 text-slate-100" />
                  <div className="flex-1 min-w-0">
                    <ToastTitle>{item.title}</ToastTitle>
                    {item.description && (
                      <ToastDescription>{item.description}</ToastDescription>
                    )}
                  </div>
                </div>
                <ToastClose />
              </Toast>
            </motion.div>
          );
        })}
      </AnimatePresence>
      <ToastViewport />
    </ToastProvider>
  );
}