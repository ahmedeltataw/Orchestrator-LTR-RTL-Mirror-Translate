import * as React from 'react';
import { cn } from '../lib/utils';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'section' | 'article';
}

export function GlassCard({ className, as: Tag = 'div', children, ...props }: GlassCardProps) {
  return (
    <Tag className={cn('bg-glass-bg backdrop-blur-xl border border-glass-border shadow-2xl rounded-2xl p-3 transition-all duration-300 ease-in-out', className)} {...props}>
      {children}
    </Tag>
  );
}