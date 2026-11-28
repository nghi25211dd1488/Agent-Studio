import { ChevronRight, ShieldCheck } from 'lucide-react';
import {
  ACTION_MAPPINGS,
  STUDIO_HARD_RULES,
  STUDIO_WORKFLOW_STEPS,
} from '../data/studioData';

export function StudioFooter() {
  return (
    <footer
      aria-label="Quy trình sản xuất, luật cứng và bảng ánh xạ hành động của Agent Studio"
      className="mt-8 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/80"
    >
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top 2-Col Block: Workflow 6 Steps + 4 Hard Studio Rules */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Quy trình 6 bước */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-6 dark:border-slate-800 dark:bg-slate-950/50">
            <h2 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
              Quy trình vận hành 6 bước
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
          </div>

          {/* 4 Luật sản xuất cứng */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-6 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400"
                aria-hidden="true"
              />
              <h2 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                4 Luật sản xuất cứng
              </h2>
            </div>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-slate-700 sm:grid-cols-2 dark:text-slate-300">
              {STUDIO_HARD_RULES.map((rule, idx) => (
                <li key={rule} className="flex items-start gap-1.5">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                    0{idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bảng ánh xạ 6 Action bàn giao */}
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
              Bảng ánh xạ 6 hành động kỹ thuật (Muse Space)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Chỉ gọi đúng 6 action đang chạy thật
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
                    Khu vực
                  </th>
                  <th scope="col" className="px-3.5 py-2 font-semibold">
                    Nút gọi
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
          <span>Agent Studio · Văn phòng sản xuất nội dung AI</span>
          <span>Bản giao diện chuẩn hoá · 28/11/2026</span>
        </div>
      </div>
    </footer>
  );
}
