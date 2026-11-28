import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  PlayCircle,
} from 'lucide-react';
import { SEAT_BY_KEY } from '../data/studioData';
import type { Job, JobStatus } from '../types/studio';
import {
  calculateProgressPercent,
  formatShortDateVi,
  type StudioStats,
} from '../utils/studioLogic';
import { StatusBadge } from './StatusBadge';

interface LobbyOverviewProps {
  stats: StudioStats;
  runningJobs: Job[];
  waitingJobs: Job[];
  onSelectStatusFilter: (status: JobStatus) => void;
}

export function LobbyOverview({
  stats,
  runningJobs,
  waitingJobs,
  onSelectStatusFilter,
}: LobbyOverviewProps) {
  const handleJumpToBoard = (status: JobStatus) => {
    onSelectStatusFilter(status);
    document
      .getElementById('khu-c')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="khu-a"
      aria-labelledby="heading-khu-a"
      className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Standardized Zone Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU A
          </span>
          <h1
            id="heading-khu-a"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Sảnh &amp; Bảng trạng thái trực tiếp
          </h1>
        </div>
        <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
          Tổng cộng {stats.total} việc sản xuất
        </p>
      </div>

      {/* 3 Standardized Horizontal KPI Tiles */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 border-b border-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
        <button
          type="button"
          onClick={() => handleJumpToBoard('running')}
          data-testid="kpi-running"
          className="group flex items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-slate-50 sm:px-5 dark:hover:bg-slate-800/50"
        >
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <PlayCircle
                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>Đang chạy</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
              {stats.running}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 group-hover:underline dark:text-emerald-400">
            <span>Xem việc</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleJumpToBoard('waiting_user')}
          data-testid="kpi-waiting"
          className={`group flex items-center justify-between px-4 py-3.5 text-left transition-colors sm:px-5 ${
            stats.waitingUser > 0
              ? 'bg-amber-50/50 hover:bg-amber-50 dark:bg-amber-950/20 dark:hover:bg-amber-950/35'
              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
              <Clock3
                className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>Chờ chủ duyệt</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-800 tabular-nums dark:text-amber-300">
              {stats.waitingUser}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 group-hover:underline dark:text-amber-300">
            <span>Xử lý ngay</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleJumpToBoard('done')}
          data-testid="kpi-done"
          className="group flex items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-slate-50 sm:px-5 dark:hover:bg-slate-800/50"
        >
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <CheckCircle2
                className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <span>Đã hoàn thành</span>
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
              {stats.done}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 group-hover:underline dark:text-slate-400">
            <span>Danh sách</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Unified Live Activity Feed (Waiting Approval + Running Progress) */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {waitingJobs.map((job) => (
          <div
            key={job.id}
            role="region"
            aria-label="Việc đang chờ chủ studio duyệt"
            className="flex flex-col gap-2.5 bg-amber-50/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:bg-amber-950/15"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div className="min-w-0 text-xs sm:text-sm">
                <span className="font-semibold text-amber-950 dark:text-amber-100">
                  {job.title}
                </span>
                <span className="ml-2 text-xs text-amber-800 dark:text-amber-300">
                  · {SEAT_BY_KEY[job.roleKey]?.name ?? job.roleKey}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleJumpToBoard('waiting_user')}
              className="inline-flex min-h-[32px] items-center justify-center self-start rounded-md bg-amber-700 px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-amber-800 sm:self-auto dark:bg-amber-600 dark:hover:bg-amber-500"
            >
              Mở điều phối
            </button>
          </div>
        ))}

        {runningJobs.length === 0 ? (
          <div className="px-4 py-4 text-xs text-slate-500 sm:px-5 dark:text-slate-400">
            Hiện không có việc nào đang chạy trực tiếp.
          </div>
        ) : (
          runningJobs.map((job) => {
            const seat = SEAT_BY_KEY[job.roleKey];
            const percent = calculateProgressPercent(job);

            return (
              <div
                key={job.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge variant="running" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      {seat?.name ?? job.roleKey}
                    </span>
                    <span className="font-mono text-xs text-slate-400 dark:text-slate-500">
                      ({job.roleKey})
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums dark:text-slate-500">
                      · {formatShortDateVi(job.updatedAt)}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {job.title}
                  </h2>
                </div>

                {/* Compact Inline Progress */}
                <div className="w-full shrink-0 space-y-1 lg:w-72">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Tiến độ</span>
                    <span className="font-mono font-medium text-slate-700 tabular-nums dark:text-slate-200">
                      {percent !== null
                        ? `${job.progressDone}/${job.progressTotal} ${job.progressLabel} (${percent}%)`
                        : 'Đang xử lý'}
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    role="progressbar"
                    aria-label={`Tiến độ ${job.title}`}
                    aria-valuemin={0}
                    aria-valuemax={percent !== null ? job.progressTotal : 100}
                    aria-valuenow={percent !== null ? job.progressDone : 35}
                  >
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-200 dark:bg-emerald-500"
                      style={{
                        width: percent !== null ? `${percent}%` : '35%',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
