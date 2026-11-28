import { useCallback, useEffect, useState } from 'react';
import {
  addDispatch,
  bumpJobProgress,
  deleteDispatch,
  getStudio,
  promoteDispatch,
  updateJobStatus,
} from './api/studioActions';
import { BriefIntakeDesk } from './components/BriefIntakeDesk';
import { DispatchBoard, type BoardFilter } from './components/DispatchBoard';
import { LobbyOverview } from './components/LobbyOverview';
import { OfficeFloorPlan } from './components/OfficeFloorPlan';
import { ResourceRoom } from './components/ResourceRoom';
import { StudioFooter } from './components/StudioFooter';
import { StudioHeader } from './components/StudioHeader';
import type { JobStatus, RoleKey, StudioData } from './types/studio';
import { computeStudioStats, groupJobsByStatus } from './utils/studioLogic';

type ActiveZone = 'all' | 'khu-a' | 'khu-b' | 'khu-c' | 'khu-d' | 'khu-e';

export default function App() {
  const [studio, setStudio] = useState<StudioData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [boardFilter, setBoardFilter] = useState<BoardFilter>('all');
  const [activeZone, setActiveZone] = useState<ActiveZone>('all');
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
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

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
            'Đã đồng bộ dữ liệu bảng việc và hàng chờ brief (getStudio).'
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

  const handleAddDispatch = async (brief: string, roleKey: RoleKey) => {
    const next = await addDispatch({ brief, roleKey });
    setStudio(next);
    showNotice('Đã thêm brief mới vào hàng chờ tiếp nhận (addDispatch).');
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
      'Đã nâng brief thành việc đang chạy trên bảng điều phối (promoteDispatch).'
    );
  };

  const handleUpdateJobStatus = async (id: string, status: JobStatus) => {
    const next = await updateJobStatus({ id, status });
    setStudio(next);
    showNotice('Đã cập nhật trạng thái công việc (updateJobStatus).');
  };

  const handleBumpJobProgress = async (id: string) => {
    const next = await bumpJobProgress({ id });
    setStudio(next);
    showNotice('Đã tăng tiến độ công việc thêm 1 bước (bumpJobProgress).');
  };

  const jobs = studio?.jobs ?? [];
  const dispatches = studio?.dispatches ?? [];
  const stats = computeStudioStats(jobs);
  const grouped = groupJobsByStatus(jobs);

  const zoneTabs: { id: ActiveZone; label: string }[] = [
    { id: 'all', label: 'Tất cả phân khu' },
    { id: 'khu-a', label: 'A · Sảnh & Trạng thái' },
    { id: 'khu-b', label: 'B · Phòng 3D & 5 Ghế' },
    { id: 'khu-c', label: `C · Điều phối (${jobs.length})` },
    { id: 'khu-d', label: `D · Tiếp nhận (${dispatches.length})` },
    { id: 'khu-e', label: 'E · Tài nguyên (10)' },
  ];

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <StudioHeader
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        stats={stats}
        isRefreshing={isRefreshing}
        onRefresh={() => void loadStudio(true)}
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
            5 ghế chuyên trách · 6 action kỹ thuật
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
            <div className="h-32 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            <div className="h-96 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* KHU A — Sảnh & Bảng trạng thái */}
            {(activeZone === 'all' || activeZone === 'khu-a') && (
              <LobbyOverview
                stats={stats}
                runningJobs={grouped.running}
                waitingJobs={grouped.waiting_user}
                onSelectStatusFilter={(status) => {
                  setBoardFilter(status);
                  if (activeZone !== 'all') setActiveZone('khu-c');
                }}
              />
            )}

            {/* KHU B — Sơ đồ văn phòng 3D & 5 bàn */}
            {(activeZone === 'all' || activeZone === 'khu-b') && (
              <OfficeFloorPlan jobs={jobs} isDark={isDark} />
            )}

            {/* KHU C — Phòng điều phối (bảng việc) */}
            {(activeZone === 'all' || activeZone === 'khu-c') && (
              <DispatchBoard
                jobs={jobs}
                activeFilter={boardFilter}
                onChangeFilter={setBoardFilter}
                onUpdateJobStatus={(id, status) =>
                  void handleUpdateJobStatus(id, status)
                }
                onBumpJobProgress={(id) => void handleBumpJobProgress(id)}
              />
            )}

            {/* KHU D — Quầy tiếp nhận brief */}
            {(activeZone === 'all' || activeZone === 'khu-d') && (
              <BriefIntakeDesk
                dispatches={dispatches}
                onAddDispatch={handleAddDispatch}
                onPromoteDispatch={handlePromoteDispatch}
                onDeleteDispatch={handleDeleteDispatch}
              />
            )}

            {/* KHU E — Phòng tài nguyên (10 nguồn AI) */}
            {(activeZone === 'all' || activeZone === 'khu-e') && (
              <ResourceRoom />
            )}
          </div>
        )}
      </main>

      <StudioFooter />
    </div>
  );
}
