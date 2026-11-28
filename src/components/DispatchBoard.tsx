import {
  FileCheck2,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { SEAT_BY_KEY } from '../data/studioData';
import type { Job, JobStatus } from '../types/studio';
import {
  ALL_JOB_STATUSES,
  calculateProgressPercent,
  canBumpJobProgress,
  formatShortDateVi,
  groupJobsByStatus,
} from '../utils/studioLogic';
import { JOB_STATUS_META, StatusBadge } from './StatusBadge';

export type BoardFilter = 'all' | JobStatus;

interface DispatchBoardProps {
  jobs: Job[];
  activeFilter: BoardFilter;
  onChangeFilter: (filter: BoardFilter) => void;
  onUpdateJobStatus: (id: string, status: JobStatus) => void;
  onBumpJobProgress: (id: string) => void;
}

const GROUP_ORDER: {
  status: JobStatus;
  title: string;
  headerAccent: string;
}[] = [
  {
    status: 'paused_for_input',
    title: 'Tạm dừng — chờ chủ trả lời',
    headerAccent:
      'bg-orange-50/80 text-orange-950 dark:bg-orange-950/30 dark:text-orange-200',
  },
  {
    status: 'waiting_user',
    title: 'Chờ duyệt',
    headerAccent:
      'bg-amber-50/70 text-amber-950 dark:bg-amber-950/25 dark:text-amber-200',
  },
  {
    status: 'waiting_qa',
    title: 'Đang kiểm chứng (Cổng QA)',
    headerAccent:
      'bg-purple-50/70 text-purple-950 dark:bg-purple-950/25 dark:text-purple-200',
  },
  {
    status: 'running',
    title: 'Đang chạy',
    headerAccent:
      'bg-emerald-50/60 text-emerald-950 dark:bg-emerald-950/25 dark:text-emerald-200',
  },
  {
    status: 'queued',
    title: 'Đang xếp hàng',
    headerAccent:
      'bg-sky-50/60 text-sky-950 dark:bg-sky-950/25 dark:text-sky-200',
  },
  {
    status: 'done',
    title: 'Đã xong',
    headerAccent:
      'bg-slate-50/70 text-slate-800 dark:bg-slate-950/40 dark:text-slate-300',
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
    { id: 'queued', label: 'Đang xếp hàng', count: grouped.queued.length },
    { id: 'running', label: 'Đang chạy', count: grouped.running.length },
    {
      id: 'waiting_qa',
      label: 'Đang kiểm chứng',
      count: grouped.waiting_qa.length,
    },
    {
      id: 'paused_for_input',
      label: 'Tạm dừng chờ trả lời',
      count: grouped.paused_for_input.length,
    },
    {
      id: 'waiting_user',
      label: 'Chờ duyệt',
      count: grouped.waiting_user.length,
    },
    { id: 'done', label: 'Đã xong', count: grouped.done.length },
  ];

  const visibleGroups =
    activeFilter === 'all'
      ? GROUP_ORDER.filter(
          (g) =>
            grouped[g.status].length > 0 ||
            g.status === 'running' ||
            g.status === 'waiting_user' ||
            g.status === 'done'
        )
      : GROUP_ORDER.filter((g) => g.status === activeFilter);

  return (
    <section
      id="khu-c"
      aria-labelledby="heading-khu-c"
      className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Standardized Module Header Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 xl:flex-row xl:items-center xl:justify-between dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU C
          </span>
          <h2
            id="heading-khu-c"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Phòng điều phối — Máy trạng thái 6 mức &amp; Cổng QA
          </h2>
          <span className="hidden text-xs text-slate-400 2xl:inline dark:text-slate-500">
            (updateJobStatus · bumpJobProgress)
          </span>
        </div>

        {/* 6-State Segmented Filter Control */}
        <div
          role="tablist"
          aria-label="Lọc bảng việc theo 6 trạng thái"
          className="flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-950"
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

      {/* Grouped Job Rows */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {visibleGroups.map((group) => {
          const items = grouped[group.status];

          return (
            <div
              key={group.status}
              data-testid={`job-group-${group.status}`}
            >
              <div
                className={`flex items-center justify-between px-4 py-2 text-xs sm:px-5 ${group.headerAccent}`}
              >
                <span className="font-semibold">{group.title}</span>
                <span className="font-mono tabular-nums opacity-80">
                  {items.length} việc
                </span>
              </div>

              {items.length === 0 ? (
                <div className="px-4 py-4 text-xs text-slate-500 sm:px-5 dark:text-slate-400">
                  Không có việc nào ở trạng thái “{group.title}”.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {items.map((job) => {
                    const seat = SEAT_BY_KEY[job.roleKey];
                    const percent = calculateProgressPercent(job);
                    const bumpable = canBumpJobProgress(job);
                    const artifacts = job.artifacts ?? [];
                    const latestVersion =
                      artifacts.length > 0
                        ? Math.max(...artifacts.map((a) => a.version))
                        : null;
                    const qaReport = job.qaReport ?? {
                      passed: true,
                      checkedBy: 'kiem-chung',
                      violations: [],
                    };
                    const hasViolations = qaReport.violations.length > 0;

                    return (
                      <article
                        key={job.id}
                        data-testid={`job-card-${job.id}`}
                        className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/60 sm:px-5 lg:flex-row lg:items-start lg:justify-between dark:hover:bg-slate-800/30"
                      >
                        {/* Left: Job Info + V2 Badges (revisionCount, artifacts, qaReport) */}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <StatusBadge variant={job.status} />
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {seat?.name ?? job.roleKey}
                            </span>
                            <span className="font-mono text-slate-400 dark:text-slate-500">
                              ({job.roleKey})
                            </span>
                            {job.episodeNumber && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                Tập {job.episodeNumber}
                                {job.language ? ` · ${job.language}` : ''}
                              </span>
                            )}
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

                          {/* V2 Metadata Strip: Revision Count + Artifacts + QA Report Badge */}
                          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                            <span
                              data-testid={`job-revision-${job.id}`}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                            >
                              <RotateCcw
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>Số lần sửa: {job.revisionCount ?? 0}</span>
                            </span>

                            <span
                              data-testid={`job-artifacts-${job.id}`}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                            >
                              <FileCheck2
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>
                                Hiện vật: {artifacts.length}
                                {latestVersion !== null
                                  ? ` (mới nhất v${latestVersion})`
                                  : ''}
                              </span>
                            </span>

                            {hasViolations ? (
                              <span
                                data-testid={`job-qa-badge-${job.id}`}
                                className="inline-flex items-center gap-1 rounded border border-red-300 bg-red-50 px-2 py-0.5 font-medium text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                              >
                                <ShieldAlert
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>
                                  Vi phạm QA:{' '}
                                  {qaReport.violations
                                    .map((v) => v.code)
                                    .join(', ')}
                                </span>
                              </span>
                            ) : (
                              <span
                                data-testid={`job-qa-badge-${job.id}`}
                                className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300"
                              >
                                <ShieldCheck
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>
                                  QA Đạt ({qaReport.checkedBy})
                                </span>
                              </span>
                            )}
                          </div>

                          {(percent !== null ||
                            job.status === 'running' ||
                            job.status === 'queued') && (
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
                                      : job.status === 'queued'
                                        ? 'bg-sky-500 dark:bg-sky-400'
                                        : 'bg-slate-500 dark:bg-slate-400'
                                  }`}
                                  style={{
                                    width:
                                      percent !== null
                                        ? `${percent}%`
                                        : job.status === 'queued'
                                          ? '10%'
                                          : '35%',
                                  }}
                                />
                              </div>
                              <span className="font-mono text-xs font-medium text-slate-700 tabular-nums shrink-0 dark:text-slate-300">
                                {percent !== null
                                  ? `${job.progressDone}/${job.progressTotal} ${job.progressLabel}`
                                  : job.status === 'queued'
                                    ? 'Chờ chạy'
                                    : 'Đang xử lý'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Right: 6-Status Selector + Bump Progress Action */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <span className="sr-only">
                              Đổi trạng thái cho {job.title}
                            </span>
                            <select
                              aria-label={`Đổi trạng thái cho ${job.title}`}
                              data-action="updateJobStatus"
                              value={job.status}
                              onChange={(e) =>
                                onUpdateJobStatus(
                                  job.id,
                                  e.target.value as JobStatus
                                )
                              }
                              className="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {ALL_JOB_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {JOB_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                          </label>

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
