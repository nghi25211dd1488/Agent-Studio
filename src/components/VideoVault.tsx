import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  Film,
  FolderOpen,
  Play,
  Search,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { SEAT_BY_KEY } from '../data/studioData';
import type { Job } from '../types/studio';
import {
  extractCompletedVideos,
  formatShortDateVi,
  normalizeSearchVi,
  type CompletedVideoEntry,
} from '../utils/studioLogic';
import { PopupModal } from './SlideDrawer';

interface VideoVaultProps {
  jobs: Job[];
  compact?: boolean;
  onOpenFullVault?: () => void;
}

type LangFilter = 'all' | 'VI' | 'EN';
type StageFilter = 'all' | 'completed' | 'rendering';

export function VideoVault({
  jobs,
  compact = false,
  onOpenFullVault,
}: VideoVaultProps) {
  const [langFilter, setLangFilter] = useState<LangFilter>('all');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);
  const [previewEntry, setPreviewEntry] = useState<CompletedVideoEntry | null>(
    null
  );

  const allVideos = useMemo(() => extractCompletedVideos(jobs), [jobs]);

  const completedCount = useMemo(
    () => allVideos.filter((v) => v.stage === 'completed').length,
    [allVideos]
  );
  const renderingCount = allVideos.length - completedCount;

  const filteredVideos = useMemo(() => {
    const q = normalizeSearchVi(searchQuery);
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

    return allVideos.filter((item) => {
      if (langFilter !== 'all' && item.language !== langFilter) return false;
      if (stageFilter !== 'all' && item.stage !== stageFilter) return false;
      if (tokens.length === 0) return true;
      const hay = normalizeSearchVi(
        `${item.title} ${item.driveLabel} ${item.voiceMeta} tập ${item.episodeNumber ?? ''} ${item.language}`
      );
      return tokens.every((t) => hay.includes(t));
    });
  }, [allVideos, langFilter, stageFilter, searchQuery]);

  const visibleVideos = compact ? filteredVideos.slice(0, 3) : filteredVideos;

  const handleCopyDriveLink = async (entry: CompletedVideoEntry) => {
    try {
      await navigator.clipboard.writeText(entry.driveUrl);
    } catch {
      // Fallback for restricted clipboard contexts
    }
    setCopiedJobId(entry.jobId);
    window.setTimeout(() => {
      setCopiedJobId((prev) => (prev === entry.jobId ? null : prev));
    }, 1800);
  };

  const previewJob = useMemo(
    () =>
      previewEntry
        ? jobs.find((j) => j.id === previewEntry.jobId) ?? null
        : null,
    [jobs, previewEntry]
  );

  return (
    <section
      id="kho-video"
      aria-labelledby="heading-kho-video"
      data-testid={compact ? 'video-vault-compact' : 'video-vault-full'}
      className="space-y-4"
    >
      {/* Clean Header Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="heading-kho-video"
              className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-slate-50"
            >
              {compact
                ? 'Video đã tạo & Google Drive'
                : 'Kho Video & Google Drive'}
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {completedCount} hoàn thành
              {renderingCount > 0 ? ` · ${renderingCount} đang dựng` : ''}
            </span>
          </div>
          {!compact && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Mở thẳng Google Drive, chép liên kết chia sẻ hoặc nghe &amp; xem trước bản thu.
            </p>
          )}
        </div>

        {compact && onOpenFullVault ? (
          <button
            type="button"
            onClick={onOpenFullVault}
            data-testid="btn-open-full-video-vault"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:underline dark:text-sky-400"
          >
            <span>Xem toàn bộ kho ({allVideos.length})</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : !compact ? (
          <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap shrink-0">
            <div className="relative min-w-[180px] flex-1 sm:w-52 sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="video-vault-search"
                placeholder="Tìm tập phim, Drive..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa tìm kiếm video"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Stage Filter */}
            <div className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'completed', label: 'Đã xong' },
                  { id: 'rendering', label: 'Đang dựng' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStageFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                    stageFilter === tab.id
                      ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Language Filter */}
            <div className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
              {(['all', 'VI', 'EN'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLangFilter(lang)}
                  className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                    langFilter === lang
                      ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {lang === 'all' ? 'VI & EN' : lang}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Video Cards Grid */}
      {visibleVideos.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Không tìm thấy video nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleVideos.map((entry) => {
            const seat = SEAT_BY_KEY[entry.roleKey];
            const isCopied = copiedJobId === entry.jobId;
            const cleanDrivePath = entry.driveUrl.replace(
              /^https?:\/\/drive\.google\.com\//i,
              'drive.google.com/'
            );

            return (
              <article
                key={entry.jobId}
                data-testid={`video-card-${entry.jobId}`}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                {/* Clean Visual Media Cover */}
                <div>
                  <div
                    className={`relative flex h-32 flex-col justify-between p-4 ${
                      entry.stage === 'completed'
                        ? 'bg-gradient-to-br from-[#162b46] via-[#1E3A5F] to-slate-900'
                        : 'bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-200">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Film className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                        <span>
                          {entry.episodeNumber
                            ? `Tập ${entry.episodeNumber} · ${entry.language}`
                            : entry.language}
                        </span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          entry.stage === 'completed'
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {entry.stage === 'completed' ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Đã lên Drive</span>
                          </>
                        ) : (
                          <>
                            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Đang dựng</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <span className="block font-mono text-[11px] text-slate-300/90 tabular-nums">
                          {entry.hasVideoMaster ? '1080p MP4' : 'Kịch bản & âm thanh'} ·{' '}
                          {entry.durationLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewEntry(entry)}
                        data-testid={`btn-video-preview-${entry.jobId}`}
                        aria-label={`Xem & nghe trước ${entry.title}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition-colors hover:bg-white/25"
                        title="Xem trước nội dung & nghe thử"
                      >
                        <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Card Body: Clean Typography, Zero Pill Clutter */}
                  <div className="space-y-2.5 p-4">
                    <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-slate-900 dark:text-slate-50">
                      {entry.title}
                    </h3>

                    <p
                      title={`${seat?.shortTitle ?? entry.roleKey} · ${entry.voiceMeta}`}
                      className="truncate text-xs text-slate-500 dark:text-slate-400"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {seat?.shortTitle ?? entry.roleKey}
                      </span>{' '}
                      · {entry.voiceMeta}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{entry.qaPassed ? 'Đạt 4/4 QA' : 'Cần kiểm QA'}</span>
                      </span>
                      <span className="tabular-nums">
                        {formatShortDateVi(entry.updatedAt)}
                      </span>
                    </div>

                    {/* Google Drive Path Strip */}
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                      <FolderOpen
                        className="h-3.5 w-3.5 shrink-0 text-[#1E3A5F] dark:text-sky-400"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate font-mono">
                        {cleanDrivePath}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Footer: Open Google Drive + Copy Link + Preview */}
                <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
                  <a
                    href={entry.driveUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-testid={`btn-open-drive-${entry.jobId}`}
                    className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#162d4b] dark:bg-sky-600 dark:hover:bg-sky-500"
                  >
                    <span>Mở Google Drive</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => void handleCopyDriveLink(entry)}
                    data-testid={`btn-copy-drive-${entry.jobId}`}
                    aria-label={`Sao chép liên kết Drive của ${entry.title}`}
                    title="Sao chép liên kết Google Drive"
                    className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span className="text-emerald-700 dark:text-emerald-300">
                          Đã chép
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Chép link</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Clean Preview Popup Modal (Audio + Script + All Drive Files) */}
      <PopupModal
        isOpen={Boolean(previewEntry)}
        onClose={() => setPreviewEntry(null)}
        title={previewEntry?.title ?? 'Xem trước video'}
        subtitle={
          previewEntry
            ? `${previewEntry.voiceMeta} · ${previewEntry.durationLabel}`
            : undefined
        }
        testId="video-preview-modal"
      >
        {previewEntry && (
          <div className="space-y-4">
            {/* Direct Google Drive Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {previewEntry.driveLabel}
                </p>
                <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {previewEntry.driveUrl}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopyDriveLink(previewEntry)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {copiedJobId === previewEntry.jobId ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Chép link</span>
                    </>
                  )}
                </button>
                <a
                  href={previewEntry.driveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-1 text-xs font-semibold text-white hover:bg-[#162d4b] dark:bg-sky-600 dark:hover:bg-sky-500"
                >
                  <span>Mở Google Drive</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Inline Audio Preview if available */}
            {previewEntry.audioPreviewUrl && (
              <div className="space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Nghe thử bản thu giọng đọc</span>
                </div>
                <audio
                  controls
                  preload="metadata"
                  src={previewEntry.audioPreviewUrl}
                  className="h-9 w-full"
                />
              </div>
            )}

            {/* Script / Deliverable Summary */}
            {previewEntry.scriptPreview && (
              <div className="space-y-2">
                {previewEntry.scriptTitle && (
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {previewEntry.scriptTitle}
                  </p>
                )}
                <pre className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  {previewEntry.scriptPreview}
                </pre>
              </div>
            )}

            {/* All Linked Files from Job Artifacts */}
            {previewJob && previewJob.artifacts.length > 1 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Tệp đính kèm ({previewJob.artifacts.length})
                </p>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {previewJob.artifacts.map((art) => (
                    <div
                      key={art.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {art.label}
                      </span>
                      {art.type !== 'audio_preview' && (
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-medium text-[#1E3A5F] hover:underline dark:text-sky-400"
                        >
                          <span>Mở</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </PopupModal>
    </section>
  );
}
