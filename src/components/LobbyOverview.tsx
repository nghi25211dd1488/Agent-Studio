import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FastForward,
  HelpCircle,
  ListOrdered,
  Pause,
  Play,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { SEAT_BY_KEY, SEATS } from '../data/studioData';
import type { Job, JobStatus, RoleKey } from '../types/studio';
import {
  calculateProgressPercent,
  formatShortDateVi,
  type PipelineAnalytics,
  type StudioStats,
} from '../utils/studioLogic';
import { StatusBadge } from './StatusBadge';

interface LobbyOverviewProps {
  stats: StudioStats;
  analytics: PipelineAnalytics;
  runningJobs: Job[];
  queuedJobs: Job[];
  isAutoPilotActive: boolean;
  onToggleAutoPilot: () => void;
  onRunSingleAutoPilotStep: () => void;
  onSelectStatusFilter: (status: JobStatus) => void;
  onSelectSeatFilter?: (roleKey: RoleKey) => void;
}

const PIPELINE_STATION_ORDER: RoleKey[] = [
  'nghien-cuu',
  'bien-kich',
  'san-xuat',
  'kiem-chung',
  'neon',
];

export function LobbyOverview({
  stats,
  analytics,
  runningJobs,
  queuedJobs,
  isAutoPilotActive,
  onToggleAutoPilot,
  onRunSingleAutoPilotStep,
  onSelectStatusFilter,
  onSelectSeatFilter,
}: LobbyOverviewProps) {
  const handleJumpToBoard = (status: JobStatus) => {
    onSelectStatusFilter(status);
    document
      .getElementById('khu-c')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpToSeatJobs = (roleKey: RoleKey) => {
    onSelectSeatFilter?.(roleKey);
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
      {/* Standardized Zone Header Bar + Auto-Pilot Pipeline Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU A
          </span>
          <h1
            id="heading-khu-a"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Sảnh &amp; Đồ thị Thông lượng Dây chuyền 6 Trạng thái
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Hoàn thành dây chuyền:{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {analytics.overallCompletionPercent}%
            </strong>{' '}
            · Chuẩn QA:{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">
              {analytics.qaCompliancePercent}%
            </strong>{' '}
            · Thời lượng thu âm:{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              ~{analytics.estimatedNarrationMinutes} phút
            </strong>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRunSingleAutoPilotStep}
              data-testid="btn-step-autopilot"
              title="Tiến thêm 1 nhịp dây chuyền tự động (bumpJobProgress / khởi chạy việc xếp hàng)"
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chạy 1 nhịp</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoPilot}
              data-testid="btn-toggle-autopilot"
              aria-pressed={isAutoPilotActive}
              title="Bật/tắt cơ chế Tự hành mô phỏng dây chuyền đa tác tử (tự động đẩy tiến độ mỗi 8 giây)"
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                isAutoPilotActive
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isAutoPilotActive ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Auto-Pilot: Đang bật (8s)</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Auto-Pilot: Tắt</span>
                </>
              )}
            </button>
          </div>
        </div>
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

      {/* Multi-Agent Topology & Bottleneck Intelligence Bar (LangGraph / CrewAI Enterprise pattern) */}
      <div
        data-testid="pipeline-topology-bar"
        className="border-b border-slate-200 bg-slate-50/40 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-950/30"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 text-xs">
          <div className="font-semibold text-slate-800 dark:text-slate-200">
            Đồ thị Dây chuyền Đa Tác tử (Agent A → Agent B) &amp; Phân tích Điểm
            nghẽn
          </div>
          {analytics.bottleneckReason && (
            <div
              data-testid="pipeline-bottleneck-banner"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Điểm chú ý: {analytics.bottleneckReason}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {PIPELINE_STATION_ORDER.map((roleKey, idx) => {
            const seat =
              SEAT_BY_KEY[roleKey] ??
              SEATS.find((s) => s.roleKey === roleKey)!;
            const load = analytics.seatWorkloads[roleKey];
            const isBottleneck = analytics.bottleneckRoleKey === roleKey;

            return (
              <div
                key={roleKey}
                className="flex items-center gap-1.5"
                data-testid={`topology-node-${roleKey}`}
              >
                <button
                  type="button"
                  onClick={() => handleJumpToSeatJobs(roleKey)}
                  className={`min-w-0 flex-1 rounded-lg border p-2.5 text-left transition-colors ${
                    seat.standby
                      ? 'border-slate-200 bg-slate-100/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
                      : isBottleneck
                        ? 'border-amber-300 bg-amber-50/60 hover:bg-amber-50 dark:border-amber-800 dark:bg-amber-950/25'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="min-w-0 truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                      {idx + 1}. {seat.shortTitle} ({seat.agentName})
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums whitespace-nowrap shrink-0 dark:text-slate-400">
                      {seat.standby ? 'Dự phòng' : `${load.utilizationPercent}% tải`}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
                    <span>Chạy: {load.activeCount}</span>
                    <span>·</span>
                    <span>Chờ: {load.queuedCount + load.waitingCount}</span>
                    <span>·</span>
                    <span>Xong: {load.doneCount}</span>
                  </div>
                </button>
                {idx < PIPELINE_STATION_ORDER.length - 1 && (
                  <ArrowRight
                    className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 lg:block"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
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
