import { CheckCircle2, Clock3, Lock, PlayCircle } from 'lucide-react';
import type { JobStatus } from '../types/studio';

export type BadgeVariant = JobStatus | 'standby';

interface StatusBadgeProps {
  variant: BadgeVariant;
  label?: string;
}

const CONFIG: Record<
  BadgeVariant,
  { defaultLabel: string; classes: string; icon: typeof PlayCircle }
> = {
  running: {
    defaultLabel: 'Đang chạy',
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200/90 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    icon: PlayCircle,
  },
  waiting_user: {
    defaultLabel: 'Chờ chủ duyệt',
    classes:
      'bg-amber-50 text-amber-800 border-amber-300/90 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700/70',
    icon: Clock3,
  },
  done: {
    defaultLabel: 'Đã xong',
    classes:
      'bg-slate-100 text-slate-700 border-slate-200/90 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
    icon: CheckCircle2,
  },
  standby: {
    defaultLabel: 'Chờ kích hoạt',
    classes:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700/80',
    icon: Lock,
  },
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  const { defaultLabel, classes, icon: Icon } = CONFIG[variant];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label ?? defaultLabel}</span>
    </span>
  );
}
