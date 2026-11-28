import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, AlertTriangle, CalendarClock, Clock } from 'lucide-react';
import type { ResourceHealthStatus, ResourceProvider } from '../types/studio';
import {
  computeDaysUntilExpiry,
  formatDateOnlyVi,
  formatShortDateVi,
} from '../utils/studioLogic';

type ResourceFilter = 'all' | 'healthy' | 'expiring_soon';

/** 60-minute automated health check interval in milliseconds */
export const AUTO_HEALTH_REFRESH_INTERVAL_MS = 60 * 60 * 1000;

interface ResourceRoomProps {
  resources: ResourceProvider[];
  onCheckResourceHealth: (options?: { silent?: boolean }) => Promise<void>;
  /** Optional override for testing automated interval triggers */
  autoRefreshIntervalMs?: number;
}

const HEALTH_DOT: Record<
  ResourceHealthStatus,
  { dotClass: string; badgeClass: string; label: string }
> = {
  healthy: {
    dotClass: 'bg-emerald-500',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/70',
    label: 'Khỏe mạnh',
  },
  warning: {
    dotClass: 'bg-amber-500',
    badgeClass:
      'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700/70',
    label: 'Cảnh báo / Lưu ý',
  },
  expired: {
    dotClass: 'bg-red-500',
    badgeClass:
      'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
    label: 'Hết hạn',
  },
};

export function ResourceRoom({
  resources,
  onCheckResourceHealth,
  autoRefreshIntervalMs = AUTO_HEALTH_REFRESH_INTERVAL_MS,
}: ResourceRoomProps) {
  const [filter, setFilter] = useState<ResourceFilter>('all');
  const [isChecking, setIsChecking] = useState(false);
  const [lastAutoSyncAt, setLastAutoSyncAt] = useState<string>(() =>
    new Date().toISOString()
  );

  const onCheckRef = useRef(onCheckResourceHealth);
  useEffect(() => {
    onCheckRef.current = onCheckResourceHealth;
  }, [onCheckResourceHealth]);

  const runHealthRefresh = useCallback(async (silent: boolean) => {
    setIsChecking(true);
    try {
      await onCheckRef.current({ silent });
      setLastAutoSyncAt(new Date().toISOString());
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Automated 60-minute timer effect (plus immediate initial sync on mount)
  useEffect(() => {
    void runHealthRefresh(true);

    const intervalId = window.setInterval(() => {
      void runHealthRefresh(true);
    }, autoRefreshIntervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [autoRefreshIntervalMs, runHealthRefresh]);

  const handleManualCheckHealth = async () => {
    await runHealthRefresh(false);
  };

  const isExpiringWithin14Days = (res: ResourceProvider) => {
    const days = computeDaysUntilExpiry(res.expiresAt);
    return days !== null && days < 14;
  };

  const filteredResources = resources.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'healthy') return item.healthStatus === 'healthy';
    return isExpiringWithin14Days(item) || item.healthStatus !== 'healthy';
  });

  const expiringSoonCount = resources.filter(isExpiringWithin14Days).length;

  const tabs: { id: ResourceFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Tất cả', count: resources.length },
    {
      id: 'healthy',
      label: 'Khỏe mạnh',
      count: resources.filter((r) => r.healthStatus === 'healthy').length,
    },
    {
      id: 'expiring_soon',
      label: 'Cảnh báo / < 14 ngày',
      count: resources.filter(
        (r) => isExpiringWithin14Days(r) || r.healthStatus !== 'healthy'
      ).length,
    },
  ];

  return (
    <section
      id="khu-e"
      aria-labelledby="heading-khu-e"
      className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Standardized Module Header Bar + Auto-Refresh Status & checkResourceHealth Button */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU E
          </span>
          <h2
            id="heading-khu-e"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Phòng tài nguyên — 10 nguồn AI (Sức khỏe &amp; Hạn dùng)
          </h2>
          {expiringSoonCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              <span>{expiringSoonCount} nguồn còn &lt; 14 ngày</span>
            </span>
          )}
          <span
            data-testid="resource-auto-refresh-badge"
            title={`Chu kỳ tự động kiểm tra sức khỏe mỗi 60 phút · Đồng bộ gần nhất: ${formatShortDateVi(lastAutoSyncAt)}`}
            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/80 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>Tự động kiểm tra: mỗi 60 phút</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Lọc danh mục nguồn AI"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-950"
          >
            {tabs.map((tab) => {
              const selected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selected
                      ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}{' '}
                  <span className="font-mono tabular-nums opacity-80">
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isChecking}
            onClick={() => void handleManualCheckHealth()}
            data-action="checkResourceHealth"
            title='Action: checkResourceHealth({ providerIds: ["all"] })'
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#162d4b] disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <Activity
              className={`h-3.5 w-3.5 ${isChecking ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
            <span>Kiểm tra nguồn AI</span>
          </button>
        </div>
      </div>

      {/* Unified Divided 2-Column Resource Directory (vaultSecretRef strictly omitted) */}
      <div
        data-testid="resource-grid"
        className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x dark:divide-slate-800"
      >
        {filteredResources.map((resource, index) => {
          const healthMeta = HEALTH_DOT[resource.healthStatus];
          const daysLeft = computeDaysUntilExpiry(resource.expiresAt);
          const isUnder14Days = daysLeft !== null && daysLeft < 14;

          return (
            <article
              key={resource.id}
              data-testid={`resource-card-${resource.id}`}
              className={`flex flex-col justify-between px-4 py-3.5 transition-colors sm:px-5 ${
                isUnder14Days
                  ? 'bg-amber-50/30 dark:bg-amber-950/10'
                  : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      data-testid={`health-dot-${resource.id}`}
                      title={`Trạng thái sức khỏe: ${healthMeta.label}`}
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${healthMeta.dotClass}`}
                    />
                    <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums dark:text-slate-500">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {resource.name}
                    </h3>
                  </div>

                  <span
                    className={`rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${healthMeta.badgeClass}`}
                  >
                    {healthMeta.label}
                  </span>
                </div>

                {/* Prominent < 14 Days Expiry Warning Banner */}
                {isUnder14Days && (
                  <div
                    data-testid={`expiry-warning-${resource.id}`}
                    className="flex items-center gap-1.5 rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
                  >
                    <AlertTriangle
                      className="h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400"
                      aria-hidden="true"
                    />
                    <span>
                      Cảnh báo hạn dùng: chỉ còn {daysLeft} ngày (hết hạn{' '}
                      {formatDateOnlyVi(resource.expiresAt)})
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-1 pt-0.5 text-xs sm:grid-cols-2 sm:gap-3">
                  <p className="text-slate-700 dark:text-slate-300">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      Hạn mức:{' '}
                    </span>
                    {resource.quotaSummary}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      Lưu ý:{' '}
                    </span>
                    {resource.warningNote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <CalendarClock className="h-3 w-3" aria-hidden="true" />
                    <span>
                      Hạn dùng: {formatDateOnlyVi(resource.expiresAt)}
                    </span>
                  </span>
                  <span className="tabular-nums">
                    Kiểm tra gần nhất: {formatShortDateVi(resource.lastVerifiedAt)}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
