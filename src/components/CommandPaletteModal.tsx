import {
  ArrowRight,
  CheckCircle2,
  Command,
  HelpCircle,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SEAT_BY_KEY, SEATS } from '../data/studioData';
import type {
  AgentQuestion,
  ApprovalRequest,
  Job,
  RoleKey,
} from '../types/studio';
import {
  canBumpJobProgress,
  normalizeSearchVi,
} from '../utils/studioLogic';
import { StatusBadge } from './StatusBadge';

export type ActiveZoneId =
  | 'all'
  | 'khu-f'
  | 'khu-a'
  | 'khu-b'
  | 'khu-c'
  | 'khu-d'
  | 'khu-e';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobs: Job[];
  approvals: ApprovalRequest[];
  questions: AgentQuestion[];
  isAutoPilotActive: boolean;
  onToggleAutoPilot: () => void;
  onRunSingleAutoPilotStep: () => void;
  onJumpToZone: (zone: ActiveZoneId, anchorId?: string) => void;
  onFilterBySeat: (roleKey: RoleKey) => void;
  onBumpJobProgress: (jobId: string) => void;
  onQuickApprove: (approval: ApprovalRequest) => void;
  onCheckResourceHealth: () => void;
}

export function CommandPaletteModal({
  isOpen,
  onClose,
  jobs,
  approvals,
  questions,
  isAutoPilotActive,
  onToggleAutoPilot,
  onRunSingleAutoPilotStep,
  onJumpToZone,
  onFilterBySeat,
  onBumpJobProgress,
  onQuickApprove,
  onCheckResourceHealth,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 30);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const normalizedQuery = useMemo(() => normalizeSearchVi(query), [query]);

  const pendingApprovals = useMemo(
    () =>
      approvals.filter((a) => {
        if (a.status !== 'pending') return false;
        if (!normalizedQuery) return true;
        return normalizeSearchVi(
          `${a.title} ${a.summary} ${a.fromRoleKey} ${a.suggestedNextRoleKey}`
        ).includes(normalizedQuery);
      }),
    [approvals, normalizedQuery]
  );

  const openQuestions = useMemo(
    () =>
      questions.filter((q) => {
        if (q.status !== 'open') return false;
        if (!normalizedQuery) return true;
        return normalizeSearchVi(`${q.question} ${q.fromRoleKey}`).includes(
          normalizedQuery
        );
      }),
    [questions, normalizedQuery]
  );

  const matchedJobs = useMemo(
    () =>
      jobs.filter((j) => {
        if (!normalizedQuery) return true;
        return normalizeSearchVi(
          `${j.title} ${j.detail} ${j.roleKey} ${j.status} tập ${j.episodeNumber ?? ''}`
        ).includes(normalizedQuery);
      }),
    [jobs, normalizedQuery]
  );

  const matchedSeats = useMemo(
    () =>
      SEATS.filter((s) => {
        if (!normalizedQuery) return true;
        return normalizeSearchVi(
          `${s.name} ${s.agentName} ${s.roleKey} ${s.model}`
        ).includes(normalizedQuery);
      }),
    [normalizedQuery]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bảng điều khiển lệnh nhanh Agent Studio"
      data-testid="command-palette-modal"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-16 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Top Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search
            className="h-4 w-4 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="command-palette-input"
            placeholder="Tìm nhanh tập phim, ghế AI, thẻ chờ duyệt hoặc gõ lệnh điều phối..."
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <span className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            ESC
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng lệnh nhanh"
            data-testid="btn-close-command-palette"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Command & Entity Results */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {/* Quick System Actions */}
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-500 dark:text-slate-400">
              Cơ chế điều hành &amp; Tự động hóa dây chuyền
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              <button
                type="button"
                data-testid="cmd-toggle-autopilot"
                onClick={() => {
                  onToggleAutoPilot();
                  onClose();
                }}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left font-medium transition-colors ${
                  isAutoPilotActive
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isAutoPilotActive
                      ? 'Đang bật Auto-Pilot (Tắt)'
                      : 'Bật Auto-Pilot dây chuyền'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                data-testid="cmd-step-autopilot"
                onClick={() => {
                  onRunSingleAutoPilotStep();
                  onClose();
                }}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Chạy 1 nhịp dây chuyền</span>
                </span>
              </button>

              <button
                type="button"
                data-testid="cmd-check-health"
                onClick={() => {
                  onCheckResourceHealth();
                  onClose();
                }}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Quét sức khỏe 10 nguồn AI</span>
                </span>
              </button>
            </div>
          </div>

          {/* Pending Approvals & Open Questions (Boss Desk Hot Items) */}
          {(pendingApprovals.length > 0 || openQuestions.length > 0) && (
            <div className="space-y-1.5">
              <div className="font-semibold text-amber-800 dark:text-amber-300">
                Việc cần Chủ Studio quyết định ngay (
                {pendingApprovals.length + openQuestions.length})
              </div>
              <div className="space-y-1.5">
                {pendingApprovals.map((apr) => {
                  const sourceJob = jobs.find((j) => j.id === apr.sourceJobId);
                  const hasViolation =
                    (sourceJob?.qaReport?.violations?.length ?? 0) > 0;
                  return (
                    <div
                      key={apr.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/50 px-3 py-2 dark:border-amber-900/60 dark:bg-amber-950/20"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {apr.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Từ ghế {apr.fromRoleKey} → Đề xuất bàn giao:{' '}
                          {apr.suggestedNextRoleKey}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!hasViolation && (
                          <button
                            type="button"
                            onClick={() => {
                              onQuickApprove(apr);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                          >
                            <Send className="h-3 w-3" aria-hidden="true" />
                            <span>Duyệt &amp; Chuyển ngay</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToZone('khu-f', 'khu-f');
                            onClose();
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          Xem ở Khu F
                        </button>
                      </div>
                    </div>
                  );
                })}

                {openQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50/50 px-3 py-2 dark:border-orange-900/60 dark:bg-orange-950/20"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                        <HelpCircle
                          className="h-3.5 w-3.5 text-orange-600"
                          aria-hidden="true"
                        />
                        <span>Câu hỏi mở từ {q.fromRoleKey}</span>
                      </div>
                      <div className="line-clamp-1 text-[11px] text-slate-600 dark:text-slate-300">
                        {q.question}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToZone('khu-f', 'khu-f');
                        onClose();
                      }}
                      className="rounded-md bg-orange-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-800"
                    >
                      Trả lời ngay
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filter by 5 AI Seats */}
          {matchedSeats.length > 0 && (
            <div className="space-y-1.5">
              <div className="font-semibold text-slate-500 dark:text-slate-400">
                Lọc nhanh công việc theo 5 Ghế chuyên trách
              </div>
              <div className="flex flex-wrap gap-1.5">
                {matchedSeats.map((seat) => (
                  <button
                    key={seat.roleKey}
                    type="button"
                    data-testid={`cmd-seat-${seat.roleKey}`}
                    onClick={() => {
                      onFilterBySeat(seat.roleKey);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="font-semibold">{seat.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      ({seat.roleKey})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Matched Jobs List */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-semibold text-slate-500 dark:text-slate-400">
              <span>Danh sách công việc khớp ({matchedJobs.length})</span>
              <span className="font-mono text-[11px] tabular-nums">
                Bấm để điều phối hoặc +1 tiến độ
              </span>
            </div>

            {matchedJobs.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                Không tìm thấy công việc nào khớp từ khóa &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {matchedJobs.map((job) => {
                  const seat = SEAT_BY_KEY[job.roleKey];
                  const bumpable = canBumpJobProgress(job);
                  const passedQa =
                    (job.qaReport?.violations?.length ?? 0) === 0;
                  return (
                    <div
                      key={job.id}
                      data-testid={`cmd-job-row-${job.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge variant={job.status} />
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {job.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{seat?.name ?? job.roleKey}</span>
                          {job.nextRoleKey && (
                            <span className="inline-flex items-center gap-0.5">
                              <ArrowRight
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>
                                {SEAT_BY_KEY[job.nextRoleKey]?.shortTitle ??
                                  job.nextRoleKey}
                              </span>
                            </span>
                          )}
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            {passedQa ? (
                              <ShieldCheck
                                className="h-3 w-3 text-emerald-600"
                                aria-hidden="true"
                              />
                            ) : (
                              <CheckCircle2
                                className="h-3 w-3 text-red-600"
                                aria-hidden="true"
                              />
                            )}
                            <span>{passedQa ? 'QA 4/4' : 'Vi phạm QA'}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {bumpable && (
                          <button
                            type="button"
                            onClick={() => {
                              onBumpJobProgress(job.id);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            <span>+1 {job.progressLabel || 'bước'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToZone('khu-c', 'khu-c');
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#162d4b] dark:bg-sky-600 dark:hover:bg-sky-500"
                        >
                          <Layers className="h-3 w-3" aria-hidden="true" />
                          <span>Tới Khu C</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Shortcut Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <Command className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Phím tắt toàn cục: <strong className="font-mono">Ctrl+K</strong> /{' '}
              <strong className="font-mono">⌘K</strong> để mở nhanh từ bất kỳ
              phân khu nào
            </span>
          </div>
          <span className="font-mono tabular-nums">
            Hợp đồng Backend v2 · 12 Action
          </span>
        </div>
      </div>
    </div>
  );
}
