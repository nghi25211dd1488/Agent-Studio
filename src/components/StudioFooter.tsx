import { ChevronRight, ShieldCheck } from 'lucide-react';
import {
  ACTION_MAPPINGS,
  STUDIO_HARD_RULES,
  STUDIO_WORKFLOW_STEPS,
} from '../data/studioData';

export function StudioFooter() {
  return (
    <footer
      aria-label="Quy trình sản xuất, 4 luật cứng và bảng ánh xạ 12 hành động của Agent Studio v2"
      className="mt-8 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/80"
    >
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top 2-Col Block: Workflow 6 Steps + 4 Hard Studio Rules */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Quy trình 6 bước */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950/50">
            <h2 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
              Quy trình điều phối 6 bước (Backend v2)
            </h2>
            <ol className="mt-2.5 flex flex-wrap items-center gap-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {STUDIO_WORKFLOW_STEPS.map((step, idx) => (
                <li key={step} className="inline-flex items-center">
                  <span className="font-mono text-[11px] font-semibold text-slate-400 tabular-nums dark:text-slate-500">
                    {idx + 1}.
                  </span>
                  <span className="ml-1 font-medium text-slate-800 dark:text-slate-200">
                    {step}
                  </span>
                  {idx < STUDIO_WORKFLOW_STEPS.length - 1 && (
                    <ChevronRight
                      className="mx-1.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-600"
                      aria-hidden="true"
                    />
                  )}
                </li>
              ))}
            </ol>
            <p className="mt-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              Luồng máy trạng thái: queued → running → waiting_qa → waiting_user → done (rẽ nhánh paused_for_input khi có câu hỏi mở).
            </p>
          </div>

          {/* 4 Luật sản xuất cứng (validateStudioPolicy) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400"
                aria-hidden="true"
              />
              <h2 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                Cổng kiểm chứng 4 luật sản xuất cứng (validateStudioPolicy)
              </h2>
            </div>
            <ul className="mt-2 grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2 dark:text-slate-300">
              {STUDIO_HARD_RULES.map((rule) => (
                <li key={rule.code} className="flex flex-col gap-0.5">
                  <code className="font-mono text-[11px] font-bold text-[#1E3A5F] dark:text-sky-400">
                    {rule.code}
                  </code>
                  <span>{rule.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bảng ánh xạ 12 Action bàn giao (Mục 2.2) */}
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
              Bảng ánh xạ 12 hành động kỹ thuật (Hợp đồng Backend v2 — Mục 2.2)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              6 action gốc + 6 action điều phối v2
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
              <thead className="bg-slate-50/50 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-3.5 py-2 font-semibold">
                    Action
                  </th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">
                    Nhóm
                  </th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">
                    Khu vực
                  </th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">
                    Nút / Sự kiện gọi
                  </th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">
                    Tham số
                  </th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">
                    Tác dụng
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white text-slate-700 dark:divide-slate-800 dark:bg-slate-900 dark:text-slate-300">
                {ACTION_MAPPINGS.map((row) => (
                  <tr key={row.action}>
                    <td className="px-3.5 py-2 font-mono font-semibold text-[#1E3A5F] whitespace-nowrap dark:text-sky-400">
                      {row.action}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-[11px] uppercase whitespace-nowrap">
                      <span
                        className={`rounded px-1.5 py-0.5 font-semibold ${
                          row.group === 'v2'
                            ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {row.group}
                      </span>
                    </td>
                    <td className="px-3.5 py-2 whitespace-nowrap">{row.area}</td>
                    <td className="px-3.5 py-2">{row.trigger}</td>
                    <td className="px-3.5 py-2 font-mono text-slate-500 whitespace-nowrap dark:text-slate-400">
                      {row.params}
                    </td>
                    <td className="px-3.5 py-2">{row.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-1 border-t border-slate-200 pt-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
          <span>Agent Studio · Nền tảng điều phối văn phòng sản xuất AI</span>
          <span>Bản bàn giao UI v2 · 28/11/2026</span>
        </div>
      </div>
    </footer>
  );
}
