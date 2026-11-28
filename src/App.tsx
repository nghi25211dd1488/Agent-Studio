import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDispatch,
  answerQuestion,
  approveAndHandoff,
  bumpJobProgress,
  checkResourceHealth,
  deleteDispatch,
  getStudio,
  promoteDispatch,
  raiseQuestion,
  requestRevision,
  setJobPolicyViolationsForPreview,
  submitForApproval,
  updateJobStatus,
} from './api/studioActions';
import { BossDesk } from './components/BossDesk';
import { BriefIntakeDesk } from './components/BriefIntakeDesk';
import {
  CommandPaletteModal,
  type ActiveZoneId,
} from './components/CommandPaletteModal';
import { DispatchBoard, type BoardFilter } from './components/DispatchBoard';
import { LobbyOverview } from './components/LobbyOverview';
import { OfficeFloorPlan } from './components/OfficeFloorPlan';
import { ResourceRoom } from './components/ResourceRoom';
import { StudioFooter } from './components/StudioFooter';
import { StudioHeader } from './components/StudioHeader';
import type {
  ApprovalRequest,
  JobStatus,
  PolicyViolation,
  RoleKey,
  StudioData,
} from './types/studio';
import {
  computePipelineAnalytics,
  computeStudioStats,
  findNextAutoPilotAction,
  groupJobsByStatus,
} from './utils/studioLogic';

export default function App() {
  const [studio, setStudio] = useState<StudioData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [boardFilter, setBoardFilter] = useState<BoardFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleKey | 'all'>('all');
  const [activeZone, setActiveZone] = useState<ActiveZoneId>('all');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAutoPilotActive, setIsAutoPilotActive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Global keyboard shortcut: Ctrl+K / Cmd+K to open Command Palette
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const loadStudio = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const data = await getStudio();
        setStudio(data);
        if (isManualRefresh) {
          showNotice(
            'Đã đồng bộ toàn bộ dữ liệu hệ thống v2 (getStudio: jobs, dispatches, approvals, questions, presences, resources).'
          );
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [showNotice]
  );

  useEffect(() => {
    void loadStudio(false);
  }, [loadStudio]);

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('agent-studio-theme', next ? 'dark' : 'light');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const handleAddDispatch = async (
    brief: string,
    roleKey: RoleKey,
    nextRoleKey?: RoleKey
  ) => {
    const next = await addDispatch({ brief, roleKey, nextRoleKey });
    setStudio(next);
    showNotice(
      `Đã thêm brief mới vào hàng chờ tiếp nhận với chuỗi bàn giao ${roleKey} → ${nextRoleKey ?? 'san-xuat'} (addDispatch).`
    );
  };

  const handleDeleteDispatch = async (id: string) => {
    const next = await deleteDispatch({ id });
    setStudio(next);
    showNotice('Đã xóa brief khỏi hàng chờ tiếp nhận (deleteDispatch).');
  };

  const handlePromoteDispatch = async (id: string) => {
    const next = await promoteDispatch({ id });
    setStudio(next);
    showNotice(
      'Đã nâng brief thành việc mới ở trạng thái Đang xếp hàng — queued kèm chuỗi bàn giao Agent A → B (promoteDispatch).'
    );
  };

  const handleUpdateJobStatus = useCallback(
    async (id: string, status: JobStatus) => {
      const next = await updateJobStatus({ id, status });
      setStudio(next);
      showNotice(`Đã cập nhật trạng thái việc sang ${status} (updateJobStatus).`);
    },
    [showNotice]
  );

  const handleBumpJobProgress = useCallback(
    async (id: string) => {
      const next = await bumpJobProgress({ id });
      setStudio(next);
      showNotice('Đã tăng tiến độ công việc thêm 1 bước (bumpJobProgress).');
    },
    [showNotice]
  );

  const handleSubmitForApproval = async (params: {
    jobId: string;
    fromRoleKey: RoleKey;
    suggestedNextRoleKey: RoleKey;
    summary: string;
    suggestedNextBrief: string;
    artifactIds: string[];
  }) => {
    const next = await submitForApproval(params);
    setStudio(next);
    showNotice(
      `Ghế ${params.fromRoleKey} đã trình kết quả lên Bàn Chủ Studio (Khu F) để xem/nghe thử và duyệt bàn giao sang ${params.suggestedNextRoleKey} (submitForApproval).`
    );
  };

  const handleRaiseQuestion = async (params: {
    jobId: string;
    fromRoleKey: RoleKey;
    question: string;
    quickOptions: string[];
  }) => {
    const next = await raiseQuestion(params);
    setStudio(next);
    showNotice(
      `Ghế ${params.fromRoleKey} đã gửi câu hỏi nóng lên Bàn Chủ Studio (Khu F) và tạm dừng việc chờ chỉ đạo (raiseQuestion).`
    );
  };

  const handleApproveAndHandoff = async (params: {
    approvalId: string;
    targetRoleKey: RoleKey;
    overrideBrief?: string;
    autoStart: boolean;
  }) => {
    const next = await approveAndHandoff(params);
    setStudio(next);
    showNotice(
      `Đã duyệt & bàn giao việc sang ghế ${params.targetRoleKey} tiếp quản (approveAndHandoff · autoStart: ${String(params.autoStart)}).`
    );
  };

  const handleRequestRevision = async (params: {
    approvalId: string;
    feedback: string;
  }) => {
    const next = await requestRevision(params);
    setStudio(next);
    showNotice(
      'Đã gửi yêu cầu chỉnh sửa và đưa việc về trạng thái Đang chạy (requestRevision).'
    );
  };

  const handleAnswerQuestion = async (params: {
    questionId: string;
    reply: string;
  }) => {
    const next = await answerQuestion(params);
    setStudio(next);
    showNotice(
      'Đã chốt câu trả lời của Chủ Studio và tiếp tục luồng sản xuất (answerQuestion).'
    );
  };

  const handleCheckResourceHealth = useCallback(
    async (options?: { silent?: boolean }) => {
      const next = await checkResourceHealth({ providerIds: ['all'] });
      setStudio(next);
      if (!options?.silent) {
        showNotice(
          'Đã kiểm tra tình trạng sức khỏe và hạn dùng cho toàn bộ 10 nguồn AI (checkResourceHealth).'
        );
      }
    },
    [showNotice]
  );

  const handleTogglePolicyViolationPreview = async (
    jobId: string,
    violations: PolicyViolation[]
  ) => {
    const next = await setJobPolicyViolationsForPreview({ jobId, violations });
    setStudio(next);
    if (violations.length > 0) {
      showNotice(
        `Cổng QA phát hiện vi phạm (${violations.map((v) => v.code).join(', ')}) — đã khóa nút Duyệt & Chuyển đội thi công.`
      );
    } else {
      showNotice(
        'Đã xác nhận đạt đủ 4 luật cứng tại cổng Muse QA — mở khóa nút Duyệt & Chuyển đội thi công.'
      );
    }
  };

  const jobs = studio?.jobs ?? [];
  const dispatches = studio?.dispatches ?? [];
  const approvals = studio?.approvals ?? [];
  const questions = studio?.questions ?? [];
  const presences = studio?.presences ?? [];
  const resources = studio?.resources ?? [];

  const handleRunSingleAutoPilotStep = useCallback(async () => {
    const candidate = findNextAutoPilotAction(jobs);
    if (!candidate) {
      showNotice(
        'Dây chuyền Auto-Pilot: Toàn bộ việc đang chạy đã đạt 100% bước tiến độ hoặc đang chờ Chủ Studio phê duyệt.'
      );
      return;
    }

    if (candidate.type === 'bump_progress') {
      const next = await bumpJobProgress({ id: candidate.jobId });
      setStudio(next);
      showNotice(
        `Auto-Pilot (+1 bước): Đã đẩy tiến độ cho "${candidate.jobTitle}" tại ghế ${candidate.roleKey} (bumpJobProgress).`
      );
    } else {
      const next = await updateJobStatus({
        id: candidate.jobId,
        status: 'running',
      });
      setStudio(next);
      showNotice(
        `Auto-Pilot (Khởi chạy): Đã chuyển "${candidate.jobTitle}" từ xếp hàng sang Đang chạy tại ghế ${candidate.roleKey} (updateJobStatus).`
      );
    }
  }, [jobs, showNotice]);

  // Live Multi-Agent Auto-Pilot simulation timer (every 8 seconds when toggled on)
  useEffect(() => {
    if (!isAutoPilotActive) return;
    const intervalId = window.setInterval(() => {
      void handleRunSingleAutoPilotStep();
    }, 8000);
    return () => window.clearInterval(intervalId);
  }, [isAutoPilotActive, handleRunSingleAutoPilotStep]);

  const stats = useMemo(() => computeStudioStats(jobs), [jobs]);
  const grouped = useMemo(() => groupJobsByStatus(jobs), [jobs]);
  const pipelineAnalytics = useMemo(
    () => computePipelineAnalytics(jobs, questions, approvals),
    [jobs, questions, approvals]
  );

  const pendingApprovalCount = useMemo(
    () => approvals.filter((a) => a.status === 'pending').length,
    [approvals]
  );
  const openQuestionCount = useMemo(
    () => questions.filter((q) => q.status === 'open').length,
    [questions]
  );

  const zoneTabs: { id: ActiveZoneId; label: string }[] = [
    { id: 'all', label: 'Tất cả 6 phân khu' },
    {
      id: 'khu-f',
      label: `F · Bàn Chủ Studio (${pendingApprovalCount + openQuestionCount})`,
    },
    { id: 'khu-a', label: 'A · Sảnh (6 trạng thái)' },
    { id: 'khu-b', label: 'B · Phòng 3D & 5 Ghế' },
    { id: 'khu-c', label: `C · Điều phối (${jobs.length})` },
    { id: 'khu-d', label: `D · Tiếp nhận (${dispatches.length})` },
    { id: 'khu-e', label: `E · Tài nguyên (${resources.length})` },
  ];

  const handleQuickApproveFromPalette = (apr: ApprovalRequest) => {
    void handleApproveAndHandoff({
      approvalId: apr.id,
      targetRoleKey: apr.suggestedNextRoleKey,
      overrideBrief: apr.suggestedNextBrief,
      autoStart: true,
    });
  };

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <StudioHeader
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        pendingApprovalCount={pendingApprovalCount}
        openQuestionCount={openQuestionCount}
        isRefreshing={isRefreshing}
        onRefresh={() => void loadStudio(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onJumpToBossDesk={() => {
          if (activeZone !== 'all') setActiveZone('khu-f');
        }}
      />

      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        jobs={jobs}
        approvals={approvals}
        questions={questions}
        isAutoPilotActive={isAutoPilotActive}
        onToggleAutoPilot={() => setIsAutoPilotActive((prev) => !prev)}
        onRunSingleAutoPilotStep={() => void handleRunSingleAutoPilotStep()}
        onJumpToZone={(zone, anchorId) => {
          setActiveZone(zone);
          if (anchorId) {
            window.setTimeout(() => {
              document
                .getElementById(anchorId)
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 60);
          }
        }}
        onFilterBySeat={(roleKey) => {
          setRoleFilter(roleKey);
          setBoardFilter('all');
          if (activeZone !== 'all') setActiveZone('khu-c');
          window.setTimeout(() => {
            document
              .getElementById('khu-c')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        }}
        onBumpJobProgress={(jobId) => void handleBumpJobProgress(jobId)}
        onQuickApprove={handleQuickApproveFromPalette}
        onCheckResourceHealth={() => void handleCheckResourceHealth()}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        {/* Standardized Zone Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div
            role="tablist"
            aria-label="Chọn chế độ hiển thị phân khu"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {zoneTabs.map((tab) => {
              const active = activeZone === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveZone(tab.id)}
                  className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="hidden text-xs text-slate-400 xl:inline dark:text-slate-500">
            Hợp đồng v2: 6 khu · 6 trạng thái · 12 action · Phím tắt ⌘K
          </span>
        </div>

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 shadow-2xs sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {notice}
          </div>
        )}

        {isLoading ? (
          <div aria-busy="true" className="space-y-4">
            <div className="h-44 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            <div className="h-32 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* 1. KHU F — BÀN CHỦ STUDIO (Ngay dưới Header, nổi bật nhất theo Mục 3) */}
            {(activeZone === 'all' || activeZone === 'khu-f') && (
              <BossDesk
                jobs={jobs}
                approvals={approvals}
                questions={questions}
                onApproveAndHandoff={handleApproveAndHandoff}
                onRequestRevision={handleRequestRevision}
                onAnswerQuestion={handleAnswerQuestion}
                onTogglePolicyViolationPreview={
                  handleTogglePolicyViolationPreview
                }
              />
            )}

            {/* 2. KHU A — SẢNH & ĐỒ THỊ THÔNG LƯỢNG DÂY CHUYỀN 6 TRẠNG THÁI */}
            {(activeZone === 'all' || activeZone === 'khu-a') && (
              <LobbyOverview
                stats={stats}
                analytics={pipelineAnalytics}
                runningJobs={grouped.running}
                queuedJobs={grouped.queued}
                isAutoPilotActive={isAutoPilotActive}
                onToggleAutoPilot={() => setIsAutoPilotActive((prev) => !prev)}
                onRunSingleAutoPilotStep={() =>
                  void handleRunSingleAutoPilotStep()
                }
                onSelectStatusFilter={(status) => {
                  setBoardFilter(status);
                  if (activeZone !== 'all') setActiveZone('khu-c');
                }}
                onSelectSeatFilter={(roleKey) => {
                  setRoleFilter(roleKey);
                  setBoardFilter('all');
                  if (activeZone !== 'all') setActiveZone('khu-c');
                }}
              />
            )}

            {/* 3. KHU B — SƠ ĐỒ VĂN PHÒNG 5 BÀN & PHÒNG 3D (AgentPresence, bubbleText, ?, khóa Neon) */}
            {(activeZone === 'all' || activeZone === 'khu-b') && (
              <OfficeFloorPlan
                jobs={jobs}
                presences={presences}
                questions={questions}
                isDark={isDark}
              />
            )}

            {/* 4. KHU C — PHÒNG ĐIỀU PHỐI (Bảng việc 6 trạng thái + Kanban 6 cột + Tìm kiếm + Checklist QA + Agent A -> B) */}
            {(activeZone === 'all' || activeZone === 'khu-c') && (
              <DispatchBoard
                jobs={jobs}
                activeFilter={boardFilter}
                onChangeFilter={setBoardFilter}
                selectedRoleFilter={roleFilter}
                onChangeRoleFilter={setRoleFilter}
                onUpdateJobStatus={(id, status) =>
                  void handleUpdateJobStatus(id, status)
                }
                onBumpJobProgress={(id) => void handleBumpJobProgress(id)}
                onSubmitForApproval={handleSubmitForApproval}
                onRaiseQuestion={handleRaiseQuestion}
                onUpdateJobQaViolations={handleTogglePolicyViolationPreview}
              />
            )}

            {/* 5. KHU D — QUẦY TIẾP NHẬN BRIEF (Nâng brief vào trạng thái queued) */}
            {(activeZone === 'all' || activeZone === 'khu-d') && (
              <BriefIntakeDesk
                dispatches={dispatches}
                onAddDispatch={handleAddDispatch}
                onPromoteDispatch={handlePromoteDispatch}
                onDeleteDispatch={handleDeleteDispatch}
              />
            )}

            {/* 6. KHU E — PHÒNG TÀI NGUYÊN (10 nguồn, chấm sức khỏe, cảnh báo < 14 ngày, checkResourceHealth) */}
            {(activeZone === 'all' || activeZone === 'khu-e') && (
              <ResourceRoom
                resources={resources}
                onCheckResourceHealth={handleCheckResourceHealth}
              />
            )}
          </div>
        )}
      </main>

      <StudioFooter />
    </div>
  );
}
