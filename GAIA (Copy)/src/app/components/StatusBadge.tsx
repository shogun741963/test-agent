import React from 'react';
import { CheckCircle2, XCircle, Clock, Loader2, FileText } from 'lucide-react';
import { PipelineStatus } from '../store/AppContext';

interface StatusBadgeProps {
  status: PipelineStatus | 'connected' | 'disconnected' | 'testing';
  size?: 'sm' | 'md';
}

const STATUS_CONFIG = {
  success:      { label: 'Success',      color: 'text-emerald-400', bg: 'bg-emerald-400/10', icon: CheckCircle2 },
  running:      { label: 'Running',      color: 'text-primary',     bg: 'bg-primary/10',     icon: Loader2 },
  failed:       { label: 'Failed',       color: 'text-destructive', bg: 'bg-destructive/10', icon: XCircle },
  pending:      { label: 'Pending',      color: 'text-amber-400',   bg: 'bg-amber-400/10',   icon: Clock },
  draft:        { label: 'Draft',        color: 'text-muted-foreground', bg: 'bg-muted',     icon: FileText },
  connected:    { label: 'Connected',    color: 'text-emerald-400', bg: 'bg-emerald-400/10', icon: CheckCircle2 },
  disconnected: { label: 'Disconnected', color: 'text-destructive', bg: 'bg-destructive/10', icon: XCircle },
  testing:      { label: 'Testing',      color: 'text-amber-400',   bg: 'bg-amber-400/10',   icon: Loader2 },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  const isSpinning = status === 'running' || status === 'testing';
  const px = size === 'sm' ? 'px-1.5 py-0.5' : 'px-2 py-1';

  return (
    <span className={`inline-flex items-center gap-1.5 ${px} rounded-full ${cfg.bg} ${cfg.color} text-xs`}>
      <Icon size={12} className={isSpinning ? 'animate-spin' : ''} />
      {cfg.label}
    </span>
  );
}
