import { Moon, RefreshCw, Sun } from 'lucide-react';
import type { StudioStats } from '../utils/studioLogic';

interface StudioHeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  stats: StudioStats;
  isRefreshing: boolean;
  onRefresh: () => void;
}

const NAV_ITEMS = [
  { href: '#khu-a', code: 'A', label: 'Sảnh' },
  { href: '#khu-b', code: 'B', label: 'Văn phòng 3D' },
  { href: '#khu-c', code: 'C', label: 'Điều phối' },
  { href: '#khu-d', code: 'D', label: 'Tiếp nhận' },
  { href: '#khu-e', code: 'E', label: 'Tài nguyên' },
];

export function StudioHeader({
  isDark,
  onToggleTheme,
  stats,
  isRefreshing,
  onRefresh,
}: StudioHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <a
            href="#khu-a"
            className="flex items-center gap-2 font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-base dark:text-slate-50"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#1E3A5F] font-mono text-xs font-bold text-white dark:bg-sky-600">
              AS
            </span>
            <span>AGENT STUDIO</span>
          </a>

          <nav
            aria-label="Điều hướng các khu vực văn phòng"
            className="hidden lg:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
              >
                <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  {item.code}.
                </span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Live status counters in header */}
          <div
            data-testid="header-status-summary"
            className="hidden sm:flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="text-slate-600 dark:text-slate-300">
              Đang chạy:{' '}
              <strong className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                {stats.running}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              |
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              Chờ duyệt:{' '}
              <strong className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                {stats.waitingUser}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              |
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              Đã xong:{' '}
              <strong className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {stats.done}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            data-action="getStudio"
            title="Làm mới dữ liệu (Action: getStudio)"
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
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
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Chế độ sáng</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <span>Chế độ tối</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
