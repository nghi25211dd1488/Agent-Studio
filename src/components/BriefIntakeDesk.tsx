import { useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Inbox, Send, Trash2 } from 'lucide-react';
import { SEAT_BY_KEY, SEATS } from '../data/studioData';
import type { Dispatch, RoleKey } from '../types/studio';
import {
  formatShortDateVi,
  getDefaultNextRoleKey,
} from '../utils/studioLogic';

interface BriefIntakeDeskProps {
  dispatches: Dispatch[];
  onAddDispatch: (
    brief: string,
    roleKey: RoleKey,
    nextRoleKey?: RoleKey
  ) => Promise<void>;
  onPromoteDispatch: (id: string) => Promise<void>;
  onDeleteDispatch: (id: string) => Promise<void>;
}

const RELAY_PRESET_CHAINS: {
  id: string;
  label: string;
  agentA: RoleKey;
  agentB: RoleKey;
  sampleBrief: string;
}[] = [
  {
    id: 'research-to-script',
    label: 'Nghiên cứu Hydro → Biên kịch Sol',
    agentA: 'nghien-cuu',
    agentB: 'bien-kich',
    sampleBrief:
      'Tập 3 VI — Thợ đóng tàu ở Venice: tra cứu 15 chi tiết xưởng gỗ Arsenal rồi bàn giao sang Biên kịch Sol viết 20 chương',
  },
  {
    id: 'script-to-prod',
    label: 'Biên kịch Sol → Sản xuất Anda',
    agentA: 'bien-kich',
    agentB: 'san-xuat',
    sampleBrief:
      'Tập 3 VI — Người canh hải đăng Alexandria: viết kịch bản 20 chương ru ngủ rồi bàn giao sang Sản xuất Anda thu giọng Dũng Anda (eleven_v4) + nhạc nền',
  },
  {
    id: 'prod-to-qa',
    label: 'Sản xuất Anda → Kiểm chứng Muse QA',
    agentA: 'san-xuat',
    agentB: 'kiem-chung',
    sampleBrief:
      'Tập 2 VI — Người giặt đồ ở Pompeii: thu giọng Dũng Anda (eleven_v4) + trộn nhạc nền -22 LUFS rồi chuyển Muse QA nghiệm thu 4 luật cứng',
  },
];

export function BriefIntakeDesk({
  dispatches,
  onAddDispatch,
  onPromoteDispatch,
  onDeleteDispatch,
}: BriefIntakeDeskProps) {
  const [brief, setBrief] = useState('');
  const [roleKey, setRoleKey] = useState<RoleKey>('bien-kich');
  const [nextRoleKey, setNextRoleKey] = useState<RoleKey>('san-xuat');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectAgentA = (newAgentA: RoleKey) => {
    setRoleKey(newAgentA);
    setNextRoleKey(getDefaultNextRoleKey(newAgentA));
  };

  const handleApplyChainPreset = (
    preset: (typeof RELAY_PRESET_CHAINS)[number]
  ) => {
    setRoleKey(preset.agentA);
    setNextRoleKey(preset.agentB);
    if (!brief.trim()) {
      setBrief(preset.sampleBrief);
    }
    if (error) setError(null);
  };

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
      await onAddDispatch(trimmed, roleKey, nextRoleKey);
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
            Quầy tiếp nhận Brief &amp; Thiết lập chuỗi giao việc (Agent A làm xong → Agent B tiếp quản)
          </h2>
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
        {/* Form gửi brief + cấu hình chuỗi bàn giao Agent A -> Agent B */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="p-4 sm:p-5 lg:col-span-6"
        >
          <div className="space-y-3.5">
            {/* Mẫu chuỗi phối hợp 1 chạm */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Mẫu chuỗi phối hợp liên hoàn (1 chạm điền sẵn Agent A → Agent B):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {RELAY_PRESET_CHAINS.map((preset) => {
                  const isActive =
                    roleKey === preset.agentA && nextRoleKey === preset.agentB;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyChainPreset(preset)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        isActive
                          ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-500 dark:bg-sky-600'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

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

            {/* Bộ chọn Agent A thực hiện đầu & Agent B tiếp quản */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="brief-seat"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  1. Ghế thực hiện đầu (Agent A)
                </label>
                <select
                  id="brief-seat"
                  name="roleKey"
                  value={roleKey}
                  onChange={(e) =>
                    handleSelectAgentA(e.target.value as RoleKey)
                  }
                  className="mt-1 block min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {SEATS.map((seat) => (
                    <option key={seat.roleKey} value={seat.roleKey}>
                      {seat.name}
                      {seat.standby ? ' (Chờ kích hoạt)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="brief-next-seat"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  2. Làm xong chuyển giao cho (Agent B)
                </label>
                <select
                  id="brief-next-seat"
                  name="nextRoleKey"
                  value={nextRoleKey}
                  onChange={(e) => setNextRoleKey(e.target.value as RoleKey)}
                  className="mt-1 block min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#1E3A5F] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {SEATS.map((seat) => (
                    <option key={seat.roleKey} value={seat.roleKey}>
                      → {seat.name}
                      {seat.standby ? ' (Đang khóa)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <span>Luồng đã chọn:</span>
                <strong>{SEAT_BY_KEY[roleKey]?.shortTitle}</strong>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                <span className="text-amber-700 dark:text-amber-300">
                  Chủ Studio duyệt
                </span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                <strong className="text-[#1E3A5F] dark:text-sky-400">
                  {SEAT_BY_KEY[nextRoleKey]?.shortTitle}
                </strong>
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
        <div className="lg:col-span-6">
          {dispatches.length === 0 ? (
            <div className="flex h-full min-h-[170px] flex-col items-center justify-center px-6 py-8 text-center">
              <Inbox
                className="h-6 w-6 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <p className="mt-2 text-xs font-medium text-slate-700 sm:text-sm dark:text-slate-300">
                Hàng chờ tiếp nhận đang trống
              </p>
              <p className="mt-0.5 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Chọn mẫu chuỗi phối hợp (Agent A → Agent B) ở cột trái và bấm “Nâng thành việc” để đưa thẳng lên bảng điều phối.
              </p>
            </div>
          ) : (
            <ul
              data-testid="dispatch-queue-list"
              className="divide-y divide-slate-200 dark:divide-slate-800"
            >
              {dispatches.map((item) => {
                const seatA = SEAT_BY_KEY[item.roleKey];
                const nextKey =
                  item.nextRoleKey ?? getDefaultNextRoleKey(item.roleKey);
                const seatB = SEAT_BY_KEY[nextKey];
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {seatA?.name ?? item.roleKey}
                        </span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        <span className="rounded bg-sky-50 px-1.5 py-0.5 font-semibold text-[#1E3A5F] dark:bg-sky-950/50 dark:text-sky-300">
                          Tiếp quản: {seatB?.name ?? nextKey}
                        </span>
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
                        onClick={() => void onPromoteDispatch(item.id)}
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
                        onClick={() => void onDeleteDispatch(item.id)}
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
