import { useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  HelpCircle,
  MessageSquareReply,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { SEAT_BY_KEY, SEATS } from '../data/studioData';
import type {
  AgentQuestion,
  ApprovalRequest,
  Job,
  PolicyViolation,
  RoleKey,
} from '../types/studio';
import { formatShortDateVi, validateStudioPolicy } from '../utils/studioLogic';

interface BossDeskProps {
  jobs: Job[];
  approvals: ApprovalRequest[];
  questions: AgentQuestion[];
  onApproveAndHandoff: (params: {
    approvalId: string;
    targetRoleKey: RoleKey;
    overrideBrief?: string;
    autoStart: boolean;
  }) => Promise<void>;
  onRequestRevision: (params: {
    approvalId: string;
    feedback: string;
  }) => Promise<void>;
  onAnswerQuestion: (params: {
    questionId: string;
    reply: string;
  }) => Promise<void>;
  onTogglePolicyViolationPreview: (
    jobId: string,
    violations: PolicyViolation[]
  ) => Promise<void>;
}

const REVISION_QUICK_PRESETS: Record<RoleKey, string[]> = {
  'bien-kich': [
    'Giãn nhịp câu chậm hơn 15% ở Chương 1–3 để vào giấc ngủ êm hơn',
    'Bổ sung thêm chi tiết âm thanh môi trường (tiếng nước chảy, gió đêm)',
    'Lược bỏ các từ ngữ kịch tính, giữ giọng kể đều và thư giãn',
  ],
  'nghien-cuu': [
    'Bổ sung thêm 5 chi tiết đời sống thường nhật có thật trong sử liệu',
    'Kiểm tra lại niên đại và tên dụng cụ nghề cổ cho chính xác 100%',
  ],
  'san-xuat': [
    'Hạ nhạc nền ambient xuống -22 LUFS để giọng Dũng Anda rõ và ấm hơn',
    'Kiểm tra lại model eleven_v4 ở các câu chuyển chương tránh hụt hơi',
    'Đồng bộ lại ánh sáng cảnh dựng tối dịu phù hợp xem ban đêm',
  ],
  'kiem-chung': [
    'Rà soát lại 4 luật cứng Studio và kiểm tra đủ link thư mục Drive',
  ],
  neon: ['Chờ mở khóa billing project trước khi phân bổ tác vụ'],
};

function ApprovalCard({
  approval,
  sourceJob,
  onApproveAndHandoff,
  onRequestRevision,
  onTogglePolicyViolationPreview,
}: {
  approval: ApprovalRequest;
  sourceJob: Job | null;
  onApproveAndHandoff: BossDeskProps['onApproveAndHandoff'];
  onRequestRevision: BossDeskProps['onRequestRevision'];
  onTogglePolicyViolationPreview: BossDeskProps['onTogglePolicyViolationPreview'];
}) {
  const [targetRoleKey, setTargetRoleKey] = useState<RoleKey>(
    approval.suggestedNextRoleKey
  );
  const [overrideBrief, setOverrideBrief] = useState<string>(
    approval.suggestedNextBrief
  );
  const [autoStart, setAutoStart] = useState<boolean>(true);
  const [showRevisionBox, setShowRevisionBox] = useState<boolean>(false);
  const [revisionFeedback, setRevisionFeedback] = useState<string>('');
  const [expandedArtifactId, setExpandedArtifactId] = useState<string | null>(
    () => {
      // Automatically open the first artifact with previewContent so the Boss can read/listen right away
      const jobArts = sourceJob?.artifacts ?? [];
      const firstPreview = jobArts.find(
        (a) => approval.artifactIds.includes(a.id) && Boolean(a.previewContent)
      );
      return firstPreview?.id ?? null;
    }
  );
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fromSeat = SEAT_BY_KEY[approval.fromRoleKey];
  const targetSeat = SEAT_BY_KEY[targetRoleKey];
  const allJobArtifacts = sourceJob?.artifacts ?? [];
  const matchedArtifacts = allJobArtifacts.filter((art) =>
    approval.artifactIds.includes(art.id)
  );
  const artifacts =
    matchedArtifacts.length > 0 ? matchedArtifacts : allJobArtifacts;

  // Combine sourceJob.qaReport.violations + live policy gate check on targetRoleKey & overrideBrief
  const liveViolations = validateStudioPolicy({
    sourceJob,
    targetRoleKey,
    brief: overrideBrief,
  });
  const hasViolation = liveViolations.length > 0;
  const hasJobViolation = (sourceJob?.qaReport.violations.length ?? 0) > 0;
  const revisionPresets =
    REVISION_QUICK_PRESETS[approval.fromRoleKey] ??
    REVISION_QUICK_PRESETS['bien-kich'];

  const handleSelectRelayTarget = (nextRole: RoleKey) => {
    setTargetRoleKey(nextRole);
    const epNum = sourceJob?.episodeNumber ?? 2;
    const lang = sourceJob?.language ?? 'VI';
    if (nextRole === 'san-xuat') {
      setOverrideBrief(
        `Tập ${epNum} ${lang} — Tiếp quản từ ${approval.fromRoleKey} ("${approval.title}"): đọc giọng Dũng Anda (eleven_v4) + nhạc nền ngay từ đầu + dựng video → Drive`
      );
    } else if (nextRole === 'kiem-chung') {
      setOverrideBrief(
        `Tập ${epNum} ${lang} — Nghiệm thu cổng chất lượng Muse QA (4 luật cứng) & kiểm tra bản xuất Drive cho "${approval.title}"`
      );
    } else if (nextRole === 'bien-kich') {
      setOverrideBrief(
        `Tập ${epNum} ${lang} — Viết/chỉnh sửa kịch bản chi tiết từ hồ sơ "${approval.title}"`
      );
    }
  };

  const handleApprove = async () => {
    if (hasViolation) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onApproveAndHandoff({
        approvalId: approval.id,
        targetRoleKey,
        overrideBrief,
        autoStart,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể duyệt bàn giao.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevision = async () => {
    const trimmed = revisionFeedback.trim();
    if (!trimmed) {
      setErrorMsg('Vui lòng nhập phản hồi yêu cầu sửa trước khi gửi.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onRequestRevision({
        approvalId: approval.id,
        feedback: trimmed,
      });
      setShowRevisionBox(false);
      setRevisionFeedback('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể gửi yêu cầu sửa.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article
      data-testid={`approval-card-${approval.id}`}
      className="flex flex-col justify-between rounded-xl border border-amber-300/90 bg-amber-50/30 p-4 sm:p-5 dark:border-amber-700/70 dark:bg-amber-950/15"
    >
      <div className="space-y-3.5">
        {/* Top Metadata & Visual Relay Pipeline Badge (Agent A -> Boss -> Agent B) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-100/80 px-2 py-0.5 font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-200">
              Thẻ chờ duyệt
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-semibold text-slate-800 shadow-2xs dark:bg-slate-900 dark:text-slate-100">
              <span>{fromSeat?.name ?? approval.fromRoleKey}</span>
              <ArrowRight className="h-3 w-3 text-amber-600" aria-hidden="true" />
              <span className="text-[#1E3A5F] dark:text-sky-400">
                {targetSeat?.name ?? targetRoleKey}
              </span>
            </span>
            <span className="text-slate-400 tabular-nums dark:text-slate-500">
              · {formatShortDateVi(approval.createdAt)}
            </span>
          </div>

          {sourceJob && (
            <button
              type="button"
              onClick={() =>
                void onTogglePolicyViolationPreview(
                  sourceJob.id,
                  hasJobViolation
                    ? []
                    : [
                        {
                          code: 'RULE_EP2_BGM',
                          message:
                            'Tập 2 VI chưa đính kèm track nhạc nền ambient từ đầu (vi phạm luật cứng từ tập 2+).',
                        },
                      ]
                )
              }
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                hasViolation
                  ? 'border-red-300 bg-red-100 text-red-800 hover:bg-red-200/70 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
              }`}
              title="Bấm để kiểm thử trạng thái cổng QA chặn duyệt khi vi phạm luật cứng"
            >
              {hasViolation ? (
                <>
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  <span>Đang vi phạm QA (Bấm để khôi phục Đạt QA)</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>QA Đạt 4/4 luật · Thử kịch bản vi phạm</span>
                </>
              )}
            </button>
          )}
        </div>

        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
            {approval.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
            {approval.summary}
          </p>
        </div>

        {/* Policy Violation Red Banner (Section 2.5 & Section 4) */}
        {hasViolation && (
          <div
            role="alert"
            data-testid={`policy-violation-banner-${approval.id}`}
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            <div className="flex items-start gap-2">
              <AlertOctagon
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-bold">
                  POLICY_VIOLATION — Cổng kiểm chứng Muse QA đã khóa nút duyệt
                </p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {liveViolations.map((v) => (
                    <li key={v.code}>
                      <code className="font-mono font-bold">{v.code}</code>:{' '}
                      {v.message}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Khu hiện vật: Xem kịch bản & Nghe thử trực tiếp trước khi phê duyệt */}
        <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Xem &amp; Nghe thử hiện vật trước khi phê duyệt ({artifacts.length})
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Bấm “Xem nội dung” để đọc bản thảo hoặc bấm Play để nghe giọng đọc
            </span>
          </div>

          <div className="mt-2.5 space-y-2.5">
            {artifacts.map((art) => {
              const isExpanded = expandedArtifactId === art.id;
              return (
                <div
                  key={art.id}
                  className="overflow-hidden rounded-lg border border-slate-200/90 bg-slate-50/80 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      {art.type === 'audio_preview' ? (
                        <Volume2
                          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <FileText
                          className="h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-sky-400"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {art.label}
                      </span>
                      <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 shrink-0 dark:bg-slate-800 dark:text-slate-300">
                        v{art.version}
                      </span>
                      {art.characterCount && (
                        <span className="hidden rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] text-blue-800 sm:inline dark:bg-blue-950/60 dark:text-blue-300">
                          {art.characterCount.toLocaleString('vi-VN')} ký tự
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {art.type === 'audio_preview' && (
                        <audio
                          controls
                          preload="metadata"
                          src={art.url}
                          aria-label={`Nghe thử ${art.label}`}
                          className="h-8 w-full max-w-[220px] shrink-0"
                        />
                      )}

                      {art.previewContent && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedArtifactId(isExpanded ? null : art.id)
                          }
                          aria-expanded={isExpanded}
                          data-testid={`btn-preview-artifact-${art.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {isExpanded ? 'Thu gọn bản xem' : 'Xem nội dung'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3 w-3" aria-hidden="true" />
                          )}
                        </button>
                      )}

                      {art.type !== 'audio_preview' && (
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#1E3A5F] hover:underline shrink-0 dark:text-sky-400"
                        >
                          <span>Mở Drive</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Voice / Audio metadata bar */}
                  {art.voiceMeta && (
                    <div className="border-t border-slate-200/70 bg-emerald-50/50 px-3 py-1.5 font-mono text-[11px] text-emerald-900 dark:border-slate-800 dark:bg-emerald-950/25 dark:text-emerald-300">
                      {art.voiceMeta}
                    </div>
                  )}

                  {/* Inline Script / Research / QA Document Reader */}
                  {isExpanded && art.previewContent && (
                    <div
                      data-testid={`artifact-reader-${art.id}`}
                      className="border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                    >
                      {art.previewChapterTitle && (
                        <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 dark:border-slate-800">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {art.previewChapterTitle}
                          </span>
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                            Bản xem trước trực tiếp tại Bàn Chủ Studio
                          </span>
                        </div>
                      )}
                      <pre className="max-h-48 overflow-y-auto font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                        {art.previewContent}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Điều phối chuyển tiếp: Agent A làm xong -> Giao cho Agent B tiếp quản */}
        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label
              htmlFor={`target-role-${approval.id}`}
              className="text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Chuyển giao cho Agent kế tiếp tiếp quản (Agent A → Agent B):
            </label>
            <select
              id={`target-role-${approval.id}`}
              value={targetRoleKey}
              onChange={(e) =>
                handleSelectRelayTarget(e.target.value as RoleKey)
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {SEATS.map((seat) => (
                <option key={seat.roleKey} value={seat.roleKey}>
                  {seat.name} ({seat.roleKey})
                </option>
              ))}
            </select>
          </div>

          {/* 1-Tap Quick Relay Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Chọn nhanh luồng tiếp quản:
            </span>
            {(
              [
                {
                  role: 'san-xuat' as RoleKey,
                  label: '→ Sản xuất Anda (Thu giọng + Dựng video)',
                },
                {
                  role: 'kiem-chung' as RoleKey,
                  label: '→ Kiểm chứng Muse QA (Nghiệm thu 4 luật)',
                },
                {
                  role: 'bien-kich' as RoleKey,
                  label: '→ Biên kịch Sol (Viết/chỉnh kịch bản)',
                },
              ] as const
            ).map((preset) => (
              <button
                key={preset.role}
                type="button"
                onClick={() => handleSelectRelayTarget(preset.role)}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  targetRoleKey === preset.role
                    ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-500 dark:bg-sky-600'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div>
            <label
              htmlFor={`override-brief-${approval.id}`}
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Nội dung brief bàn giao cho Agent tiếp quản (chủ studio có thể sửa trước khi duyệt —{' '}
              <code className="font-mono">overrideBrief</code>):
            </label>
            <textarea
              id={`override-brief-${approval.id}`}
              rows={2}
              value={overrideBrief}
              onChange={(e) => setOverrideBrief(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#1E3A5F] focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoStart}
              onChange={(e) => setAutoStart(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-[#1E3A5F]"
            />
            <span>
              Chạy ngay sau khi duyệt (<code className="font-mono">autoStart: true</code> → vào thẳng{' '}
              <code className="font-mono">running</code>; tắt → vào{' '}
              <code className="font-mono">queued</code>)
            </span>
          </label>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400"
          >
            {errorMsg}
          </p>
        )}

        {/* Ô nhập phản hồi + Gợi ý góp ý nhanh khi bấm Yêu cầu sửa */}
        {showRevisionBox && (
          <div className="space-y-2.5 rounded-lg border border-amber-300 bg-amber-50/70 p-3 dark:border-amber-700 dark:bg-amber-950/40">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label
                htmlFor={`revision-input-${approval.id}`}
                className="block text-xs font-semibold text-amber-950 dark:text-amber-200"
              >
                Góp ý &amp; yêu cầu chỉnh sửa (trả về ghế {fromSeat?.name ?? approval.fromRoleKey}):
              </label>
              <span className="text-[11px] text-amber-800 dark:text-amber-300">
                Bấm mẫu gợi ý dưới đây hoặc gõ trực tiếp
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {revisionPresets.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    setRevisionFeedback((prev) =>
                      prev.trim() ? `${prev.trim()}; ${chip}` : chip
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-1 text-left text-[11px] font-medium text-amber-950 transition-colors hover:bg-amber-100/70 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
                >
                  <Sparkles className="h-3 w-3 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>+ {chip}</span>
                </button>
              ))}
            </div>

            <textarea
              id={`revision-input-${approval.id}`}
              rows={2}
              value={revisionFeedback}
              onChange={(e) => setRevisionFeedback(e.target.value)}
              placeholder="Nhập điểm cần biên kịch/sản xuất chỉnh sửa lại..."
              className="block w-full rounded-md border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none dark:border-amber-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                data-action="requestRevision"
                onClick={() => void handleRevision()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xác nhận gửi Yêu cầu sửa</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRevisionBox(false)}
                className="text-xs text-slate-600 hover:underline dark:text-slate-400"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2 Nút lớn của Chủ Studio: Duyệt & Chuyển đội thi công | Yêu cầu sửa */}
      <div className="mt-4 flex flex-col gap-2.5 border-t border-amber-200/80 pt-3.5 sm:flex-row sm:items-center dark:border-amber-800/50">
        <button
          type="button"
          disabled={hasViolation || submitting}
          data-action="approveAndHandoff"
          data-testid={`btn-approve-${approval.id}`}
          title="Action: approveAndHandoff"
          onClick={() => void handleApprove()}
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#162d4b] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 sm:text-sm dark:bg-sky-600 dark:hover:bg-sky-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          <span>Duyệt &amp; Chuyển đội thi công</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={submitting}
          data-action="requestRevision"
          data-testid={`btn-revision-${approval.id}`}
          title="Action: requestRevision"
          onClick={() => setShowRevisionBox((prev) => !prev)}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-amber-400 bg-white px-4 py-2.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-50 sm:text-sm dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950/40"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Yêu cầu sửa</span>
        </button>
      </div>
    </article>
  );
}

function QuestionCard({
  question,
  relatedJob,
  onAnswerQuestion,
}: {
  question: AgentQuestion;
  relatedJob: Job | null;
  onAnswerQuestion: BossDeskProps['onAnswerQuestion'];
}) {
  const [freeReply, setFreeReply] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const askingSeat = SEAT_BY_KEY[question.fromRoleKey];

  const handleReply = async (replyText: string) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onAnswerQuestion({
        questionId: question.id,
        reply: trimmed,
      });
      setFreeReply('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article
      data-testid={`question-card-${question.id}`}
      className="flex flex-col justify-between rounded-xl border border-orange-300/90 bg-orange-50/35 p-4 sm:p-5 dark:border-orange-800/70 dark:bg-orange-950/15"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-md border border-orange-300 bg-orange-100 px-2 py-0.5 font-semibold text-orange-950 dark:border-orange-700 dark:bg-orange-900/60 dark:text-orange-200">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Câu hỏi nóng</span>
          </span>
          <span className="font-medium text-slate-700 dark:text-slate-200">
            Ghế hỏi: {askingSeat?.name ?? question.fromRoleKey}
          </span>
          <span className="font-mono text-slate-400 dark:text-slate-500">
            ({question.fromRoleKey})
          </span>
          <span className="text-slate-400 tabular-nums dark:text-slate-500">
            · {formatShortDateVi(question.createdAt)}
          </span>
        </div>

        {relatedJob && (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Việc liên quan:{' '}
            <span className="text-slate-800 dark:text-slate-200">
              {relatedJob.title}
            </span>
          </p>
        )}

        <h3 className="text-sm font-bold leading-snug text-slate-900 sm:text-base dark:text-slate-50">
          {question.question}
        </h3>

        {/* Nút trả lời nhanh 1 chạm (quickOptions[]) */}
        <div className="space-y-1.5 pt-1">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Trả lời nhanh 1 chạm (<code className="font-mono">quickOptions</code> →{' '}
            <code className="font-mono">answerQuestion</code>):
          </p>
          <div className="flex flex-col gap-1.5">
            {question.quickOptions.map((option) => (
              <button
                key={option}
                type="button"
                disabled={submitting}
                data-action="answerQuestion"
                title="Action: answerQuestion (1 chạm)"
                onClick={() => void handleReply(option)}
                className="flex min-h-[38px] items-center justify-between gap-2 rounded-lg border border-orange-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-orange-400 hover:bg-orange-50/60 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-orange-500 dark:hover:bg-orange-950/30"
              >
                <span>{option}</span>
                <MessageSquareReply
                  className="h-3.5 w-3.5 shrink-0 text-orange-600 dark:text-orange-400"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ô trả lời tự do */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleReply(freeReply);
        }}
        className="mt-4 flex flex-col gap-2 border-t border-orange-200/80 pt-3.5 sm:flex-row dark:border-orange-800/50"
      >
        <input
          type="text"
          value={freeReply}
          onChange={(e) => setFreeReply(e.target.value)}
          placeholder="Hoặc nhập chỉ đạo tự do cho đội thi công..."
          aria-label="Nhập câu trả lời tự do cho đội thi công"
          className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A5F] focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={submitting || !freeReply.trim()}
          data-action="answerQuestion"
          title="Action: answerQuestion"
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-orange-700 px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-orange-800 disabled:opacity-45 dark:bg-orange-600 dark:hover:bg-orange-500"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Chốt trả lời</span>
        </button>
      </form>
    </article>
  );
}

export function BossDesk({
  jobs,
  approvals,
  questions,
  onApproveAndHandoff,
  onRequestRevision,
  onAnswerQuestion,
  onTogglePolicyViolationPreview,
}: BossDeskProps) {
  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const openQuestions = questions.filter((q) => q.status === 'open');
  const resolvedApprovals = approvals.filter((a) => a.status !== 'pending');
  const resolvedCount =
    resolvedApprovals.length +
    questions.filter((q) => q.status === 'answered').length;

  return (
    <section
      id="khu-f"
      aria-labelledby="heading-khu-f"
      className="scroll-mt-20 overflow-hidden rounded-xl border-2 border-[#1E3A5F]/25 bg-white shadow-xs dark:border-sky-500/30 dark:bg-slate-900"
    >
      {/* Prominent Boss Desk Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-[#1E3A5F] px-2 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-sky-600">
            KHU F · TRỌNG TÂM
          </span>
          <h2
            id="heading-khu-f"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Bàn Chủ Studio — Xem &amp; Nghe thử · Duyệt bàn giao 1 chạm &amp; Câu hỏi nóng
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium tabular-nums">
          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
            Chờ duyệt: <strong>{pendingApprovals.length}</strong>
          </span>
          <span className="rounded-md bg-orange-100 px-2 py-0.5 text-orange-900 dark:bg-orange-950/60 dark:text-orange-300">
            Câu hỏi mở: <strong>{openQuestions.length}</strong>
          </span>
          {resolvedCount > 0 && (
            <span className="hidden text-slate-500 sm:inline dark:text-slate-400">
              · Đã xử lý: {resolvedCount}
            </span>
          )}
        </div>
      </div>

      {/* Cards Grid */}
      {pendingApprovals.length === 0 && openQuestions.length === 0 ? (
        <div className="flex flex-col gap-3 px-5 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:text-sm dark:text-slate-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>
              Bàn Chủ Studio đã thông thoáng — toàn bộ thẻ chờ duyệt và câu hỏi nóng đã được quyết định. Bạn có thể bấm{' '}
              <strong>“Trình duyệt &amp; Chuyển ghế”</strong> trên bất kỳ việc nào ở Khu C để đẩy kết quả lên bàn chủ duyệt.
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
          <div
            className={`space-y-4 ${
              openQuestions.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            {pendingApprovals.map((approval) => {
              const sourceJob =
                jobs.find((j) => j.id === approval.sourceJobId) ?? null;
              return (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  sourceJob={sourceJob}
                  onApproveAndHandoff={onApproveAndHandoff}
                  onRequestRevision={onRequestRevision}
                  onTogglePolicyViolationPreview={
                    onTogglePolicyViolationPreview
                  }
                />
              );
            })}
          </div>

          {openQuestions.length > 0 && (
            <div
              className={`space-y-4 ${
                pendingApprovals.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
              }`}
            >
              {openQuestions.map((q) => {
                const relatedJob = jobs.find((j) => j.id === q.jobId) ?? null;
                return (
                  <QuestionCard
                    key={q.id}
                    question={q}
                    relatedJob={relatedJob}
                    onAnswerQuestion={onAnswerQuestion}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
