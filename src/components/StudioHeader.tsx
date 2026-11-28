import { Command, Moon, RefreshCw, Sun } from 'lucide-react';

interface StudioHeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  pendingApprovalCount: number;
  openQuestionCount: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onJumpToBossDesk?: () => void;
  onOpenCommandPalette?: () => void;
}

const NAV_ITEMS = [
  { href: '#khu-f', code: 'F', label: 'Bàn Chủ Studio' },
  { href: '#khu-a', code: 'A', label: 'Sảnh' },
  { href: '#khu-b', code: 'B', label: 'Văn phòng 3D' },
  { href: '#khu-c', code: 'C', label: 'Điều phối' },
  { href: '#khu-d', code: 'D', label: 'Tiếp nhận' },
  { href: '#khu-e', code: 'E', label: 'Tài nguyên' },
];

export function StudioHeader({
  isDark,
  onToggleTheme,
  pendingApprovalCount,
  openQuestionCount,
  isRefreshing,
  onRefresh,
  onJumpToBossDesk,
  onOpenCommandPalette,
}: StudioHeaderProps) {
  const totalBossItems = pendingApprovalCount + openQuestionCount;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <a
            href="#khu-f"
            onClick={onJumpToBossDesk}
            className="flex items-center gap-2 font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-base dark:text-slate-50"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#1E3A5F] font-mono text-xs font-bold text-white dark:bg-sky-600">
              AS
            </span>
            <span>AGENT STUDIO</span>
          </a>

          <nav
            aria-label="Điều hướng 6 khu vực văn phòng"
            className="hidden lg:flex items-center gap-0.5 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
              >
                <span className="font-mono text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {item.code}.
                </span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Global Command Palette Button (⌘K / Ctrl+K) */}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              data-testid="btn-open-command-palette"
              title="Mở bảng lệnh nhanh & tìm kiếm tức thời (Ctrl+K / ⌘K)"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Command className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span className="hidden md:inline">Lệnh nhanh</span>
              <kbd className="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                ⌘K
              </kbd>
            </button>
          )}

          {/* Always-visible V2 Header Badges: [Chờ duyệt: n] [Câu hỏi mở: n] */}
          <a
            href="#khu-f"
            onClick={onJumpToBossDesk}
            data-testid="header-status-summary"
            className="flex items-center gap-1.5 rounded-lg border border-amber-300/90 bg-amber-50/90 px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors hover:bg-amber-100/80 sm:text-xs dark:border-amber-700/70 dark:bg-amber-950/40 dark:hover:bg-amber-950/70"
            title={`Tổng cần chủ studio quyết định: ${totalBossItems}`}
          >
            <span className="text-amber-950 dark:text-amber-200">
              Chờ duyệt:{' '}
              <strong className="font-mono font-bold text-amber-800 dark:text-amber-300">
                {pendingApprovalCount}
              </strong>
            </span>
            <span aria-hidden="true" className="text-amber-300 dark:text-amber-700">
              |
            </span>
            <span className="text-orange-950 dark:text-orange-200">
              Câu hỏi mở:{' '}
              <strong className="font-mono font-bold text-orange-800 dark:text-orange-300">
                {openQuestionCount}
              </strong>
            </span>
          </a>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            data-action="getStudio"
            title="Làm mới dữ liệu (Action: getStudio)"
            aria-label="Làm mới dữ liệu"
            className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
            }
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span className="hidden sm:inline">Chế độ sáng</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <span className="hidden sm:inline">Chế độ tối</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
