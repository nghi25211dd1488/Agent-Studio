import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Columns3,
  ExternalLink,
  FileCheck2,
  FileText,
  HelpCircle,
  LayoutList,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import {
  POLICY_RULE_DEFINITIONS,
  SEAT_BY_KEY,
  SEATS,
} from '../data/studioData';
import type {
  Job,
  JobStatus,
  PolicyRuleCode,
  PolicyViolation,
  RoleKey,
} from '../types/studio';

const QA_RULE_SHORT_LABELS: Record<
  PolicyRuleCode,
  { categoryLabel: string; tagVi: string }
> = {
  RULE_VI_TTS_MODEL: {
    categoryLabel: 'TTS model',
    tagVi: 'ElevenLabs eleven_v4',
  },
  RULE_VOICE_FIXED: {
    categoryLabel: 'Voice fix',
    tagVi: 'Giọng cố định Dũng Anda',
  },
  RULE_EP2_BGM: {
    categoryLabel: 'Music presence',
    tagVi: 'Nhạc nền ambient từ đầu (Tập 2+)',
  },
  RULE_NO_HYDROGEN_FINAL: {
    categoryLabel: 'Final model gate',
    tagVi: 'Tách biệt Hydrogen khỏi bản cuối',
  },
};
import {
  ALL_JOB_STATUSES,
  ALL_POLICY_RULE_CODES,
  buildRelayHandoffProposal,
  buildViolationsFromSelfChecks,
  calculateProgressPercent,
  canBumpJobProgress,
  filterJobsByCriteria,
  formatShortDateVi,
  getDefaultNextRoleKey,
  getJobSelfChecks,
  groupJobsByStatus,
} from '../utils/studioLogic';
import { JOB_STATUS_META, StatusBadge } from './StatusBadge';

export type BoardFilter = 'all' | JobStatus;
export type BoardViewMode = 'list' | 'kanban';

interface DispatchBoardProps {
  jobs: Job[];
  activeFilter: BoardFilter;
  onChangeFilter: (filter: BoardFilter) => void;
  selectedRoleFilter?: RoleKey | 'all';
  onChangeRoleFilter?: (role: RoleKey | 'all') => void;
  onUpdateJobStatus: (id: string, status: JobStatus) => void;
  onBumpJobProgress: (id: string) => void;
  onSubmitForApproval: (params: {
    jobId: string;
    fromRoleKey: RoleKey;
    suggestedNextRoleKey: RoleKey;
    summary: string;
    suggestedNextBrief: string;
    artifactIds: string[];
  }) => Promise<void>;
  onRaiseQuestion: (params: {
    jobId: string;
    fromRoleKey: RoleKey;
    question: string;
    quickOptions: string[];
  }) => Promise<void>;
  onUpdateJobQaViolations: (
    jobId: string,
    violations: PolicyViolation[]
  ) => Promise<void>;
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
  selectedRoleFilter,
  onChangeRoleFilter,
  onUpdateJobStatus,
  onBumpJobProgress,
  onSubmitForApproval,
  onRaiseQuestion,
  onUpdateJobQaViolations,
}: DispatchBoardProps) {
  const [expandedPreviewJobId, setExpandedPreviewJobId] = useState<
    string | null
  >(null);
  const [expandedQaChecklistJobId, setExpandedQaChecklistJobId] = useState<
    string | null
  >('job-2');
  const [relayOverrides, setRelayOverrides] = useState<
    Record<string, RoleKey>
  >({});
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [internalRoleFilter, setInternalRoleFilter] = useState<
    RoleKey | 'all'
  >('all');
  const [viewMode, setViewMode] = useState<BoardViewMode>('list');

  const activeRoleFilter = selectedRoleFilter ?? internalRoleFilter;
  const handleRoleFilterChange = (role: RoleKey | 'all') => {
    setInternalRoleFilter(role);
    onChangeRoleFilter?.(role);
  };

  const filteredJobs = useMemo(
    () =>
      filterJobsByCriteria(jobs, {
        query: searchQuery,
        roleKey: activeRoleFilter,
      }),
    [jobs, searchQuery, activeRoleFilter]
  );

  const grouped = useMemo(
    () => groupJobsByStatus(filteredJobs),
    [filteredJobs]
  );

  const filterTabs: { id: BoardFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Tất cả', count: filteredJobs.length },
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

  const handleToggleRuleCheck = async (
    job: Job,
    ruleCode: PolicyRuleCode,
    checked: boolean
  ) => {
    const currentChecks = getJobSelfChecks(job);
    const nextChecks: Record<PolicyRuleCode, boolean> = {
      ...currentChecks,
      [ruleCode]: checked,
    };
    const nextViolations = buildViolationsFromSelfChecks(nextChecks);
    setBusyJobId(job.id);
    try {
      await onUpdateJobQaViolations(job.id, nextViolations);
    } finally {
      setBusyJobId(null);
    }
  };

  const handleVerifyAllRules = async (job: Job) => {
    setBusyJobId(job.id);
    try {
      await onUpdateJobQaViolations(job.id, []);
    } finally {
      setBusyJobId(null);
    }
  };

  const handleRelaySubmitForApproval = async (job: Job) => {
    const nextSeat =
      relayOverrides[job.id] ??
      job.nextRoleKey ??
      getDefaultNextRoleKey(job.roleKey);
    const proposal = buildRelayHandoffProposal(job, nextSeat);
    setBusyJobId(job.id);
    try {
      await onSubmitForApproval({
        jobId: job.id,
        fromRoleKey: job.roleKey,
        suggestedNextRoleKey: proposal.suggestedNextRoleKey,
        summary: proposal.summary,
        suggestedNextBrief: proposal.suggestedNextBrief,
        artifactIds: job.artifacts.map((a) => a.id),
      });
    } finally {
      setBusyJobId(null);
    }
  };

  const handleTriggerHotQuestion = async (job: Job) => {
    setBusyJobId(job.id);
    try {
      const seat = SEAT_BY_KEY[job.roleKey];
      await onRaiseQuestion({
        jobId: job.id,
        fromRoleKey: job.roleKey,
        question: `${seat?.name ?? job.roleKey} xin ý kiến về "${job.title}": Chủ studio muốn ưu tiên nhịp kể chậm sâu (-22 LUFS) hay xuất kèm bản đề cương tóm tắt chương trước khi chuyển giao?`,
        quickOptions: [
          'Ưu tiên nhịp kể chậm sâu (-22 LUFS) & chuyển giao ngay',
          'Xuất kèm bản tóm tắt chương lên Drive rồi trình duyệt',
          'Giữ nguyên cấu hình chuẩn của Studio',
        ],
      });
    } finally {
      setBusyJobId(null);
    }
  };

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
            Phòng điều phối — Máy trạng thái 6 mức · Checklist tự kiểm QA &amp; Chuyển giao Agent A → B
          </h2>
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

      {/* High-Speed Multi-Dimensional Search, Seat Filter & View Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 text-xs sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="dispatch-search-input"
              placeholder="Tìm nhanh theo tên tập (vd: Pompeii, Thợ làm bánh), ghế, trạng thái..."
              className="min-h-[32px] w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            aria-label="Lọc công việc theo ghế chuyên trách"
            data-testid="dispatch-role-filter"
            value={activeRoleFilter}
            onChange={(e) =>
              handleRoleFilterChange(e.target.value as RoleKey | 'all')
            }
            className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Tất cả 5 ghế chuyên trách</option>
            {SEATS.map((s) => (
              <option key={s.roleKey} value={s.roleKey}>
                Ghế: {s.name} ({s.roleKey})
              </option>
            ))}
          </select>

          {(searchQuery || activeRoleFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                handleRoleFilterChange('all');
              }}
              className="text-xs font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
            >
              Đặt lại bộ lọc ({filteredJobs.length}/{jobs.length})
            </button>
          )}
        </div>

        {/* View Mode Switcher: List View vs 6-Column Kanban View */}
        <div
          role="group"
          aria-label="Chuyển đổi chế độ xem Danh sách hoặc Kanban 6 cột"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            data-testid="btn-view-list"
            onClick={() => setViewMode('list')}
            className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              viewMode === 'list'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Danh sách chi tiết</span>
          </button>
          <button
            type="button"
            data-testid="btn-view-kanban"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              viewMode === 'kanban'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bảng Kanban 6 cột</span>
          </button>
        </div>
      </div>

      {/* Grouped Job Rows (List View) or 6-Column Kanban View */}
      {viewMode === 'kanban' ? (
        <div
          data-testid="dispatch-kanban-view"
          className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 xl:divide-x xl:divide-y-0 dark:divide-slate-800"
        >
          {GROUP_ORDER.map((group) => {
            const items = grouped[group.status];
            return (
              <div
                key={group.status}
                data-testid={`kanban-col-${group.status}`}
                className="flex flex-col bg-slate-50/20 dark:bg-slate-950/20"
              >
                <div
                  className={`flex items-center justify-between border-b border-slate-200 px-3 py-2 text-xs dark:border-slate-800 ${group.headerAccent}`}
                >
                  <span className="font-semibold truncate">{group.title}</span>
                  <span className="font-mono font-bold tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="flex-1 space-y-2 p-2.5">
                  {items.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-slate-400 dark:text-slate-500">
                      Trống
                    </p>
                  ) : (
                    items.map((job) => {
                      const seat = SEAT_BY_KEY[job.roleKey];
                      const percent = calculateProgressPercent(job);
                      const bumpable = canBumpJobProgress(job);
                      const selfChecks = getJobSelfChecks(job);
                      const passedCount = ALL_POLICY_RULE_CODES.filter(
                        (c) => selfChecks[c]
                      ).length;

                      return (
                        <div
                          key={job.id}
                          data-testid={`kanban-card-${job.id}`}
                          className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {seat?.shortTitle ?? job.roleKey}
                            </span>
                            <span className="font-mono tabular-nums">
                              QA {passedCount}/4
                            </span>
                          </div>
                          <div className="font-semibold leading-snug text-slate-900 dark:text-slate-100">
                            {job.title}
                          </div>
                          {percent !== null && (
                            <div className="space-y-1">
                              <div className="flex justify-between font-mono text-[10px] text-slate-500 tabular-nums">
                                <span>Tiến độ</span>
                                <span>
                                  {job.progressDone}/{job.progressTotal} ({percent}%)
                                </span>
                              </div>
                              <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  className="h-full bg-emerald-600 dark:bg-emerald-500"
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </div>
                          )}
                          <div className="flex min-w-0 items-center justify-between gap-1 pt-1">
                            <select
                              aria-label={`Đổi trạng thái nhanh cho ${job.title}`}
                              value={job.status}
                              onChange={(e) =>
                                onUpdateJobStatus(
                                  job.id,
                                  e.target.value as JobStatus
                                )
                              }
                              className="min-h-[26px] min-w-0 flex-1 truncate rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {ALL_JOB_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {JOB_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                            {bumpable && (
                              <button
                                type="button"
                                onClick={() => onBumpJobProgress(job.id)}
                                className="inline-flex min-h-[26px] shrink-0 items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                +1
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
      <div
        data-testid="dispatch-list-view"
        className="divide-y divide-slate-200 dark:divide-slate-800"
      >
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
                    const nextSeatKey =
                      relayOverrides[job.id] ??
                      job.nextRoleKey ??
                      getDefaultNextRoleKey(job.roleKey);
                    const nextSeat = SEAT_BY_KEY[nextSeatKey];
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
                    const selfChecks = getJobSelfChecks(job);
                    const passedRuleCount = ALL_POLICY_RULE_CODES.filter(
                      (code) => selfChecks[code]
                    ).length;
                    const allRulesVerified =
                      passedRuleCount === ALL_POLICY_RULE_CODES.length;
                    const hasViolations =
                      qaReport.violations.length > 0 || !allRulesVerified;
                    const isPreviewOpen = expandedPreviewJobId === job.id;
                    const isQaChecklistOpen =
                      expandedQaChecklistJobId === job.id;
                    const isBusy = busyJobId === job.id;

                    return (
                      <article
                        key={job.id}
                        data-testid={`job-card-${job.id}`}
                        className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/60 sm:px-5 dark:hover:bg-slate-800/30"
                      >
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                          {/* Left: Job Info + V2 Badges + Relay Chain */}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <StatusBadge variant={job.status} />
                              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                                <span>{seat?.name ?? job.roleKey}</span>
                                <ArrowRight
                                  className="h-3 w-3 text-slate-400"
                                  aria-hidden="true"
                                />
                                <span className="text-[#1E3A5F] dark:text-sky-400">
                                  Tiếp quản: {nextSeat?.shortTitle ?? nextSeatKey}
                                </span>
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

                            {/* V2 Metadata Strip: Revision Count + Artifacts + Interactive QA Self-Check Toggle + QA Report Badge */}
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

                              {artifacts.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedPreviewJobId(
                                      isPreviewOpen ? null : job.id
                                    )
                                  }
                                  data-testid={`btn-job-preview-${job.id}`}
                                  className="inline-flex items-center gap-1 rounded border border-[#1E3A5F]/30 bg-sky-50/70 px-2 py-0.5 font-semibold text-[#1E3A5F] transition-colors hover:bg-sky-100/80 dark:border-sky-500/40 dark:bg-sky-950/40 dark:text-sky-300"
                                >
                                  <BookOpen
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {isPreviewOpen
                                      ? 'Đóng xem & nghe thử'
                                      : 'Xem & nghe thử hiện vật'}
                                  </span>
                                </button>
                              )}

                              {/* Unified Interactive QA Status Badge with SVG Progress Ring & Expand Icon */}
                              {(() => {
                                const totalRules = ALL_POLICY_RULE_CODES.length;
                                const ringRadius = 6;
                                const ringCircumference =
                                  2 * Math.PI * ringRadius;
                                const completionRatio =
                                  totalRules > 0
                                    ? passedRuleCount / totalRules
                                    : 1;
                                const strokeDashoffset =
                                  ringCircumference * (1 - completionRatio);

                                return (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedQaChecklistJobId(
                                        isQaChecklistOpen ? null : job.id
                                      )
                                    }
                                    aria-expanded={isQaChecklistOpen}
                                    aria-label={`Mở rộng checklist kiểm chứng QA cho "${job.title}" (${passedRuleCount}/${totalRules} đạt)`}
                                    data-testid={`job-qa-badge-${job.id}`}
                                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-semibold transition-colors ${
                                      hasViolations
                                        ? 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
                                        : 'border-emerald-300 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100/80 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
                                    }`}
                                    title="Bấm để mở rộng / thu gọn checklist tự kiểm QA theo thời gian thực (TTS model, Voice fix, Music presence...)"
                                  >
                                    {/* Visual SVG Progress Ring */}
                                    <svg
                                      viewBox="0 0 16 16"
                                      aria-hidden="true"
                                      data-testid={`qa-progress-ring-${job.id}`}
                                      className="h-4 w-4 -rotate-90 shrink-0"
                                    >
                                      <circle
                                        cx="8"
                                        cy="8"
                                        r={ringRadius}
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        className="opacity-20"
                                      />
                                      <circle
                                        cx="8"
                                        cy="8"
                                        r={ringRadius}
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeDasharray={ringCircumference}
                                        strokeDashoffset={strokeDashoffset}
                                        className="transition-all duration-300"
                                      />
                                    </svg>

                                    {hasViolations ? (
                                      <ShieldAlert
                                        className="h-3 w-3 shrink-0"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <ShieldCheck
                                        className="h-3 w-3 shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}

                                    <span>
                                      {hasViolations
                                        ? `Vi phạm QA: ${qaReport.violations
                                            .map((v) => v.code)
                                            .join(', ')} (${passedRuleCount}/${totalRules})`
                                        : `QA Đạt (${qaReport.checkedBy} · ${passedRuleCount}/${totalRules})`}
                                    </span>

                                    <span
                                      data-testid={`btn-qa-checklist-${job.id}`}
                                      className="ml-0.5 inline-flex items-center rounded bg-black/5 p-0.5 dark:bg-white/10"
                                    >
                                      {isQaChecklistOpen ? (
                                        <ChevronUp
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <ChevronDown
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </span>
                                  </button>
                                );
                              })()}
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

                          {/* Right: 6-Status Selector + Bump Progress + Agent A -> Agent B Relay Submission */}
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

                            {/* Select Target Agent B & Submit for Approval (gated by QA Self-Verification Checklist) */}
                            <div className="flex items-center gap-1 rounded-lg border border-amber-300/80 bg-amber-50/60 p-0.5 dark:border-amber-700/60 dark:bg-amber-950/25">
                              <select
                                aria-label={`Chọn Agent B tiếp quản sau khi ${job.title} hoàn thành`}
                                value={nextSeatKey}
                                onChange={(e) =>
                                  setRelayOverrides((prev) => ({
                                    ...prev,
                                    [job.id]: e.target.value as RoleKey,
                                  }))
                                }
                                className="min-h-[30px] rounded-md border-0 bg-transparent px-2 py-0.5 text-[11px] font-semibold text-amber-950 focus:outline-none dark:text-amber-200"
                              >
                                {SEATS.map((s) => (
                                  <option key={s.roleKey} value={s.roleKey}>
                                    → {s.shortTitle} ({s.agentName})
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={isBusy || !allRulesVerified}
                                data-action="submitForApproval"
                                data-testid={`btn-submit-approval-${job.id}`}
                                title={
                                  allRulesVerified
                                    ? 'Action: submitForApproval (Đã tự kiểm đủ 4/4 luật QA -> Trình Chủ Studio & bàn giao sang Agent B)'
                                    : `Đã khóa trình duyệt: Cần xác nhận đủ 4/4 mục trong Checklist tự kiểm QA (hiện tại ${passedRuleCount}/4)`
                                }
                                onClick={() =>
                                  void handleRelaySubmitForApproval(job)
                                }
                                className="inline-flex min-h-[30px] items-center gap-1 rounded-md bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#162d4b] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-sky-600 dark:hover:bg-sky-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                              >
                                <Send className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  {allRulesVerified
                                    ? 'Trình duyệt & Chuyển ghế'
                                    : `Khóa trình duyệt (${passedRuleCount}/4 QA)`}
                                </span>
                              </button>
                            </div>

                            {job.status === 'running' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                data-action="raiseQuestion"
                                data-testid={`btn-raise-question-${job.id}`}
                                title="Action: raiseQuestion (Đội thi công gửi câu hỏi nóng lên Bàn Chủ Studio)"
                                onClick={() => void handleTriggerHotQuestion(job)}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-900 whitespace-nowrap transition-colors hover:bg-orange-100 disabled:opacity-50 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-200"
                              >
                                <HelpCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Hỏi chủ</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Interactive Worker QA Self-Verification Checklist Widget */}
                        {isQaChecklistOpen && (
                          <div
                            data-testid={`qa-checklist-widget-${job.id}`}
                            className={`mt-1 rounded-xl border p-3.5 text-xs transition-colors ${
                              allRulesVerified
                                ? 'border-emerald-200 bg-emerald-50/35 dark:border-emerald-800/60 dark:bg-emerald-950/15'
                                : 'border-red-300 bg-red-50/50 dark:border-red-800/70 dark:bg-red-950/20'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5 dark:border-slate-800">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                                  <ClipboardCheck
                                    className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    Checklist tự kiểm chuẩn QA trước khi trình duyệt ({passedRuleCount}/4 đạt)
                                  </span>
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                                    allRulesVerified
                                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                                      : 'bg-red-100 text-red-900 dark:bg-red-900/60 dark:text-red-200'
                                  }`}
                                >
                                  {allRulesVerified
                                    ? 'Sẵn sàng trình duyệt'
                                    : 'Chưa đủ điều kiện — Đã khóa nút Trình duyệt'}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                {!allRulesVerified && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    data-testid={`btn-verify-all-qa-${job.id}`}
                                    onClick={() => void handleVerifyAllRules(job)}
                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
                                  >
                                    <CheckSquare
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    <span>Xác nhận đạt cả 4 luật</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedQaChecklistJobId(null)
                                  }
                                  className="text-xs font-medium text-slate-500 hover:underline dark:text-slate-400"
                                >
                                  Thu gọn
                                </button>
                              </div>
                            </div>

                            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {ALL_POLICY_RULE_CODES.map((code) => {
                                const ruleDef = POLICY_RULE_DEFINITIONS[code];
                                const shortLabel = QA_RULE_SHORT_LABELS[code];
                                const isChecked = selfChecks[code];
                                return (
                                  <label
                                    key={code}
                                    data-testid={`qa-check-row-${job.id}-${code}`}
                                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-colors ${
                                      isChecked
                                        ? 'border-slate-200 bg-white hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900'
                                        : 'border-red-300 bg-white dark:border-red-800/80 dark:bg-slate-900'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      disabled={isBusy}
                                      aria-label={`Tự kiểm ${shortLabel.categoryLabel} (${ruleDef.code}): ${ruleDef.title}`}
                                      data-testid={`qa-checkbox-${job.id}-${code}`}
                                      onChange={(e) =>
                                        void handleToggleRuleCheck(
                                          job,
                                          code,
                                          e.target.checked
                                        )
                                      }
                                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
                                    />
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex flex-wrap items-center justify-between gap-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span
                                            data-testid={`qa-req-tag-${job.id}-${code}`}
                                            className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                              isChecked
                                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300'
                                                : 'bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300'
                                            }`}
                                          >
                                            {shortLabel.categoryLabel}
                                          </span>
                                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                                            {ruleDef.title}
                                          </span>
                                        </div>
                                        <code
                                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                            isChecked
                                              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                              : 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
                                          }`}
                                        >
                                          {ruleDef.code} · {isChecked ? 'Đạt' : 'Chưa đạt'}
                                        </code>
                                      </div>
                                      <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                                        {ruleDef.description}
                                      </p>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Expandable Inline Artifact Reader & Audio Preview inside DispatchBoard */}
                        {isPreviewOpen && artifacts.length > 0 && (
                          <div
                            data-testid={`job-preview-drawer-${job.id}`}
                            className="mt-1 space-y-2 rounded-xl border border-slate-200 bg-slate-50/90 p-3 dark:border-slate-800 dark:bg-slate-950/70"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                Hiện vật trạm {seat?.name ?? job.roleKey} — Xem kịch bản &amp; Nghe thử trực tiếp
                              </span>
                              <button
                                type="button"
                                onClick={() => setExpandedPreviewJobId(null)}
                                className="text-xs font-medium text-slate-500 hover:underline"
                              >
                                Đóng
                              </button>
                            </div>
                            <div className="space-y-2">
                              {artifacts.map((art) => (
                                <div
                                  key={art.id}
                                  className="rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                                >
                                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-2">
                                      {art.type === 'audio_preview' ? (
                                        <Volume2
                                          className="h-4 w-4 text-emerald-600"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <FileText
                                          className="h-4 w-4 text-[#1E3A5F] dark:text-sky-400"
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                                        {art.label}
                                      </span>
                                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                        v{art.version}
                                      </span>
                                    </div>
                                    {art.type === 'audio_preview' ? (
                                      <audio
                                        controls
                                        preload="metadata"
                                        src={art.url}
                                        aria-label={`Nghe thử ${art.label}`}
                                        className="h-8 w-full max-w-[230px]"
                                      />
                                    ) : (
                                      <a
                                        href={art.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
                                      >
                                        <span>Mở Drive</span>
                                        <ExternalLink
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                      </a>
                                    )}
                                  </div>

                                  {art.voiceMeta && (
                                    <p className="mt-1.5 font-mono text-[11px] text-emerald-800 dark:text-emerald-300">
                                      {art.voiceMeta}
                                    </p>
                                  )}

                                  {art.previewContent && (
                                    <pre className="mt-2 max-h-40 overflow-y-auto rounded border border-slate-100 bg-slate-50 p-2.5 font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                                      {art.previewContent}
                                    </pre>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}
    </section>
  );
}
