import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Inbox, Send, Trash2 } from 'lucide-react';
import { SEAT_BY_KEY, SEATS } from '../data/studioData';
import type { Dispatch, RoleKey } from '../types/studio';
import { formatShortDateVi } from '../utils/studioLogic';

interface BriefIntakeDeskProps {
  dispatches: Dispatch[];
  onAddDispatch: (brief: string, roleKey: RoleKey) => Promise<void>;
  onPromoteDispatch: (id: string) => Promise<void>;
  onDeleteDispatch: (id: string) => Promise<void>;
}

export function BriefIntakeDesk({
  dispatches,
  onAddDispatch,
  onPromoteDispatch,
  onDeleteDispatch,
}: BriefIntakeDeskProps) {
  const [brief, setBrief] = useState('');
  const [roleKey, setRoleKey] = useState<RoleKey>('bien-kich');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = brief.trim();
    if (!trimmed) {
      setError('Vui lòng nhập nội dung brief trước khi gửi vào hàng chờ.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onAddDispatch(trimmed, roleKey);
      setBrief('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể thêm brief vào hàng chờ.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="khu-d"
      aria-labelledby="heading-khu-d"
      className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Standardized Module Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU D
          </span>
          <h2
            id="heading-khu-d"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Quầy tiếp nhận Brief &amp; Hàng chờ điều phối
          </h2>
          <span className="hidden text-xs text-slate-400 xl:inline dark:text-slate-500">
            (addDispatch · promoteDispatch · deleteDispatch)
          </span>
        </div>

        <span
          data-testid="dispatch-queue-count"
          className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400"
        >
          {dispatches.length} brief chờ
        </span>
      </div>

      {/* Unified 12-Col Split Container */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0 dark:divide-slate-800">
        {/* Form gửi brief */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="p-4 sm:p-5 lg:col-span-5"
        >
          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="brief-content"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Nội dung brief mới
              </label>
              <textarea
                id="brief-content"
                name="brief"
                rows={3}
                value={brief}
                onChange={(e) => {
                  setBrief(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Ví dụ: Tập 3 VI — Thợ rèn ở Pompeii: viết đề cương 15 chương..."
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'brief-error' : undefined}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500 dark:focus:ring-sky-500/20"
              />
              {error && (
                <p
                  id="brief-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600 dark:text-red-400"
                >
                  {error}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="brief-seat"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Ghế tiếp nhận
                </label>
                <select
                  id="brief-seat"
                  name="roleKey"
                  value={roleKey}
                  onChange={(e) => setRoleKey(e.target.value as RoleKey)}
                  className="mt-1.5 block min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-500"
                >
                  {SEATS.map((seat) => (
                    <option key={seat.roleKey} value={seat.roleKey}>
                      {seat.name}
                      {seat.standby ? ' (Chờ kích hoạt)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                data-action="addDispatch"
                title="Action: addDispatch"
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#162d4b] disabled:opacity-60 sm:text-sm dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gửi vào hàng chờ</span>
              </button>
            </div>
          </div>
        </form>

        {/* Danh sách hàng chờ brief */}
        <div className="lg:col-span-7">
          {dispatches.length === 0 ? (
            <div className="flex h-full min-h-[150px] flex-col items-center justify-center px-6 py-8 text-center">
              <Inbox
                className="h-6 w-6 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <p className="mt-2 text-xs font-medium text-slate-700 sm:text-sm dark:text-slate-300">
                Hàng chờ tiếp nhận đang trống
              </p>
              <p className="mt-0.5 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Nhập brief ở cột trái và bấm “Nâng thành việc” để đưa thẳng lên bảng điều phối.
              </p>
            </div>
          ) : (
            <ul
              data-testid="dispatch-queue-list"
              className="divide-y divide-slate-200 dark:divide-slate-800"
            >
              {dispatches.map((item) => {
                const seat = SEAT_BY_KEY[item.roleKey];
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {seat?.name ?? item.roleKey}
                        </span>
                        <span className="font-mono">({item.roleKey})</span>
                        <span className="tabular-nums">
                          · {formatShortDateVi(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-900 dark:text-slate-100">
                        {item.brief}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-action="promoteDispatch"
                        title="Action: promoteDispatch"
                        aria-label={`Nâng brief "${item.brief}" thành việc`}
                        onClick={() => onPromoteDispatch(item.id)}
                        className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-[#162d4b] dark:bg-sky-600 dark:hover:bg-sky-500"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Nâng thành việc</span>
                      </button>

                      <button
                        type="button"
                        data-action="deleteDispatch"
                        title="Action: deleteDispatch"
                        aria-label={`Xóa brief "${item.brief}"`}
                        onClick={() => onDeleteDispatch(item.id)}
                        className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
