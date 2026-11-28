import { Plus } from 'lucide-react';
import { SEAT_BY_KEY } from '../data/studioData';
import type { Job, JobStatus } from '../types/studio';
import {
  calculateProgressPercent,
  canBumpJobProgress,
  formatShortDateVi,
  groupJobsByStatus,
} from '../utils/studioLogic';
import { StatusBadge } from './StatusBadge';

export type BoardFilter = 'all' | JobStatus;

interface DispatchBoardProps {
  jobs: Job[];
  activeFilter: BoardFilter;
  onChangeFilter: (filter: BoardFilter) => void;
  onUpdateJobStatus: (id: string, status: JobStatus) => void;
  onBumpJobProgress: (id: string) => void;
}

const STATUS_OPTIONS: { value: JobStatus; label: string }[] = [
  { value: 'running', label: 'Đang chạy' },
  { value: 'waiting_user', label: 'Chờ duyệt' },
  { value: 'done', label: 'Đã xong' },
];

const GROUP_META: {
  status: JobStatus;
  title: string;
}[] = [
  {
    status: 'waiting_user',
    title: 'Chờ chủ studio duyệt',
  },
  {
    status: 'running',
    title: 'Đang chạy',
  },
  {
    status: 'done',
    title: 'Đã xong',
  },
];

export function DispatchBoard({
  jobs,
  activeFilter,
  onChangeFilter,
  onUpdateJobStatus,
  onBumpJobProgress,
}: DispatchBoardProps) {
  const grouped = groupJobsByStatus(jobs);

  const filterTabs: { id: BoardFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Tất cả', count: jobs.length },
    {
      id: 'waiting_user',
      label: 'Chờ duyệt',
      count: grouped.waiting_user.length,
    },
    { id: 'running', label: 'Đang chạy', count: grouped.running.length },
    { id: 'done', label: 'Đã xong', count: grouped.done.length },
  ];

  const visibleGroups =
    activeFilter === 'all'
      ? GROUP_META
      : GROUP_META.filter((g) => g.status === activeFilter);

  return (
    <section
      id="khu-c"
      aria-labelledby="heading-khu-c"
      className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Standardized Module Header Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU C
          </span>
          <h2
            id="heading-khu-c"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Phòng điều phối &amp; Bảng theo dõi công việc
          </h2>
          <span className="hidden text-xs text-slate-400 xl:inline dark:text-slate-500">
            (updateJobStatus · bumpJobProgress)
          </span>
        </div>

        {/* Segmented Filter Control */}
        <div
          role="tablist"
          aria-label="Lọc bảng việc theo trạng thái"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-950"
        >
          {filterTabs.map((tab) => {
            const selected = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onChangeFilter(tab.id)}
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

      {/* Standardized Grouped Job Rows */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {visibleGroups.map((group) => {
          const items = grouped[group.status];
          const isWaitingGroup = group.status === 'waiting_user';

          return (
            <div
              key={group.status}
              data-testid={`job-group-${group.status}`}
            >
              {/* Compact Group Subheader */}
              <div className="flex items-center justify-between bg-slate-50/50 px-4 py-2 text-xs sm:px-5 dark:bg-slate-950/40">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {group.title}
                </span>
                <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                  {items.length} việc
                </span>
              </div>

              {items.length === 0 ? (
                <div className="px-4 py-4 text-xs text-slate-500 sm:px-5 dark:text-slate-400">
                  Không có việc nào trong nhóm “{group.title}”.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {items.map((job) => {
                    const seat = SEAT_BY_KEY[job.roleKey];
                    const percent = calculateProgressPercent(job);
                    const bumpable = canBumpJobProgress(job);

                    return (
                      <article
                        key={job.id}
                        data-testid={`job-card-${job.id}`}
                        className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:px-5 lg:flex-row lg:items-center lg:justify-between ${
                          isWaitingGroup
                            ? 'bg-amber-50/35 dark:bg-amber-950/15'
                            : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                        }`}
                      >
                        {/* Left: Job Info + Inline Progress */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <StatusBadge variant={job.status} />
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {seat?.name ?? job.roleKey}
                            </span>
                            <span className="font-mono text-slate-400 dark:text-slate-500">
                              ({job.roleKey})
                            </span>
                            <span className="text-slate-400 tabular-nums dark:text-slate-500">
                              · {formatShortDateVi(job.updatedAt)}
                            </span>
                          </div>

                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                            {job.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {job.detail}
                          </p>

                          {(percent !== null || job.status === 'running') && (
                            <div className="flex max-w-md items-center gap-3 pt-1">
                              <div
                                className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                                role="progressbar"
                                aria-label={`Tiến độ công việc ${job.title}`}
                                aria-valuemin={0}
                                aria-valuemax={
                                  percent !== null ? job.progressTotal : 100
                                }
                                aria-valuenow={
                                  percent !== null ? job.progressDone : 35
                                }
                              >
                                <div
                                  className={`h-full rounded-full transition-all duration-200 ${
                                    job.status === 'running'
                                      ? 'bg-emerald-600 dark:bg-emerald-500'
                                      : job.status === 'waiting_user'
                                        ? 'bg-amber-600 dark:bg-amber-500'
                                        : 'bg-slate-500 dark:bg-slate-400'
                                  }`}
                                  style={{
                                    width:
                                      percent !== null ? `${percent}%` : '35%',
                                  }}
                                />
                              </div>
                              <span className="font-mono text-xs font-medium text-slate-700 tabular-nums shrink-0 dark:text-slate-300">
                                {percent !== null
                                  ? `${job.progressDone}/${job.progressTotal} ${job.progressLabel}`
                                  : 'Đang xử lý'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Right: Compact Action Controls */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
                            role="group"
                            aria-label={`Đổi trạng thái cho ${job.title}`}
                          >
                            {STATUS_OPTIONS.map((option) => {
                              const isCurrent = job.status === option.value;
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  disabled={isCurrent}
                                  data-action="updateJobStatus"
                                  title={`Action: updateJobStatus → ${option.value}`}
                                  aria-label={`Chuyển "${job.title}" sang ${option.label}`}
                                  onClick={() =>
                                    onUpdateJobStatus(job.id, option.value)
                                  }
                                  className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                                    isCurrent
                                      ? 'bg-[#1E3A5F] text-white shadow-2xs dark:bg-sky-600'
                                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  {option.label}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            disabled={!bumpable}
                            data-action="bumpJobProgress"
                            title={
                              bumpable
                                ? 'Action: bumpJobProgress (+1 bước)'
                                : job.progressTotal <= 0
                                  ? 'Action: bumpJobProgress (việc chưa chia bước)'
                                  : 'Action: bumpJobProgress (đã đạt tối đa)'
                            }
                            aria-label={`Tăng 1 tiến độ cho "${job.title}"`}
                            onClick={() => onBumpJobProgress(job.id)}
                            className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>+1 {job.progressLabel || 'tiến độ'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
