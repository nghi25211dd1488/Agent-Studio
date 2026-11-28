import {
  CheckCircle2,
  Clock3,
  HelpCircle,
  ListOrdered,
  PlayCircle,
  ShieldCheck,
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
  queuedJobs: Job[];
  onSelectStatusFilter: (status: JobStatus) => void;
}

export function LobbyOverview({
  stats,
  runningJobs,
  queuedJobs,
  onSelectStatusFilter,
}: LobbyOverviewProps) {
  const handleJumpToBoard = (status: JobStatus) => {
    onSelectStatusFilter(status);
    document
      .getElementById('khu-c')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const statTiles: {
    status: JobStatus;
    testId: string;
    label: string;
    count: number;
    icon: typeof PlayCircle;
    accentClass: string;
    tileBgClass: string;
  }[] = [
    {
      status: 'queued',
      testId: 'kpi-queued',
      label: 'Đang xếp hàng',
      count: stats.queued,
      icon: ListOrdered,
      accentClass: 'text-sky-700 dark:text-sky-300',
      tileBgClass: 'hover:bg-sky-50/50 dark:hover:bg-sky-950/25',
    },
    {
      status: 'running',
      testId: 'kpi-running',
      label: 'Đang chạy',
      count: stats.running,
      icon: PlayCircle,
      accentClass: 'text-emerald-700 dark:text-emerald-400',
      tileBgClass: 'hover:bg-emerald-50/50 dark:hover:bg-emerald-950/25',
    },
    {
      status: 'waiting_qa',
      testId: 'kpi-waiting-qa',
      label: 'Đang kiểm chứng',
      count: stats.waitingQa,
      icon: ShieldCheck,
      accentClass: 'text-purple-700 dark:text-purple-300',
      tileBgClass: 'hover:bg-purple-50/50 dark:hover:bg-purple-950/25',
    },
    {
      status: 'paused_for_input',
      testId: 'kpi-paused',
      label: 'Tạm dừng — chờ chủ trả lời',
      count: stats.pausedForInput,
      icon: HelpCircle,
      accentClass: 'text-orange-800 dark:text-orange-300',
      tileBgClass: 'hover:bg-orange-50/60 dark:hover:bg-orange-950/25',
    },
    {
      status: 'waiting_user',
      testId: 'kpi-waiting',
      label: 'Chờ duyệt',
      count: stats.waitingUser,
      icon: Clock3,
      accentClass: 'text-amber-800 dark:text-amber-300',
      tileBgClass:
        stats.waitingUser > 0
          ? 'bg-amber-50/40 hover:bg-amber-50/80 dark:bg-amber-950/15 dark:hover:bg-amber-950/30'
          : 'hover:bg-amber-50/40 dark:hover:bg-amber-950/20',
    },
    {
      status: 'done',
      testId: 'kpi-done',
      label: 'Đã xong',
      count: stats.done,
      icon: CheckCircle2,
      accentClass: 'text-slate-700 dark:text-slate-300',
      tileBgClass: 'hover:bg-slate-50 dark:hover:bg-slate-800/50',
    },
  ];

  const activePipelineJobs = [...runningJobs, ...queuedJobs];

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
            Sảnh &amp; Bảng trạng thái 6 mức thời gian thực
          </h1>
        </div>
        <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
          Tổng cộng {stats.total} việc trên hệ thống
        </p>
      </div>

      {/* 6-State KPI Counter Grid (Section 2.1 & Section 5) */}
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 border-b border-slate-200 sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
        {statTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.status}
              type="button"
              onClick={() => handleJumpToBoard(tile.status)}
              data-testid={tile.testId}
              className={`flex flex-col justify-between p-3.5 text-left transition-colors ${tile.tileBgClass}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-medium text-slate-600 line-clamp-1 dark:text-slate-300">
                  {tile.label}
                </span>
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${tile.accentClass}`}
                  aria-hidden="true"
                />
              </div>
              <p
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${tile.accentClass}`}
              >
                {tile.count}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Running + Queued Pipeline List with Progress Bars */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        <div className="flex items-center justify-between bg-slate-50/50 px-4 py-2 text-xs sm:px-5 dark:bg-slate-950/40">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Luồng đang chạy &amp; đang xếp hàng (running + queued)
          </span>
          <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
            {activePipelineJobs.length} việc
          </span>
        </div>

        {activePipelineJobs.length === 0 ? (
          <div className="px-4 py-4 text-xs text-slate-500 sm:px-5 dark:text-slate-400">
            Hiện không có việc nào ở trạng thái đang chạy hoặc đang xếp hàng.
          </div>
        ) : (
          activePipelineJobs.map((job) => {
            const seat = SEAT_BY_KEY[job.roleKey];
            const percent = calculateProgressPercent(job);

            return (
              <div
                key={job.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge variant={job.status} />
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

                {/* Progress Bar */}
                <div className="w-full shrink-0 space-y-1 lg:w-72">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Tiến độ</span>
                    <span className="font-mono font-medium text-slate-700 tabular-nums dark:text-slate-200">
                      {percent !== null
                        ? `${job.progressDone}/${job.progressTotal} ${job.progressLabel} (${percent}%)`
                        : job.status === 'queued'
                          ? 'Chờ khởi chạy (0%)'
                          : 'Đang xử lý'}
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    role="progressbar"
                    aria-label={`Tiến độ ${job.title}`}
                    aria-valuemin={0}
                    aria-valuemax={percent !== null ? job.progressTotal : 100}
                    aria-valuenow={
                      percent !== null
                        ? job.progressDone
                        : job.status === 'queued'
                          ? 8
                          : 38
                    }
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        job.status === 'queued'
                          ? 'bg-sky-500 dark:bg-sky-400'
                          : 'bg-emerald-600 dark:bg-emerald-500'
                      }`}
                      style={{
                        width:
                          percent !== null
                            ? `${percent}%`
                            : job.status === 'queued'
                              ? '8%'
                              : '38%',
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
