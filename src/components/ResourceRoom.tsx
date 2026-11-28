import { useState } from 'react';
import { AI_RESOURCES } from '../data/studioData';
import type { ResourceVerification } from '../types/studio';

type ResourceFilter = 'all' | 'verified' | 'expiring' | 'other';

const STATE_STYLES: Record<ResourceVerification, string> = {
  verified:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/70',
  active:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/70',
  expiring:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/70',
  limited:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function ResourceRoom() {
  const [filter, setFilter] = useState<ResourceFilter>('all');

  const filteredResources = AI_RESOURCES.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'verified') return item.verificationState === 'verified';
    if (filter === 'expiring') return item.verificationState === 'expiring';
    return (
      item.verificationState === 'limited' ||
      item.verificationState === 'active'
    );
  });

  const tabs: { id: ResourceFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Tất cả', count: AI_RESOURCES.length },
    {
      id: 'verified',
      label: 'Đã kiểm chứng',
      count: AI_RESOURCES.filter((r) => r.verificationState === 'verified')
        .length,
    },
    {
      id: 'expiring',
      label: 'Lưu ý hạn',
      count: AI_RESOURCES.filter((r) => r.verificationState === 'expiring')
        .length,
    },
    {
      id: 'other',
      label: 'Hạ tầng / Khác',
      count: AI_RESOURCES.filter(
        (r) =>
          r.verificationState === 'limited' || r.verificationState === 'active'
      ).length,
    },
  ];

  return (
    <section
      id="khu-e"
      aria-labelledby="heading-khu-e"
      className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Standardized Module Header Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU E
          </span>
          <h2
            id="heading-khu-e"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Phòng tài nguyên — 10 nguồn AI &amp; hạ tầng
          </h2>
        </div>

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
      </div>

      {/* Unified Divided 2-Column Resource Directory */}
      <div
        data-testid="resource-grid"
        className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x dark:divide-slate-800"
      >
        {filteredResources.map((resource, index) => (
          <article
            key={resource.id}
            data-testid={`resource-card-${resource.id}`}
            className="flex flex-col justify-between px-4 py-3.5 transition-colors hover:bg-slate-50/60 sm:px-5 dark:hover:bg-slate-800/30"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums dark:text-slate-500">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {resource.name}
                  </h3>
                </div>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${STATE_STYLES[resource.verificationState]}`}
                >
                  {resource.verificationLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1 pt-0.5 text-xs sm:grid-cols-2 sm:gap-3">
                <p className="text-slate-700 dark:text-slate-300">
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    Hạn mức:{' '}
                  </span>
                  {resource.quotaStatus}
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    Lưu ý:{' '}
                  </span>
                  {resource.expiryOrNote}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
