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
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { DispatchBoard, type BoardFilter } from './components/DispatchBoard';
import { LobbyOverview } from './components/LobbyOverview';
import { OfficeFloorPlan } from './components/OfficeFloorPlan';
import {
  AUTO_HEALTH_REFRESH_INTERVAL_MS,
  ResourceRoom,
} from './components/ResourceRoom';
import { SlideDrawer } from './components/SlideDrawer';
import { StudioFooter } from './components/StudioFooter';
import { StudioHeader, type StudioViewTab } from './components/StudioHeader';
import { VideoVault } from './components/VideoVault';
import type {
  ApprovalRequest,
  JobStatus,
  PolicyViolation,
  RoleKey,
  StudioData,
} from './types/studio';
import {
  computeDaysUntilExpiry,
  computePipelineAnalytics,
  computeStudioStats,
  extractCompletedVideos,
  findNextAutoPilotAction,
  groupJobsByStatus,
} from './utils/studioLogic';

export default function App() {
  const [studio, setStudio] = useState<StudioData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Focused 4-workspace navigation (defaults to Boss Desk — Bàn Chủ)
  const [activeTab, setActiveTab] = useState<StudioViewTab>('boss');
  const [boardFilter, setBoardFilter] = useState<BoardFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleKey | 'all'>('all');

  // Slide-Over Drawers & Modals
  const [isBriefDrawerOpen, setIsBriefDrawerOpen] = useState(false);
  const [isResourceDrawerOpen, setIsResourceDrawerOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [isAutoPilotActive, setIsAutoPilotActive] = useState(false);
  const [lastHealthSyncAt, setLastHealthSyncAt] = useState<string>(() =>
    new Date().toISOString()
  );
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
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Global keyboard shortcut: Ctrl+K / Cmd+K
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
          showNotice('Đã đồng bộ dữ liệu mới nhất.');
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

  const handleCheckResourceHealth = useCallback(
    async (options?: { silent?: boolean }) => {
      const next = await checkResourceHealth({ providerIds: ['all'] });
      setStudio(next);
      setLastHealthSyncAt(new Date().toISOString());
      if (!options?.silent) {
        showNotice('Đã kiểm tra sức khỏe và hạn dùng cho 10 nguồn AI.');
      }
    },
    [showNotice]
  );

  // Automated 60-minute health refresh timer stays active even while Resource Drawer is closed
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void handleCheckResourceHealth({ silent: true });
    }, AUTO_HEALTH_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [handleCheckResourceHealth]);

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
    showNotice('Đã thêm brief mới vào hàng chờ tiếp nhận.');
  };

  const handleDeleteDispatch = async (id: string) => {
    const next = await deleteDispatch({ id });
    setStudio(next);
    showNotice('Đã xóa brief khỏi hàng chờ.');
  };

  const handlePromoteDispatch = async (id: string) => {
    const next = await promoteDispatch({ id });
    setStudio(next);
    showNotice('Đã nâng brief thành công việc trên bảng điều phối.');
  };

  const handleUpdateJobStatus = useCallback(
    async (id: string, status: JobStatus) => {
      const next = await updateJobStatus({ id, status });
      setStudio(next);
      showNotice('Đã cập nhật trạng thái công việc.');
    },
    [showNotice]
  );

  const handleBumpJobProgress = useCallback(
    async (id: string) => {
      const next = await bumpJobProgress({ id });
      setStudio(next);
      showNotice('Đã cập nhật tiến độ +1 bước.');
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
    showNotice('Đã trình kết quả lên Bàn Chủ Studio để phê duyệt.');
  };

  const handleRaiseQuestion = async (params: {
    jobId: string;
    fromRoleKey: RoleKey;
    question: string;
    quickOptions: string[];
  }) => {
    const next = await raiseQuestion(params);
    setStudio(next);
    showNotice('Đã gửi câu hỏi nóng lên Bàn Chủ Studio.');
  };

  const handleApproveAndHandoff = async (params: {
    approvalId: string;
    targetRoleKey: RoleKey;
    overrideBrief?: string;
    autoStart: boolean;
  }) => {
    const next = await approveAndHandoff(params);
    setStudio(next);
    showNotice('Đã duyệt và chuyển bàn giao sang ghế kế tiếp.');
  };

  const handleRequestRevision = async (params: {
    approvalId: string;
    feedback: string;
  }) => {
    const next = await requestRevision(params);
    setStudio(next);
    showNotice('Đã gửi yêu cầu chỉnh sửa về ghế phụ trách.');
  };

  const handleAnswerQuestion = async (params: {
    questionId: string;
    reply: string;
  }) => {
    const next = await answerQuestion(params);
    setStudio(next);
    showNotice('Đã chốt chỉ đạo và tiếp tục luồng sản xuất.');
  };

  const handleTogglePolicyViolationPreview = async (
    jobId: string,
    violations: PolicyViolation[]
  ) => {
    const next = await setJobPolicyViolationsForPreview({ jobId, violations });
    setStudio(next);
    if (violations.length > 0) {
      showNotice(
        `Phát hiện lỗi QA (${violations.map((v) => v.code).join(', ')}) — đã tạm khóa duyệt.`
      );
    } else {
      showNotice('Đã xác nhận đạt đủ 4/4 luật QA.');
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
      showNotice('Tất cả công việc đang chạy đã xong bước hoặc đang chờ duyệt.');
      return;
    }

    if (candidate.type === 'bump_progress') {
      const next = await bumpJobProgress({ id: candidate.jobId });
      setStudio(next);
      showNotice(`Auto-Pilot: +1 bước cho "${candidate.jobTitle}".`);
    } else {
      const next = await updateJobStatus({
        id: candidate.jobId,
        status: 'running',
      });
      setStudio(next);
      showNotice(`Auto-Pilot: Khởi chạy "${candidate.jobTitle}".`);
    }
  }, [jobs, showNotice]);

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
  const completedVideoCount = useMemo(
    () => extractCompletedVideos(jobs).length,
    [jobs]
  );
  const expiringResourceCount = useMemo(
    () =>
      resources.filter((r) => {
        const d = computeDaysUntilExpiry(r.expiresAt);
        return d !== null && d < 14;
      }).length,
    [resources]
  );

  const handleQuickApproveFromPalette = (apr: ApprovalRequest) => {
    void handleApproveAndHandoff({
      approvalId: apr.id,
      targetRoleKey: apr.suggestedNextRoleKey,
      overrideBrief: apr.suggestedNextBrief,
      autoStart: true,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <StudioHeader
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        pendingApprovalCount={pendingApprovalCount}
        openQuestionCount={openQuestionCount}
        completedVideoCount={completedVideoCount}
        pendingDispatchCount={dispatches.length}
        expiringResourceCount={expiringResourceCount}
        isRefreshing={isRefreshing}
        onRefresh={() => void loadStudio(true)}
        onOpenBriefDrawer={() => setIsBriefDrawerOpen(true)}
        onOpenResourceDrawer={() => setIsResourceDrawerOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
      />

      {/* Global Command Palette (⌘K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        jobs={jobs}
        approvals={approvals}
        questions={questions}
        isAutoPilotActive={isAutoPilotActive}
        onToggleAutoPilot={() => setIsAutoPilotActive((prev) => !prev)}
        onRunSingleAutoPilotStep={() => void handleRunSingleAutoPilotStep()}
        onNavigateTab={setActiveTab}
        onOpenBriefDrawer={() => setIsBriefDrawerOpen(true)}
        onOpenResourceDrawer={() => setIsResourceDrawerOpen(true)}
        onFilterBySeat={(roleKey) => {
          setRoleFilter(roleKey);
          setBoardFilter('all');
          setActiveTab('dispatch');
        }}
        onBumpJobProgress={(jobId) => void handleBumpJobProgress(jobId)}
        onQuickApprove={handleQuickApproveFromPalette}
        onCheckResourceHealth={() => void handleCheckResourceHealth()}
      />

      {/* Slide-Over Drawer: Giao việc mới (Brief Intake Desk) */}
      <SlideDrawer
        isOpen={isBriefDrawerOpen}
        onClose={() => setIsBriefDrawerOpen(false)}
        title="Giao việc mới"
        subtitle="Gửi brief vào hàng chờ và chọn chuỗi bàn giao Agent A → B"
        testId="brief-intake-drawer"
      >
        <BriefIntakeDesk
          dispatches={dispatches}
          onAddDispatch={handleAddDispatch}
          onPromoteDispatch={handlePromoteDispatch}
          onDeleteDispatch={handleDeleteDispatch}
        />
      </SlideDrawer>

      {/* Slide-Over Drawer: Nguồn AI (Resource Room) */}
      <SlideDrawer
        isOpen={isResourceDrawerOpen}
        onClose={() => setIsResourceDrawerOpen(false)}
        title="Nguồn AI & Sức khỏe hệ thống"
        subtitle="10 nhà cung cấp AI · Tự động kiểm tra mỗi 60 phút"
        testId="resource-room-drawer"
      >
        <ResourceRoom
          resources={resources}
          lastSyncAt={lastHealthSyncAt}
          onCheckResourceHealth={handleCheckResourceHealth}
        />
      </SlideDrawer>

      {/* Floating Subtle Toast Notification */}
      {notice && (
        <div className="pointer-events-none fixed right-4 bottom-5 z-40 max-w-sm">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-800"
          >
            {notice}
          </div>
        </div>
      )}

      {/* Main Focused Workspace Canvas */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {isLoading ? (
          <div aria-busy="true" className="space-y-4">
            <div className="h-20 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            <div className="h-52 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          </div>
        ) : activeTab === 'boss' ? (
          <div className="space-y-8">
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
                setActiveTab('dispatch');
              }}
              onSelectSeatFilter={(roleKey) => {
                setRoleFilter(roleKey);
                setBoardFilter('all');
                setActiveTab('dispatch');
              }}
            />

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

            <VideoVault
              jobs={jobs}
              compact
              onOpenFullVault={() => setActiveTab('videos')}
            />
          </div>
        ) : activeTab === 'videos' ? (
          <VideoVault jobs={jobs} />
        ) : activeTab === 'dispatch' ? (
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
        ) : (
          <OfficeFloorPlan
            jobs={jobs}
            presences={presences}
            questions={questions}
            isDark={isDark}
          />
        )}
      </main>

      <StudioFooter />
    </div>
  );
}
