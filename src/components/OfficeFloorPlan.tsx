import { useState } from 'react';
import { Eye, Footprints, Lock, Monitor, UserRound, Users } from 'lucide-react';
import { SEAT_BY_KEY, SEATS } from '../data/studioData';
import { OfficeScene3D } from '../scene/OfficeScene3D';
import type { OfficeMovementMode } from '../scene/officeLayout';
import type { Job, RoleKey, SeatConfig } from '../types/studio';
import {
  getDeskCompletedCount,
  getDeskCurrentJob,
  getDeskWaitingJob,
} from '../utils/studioLogic';
import { StatusBadge } from './StatusBadge';

interface OfficeFloorPlanProps {
  jobs: Job[];
  isDark: boolean;
}

function SeatAvatar({ seat }: { seat: SeatConfig }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <UserRound className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
      <img
        src={seat.portraitUrl}
        alt={`Chân dung ${seat.name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`h-full w-full object-cover object-top ${
          seat.standby ? 'grayscale-[60%] opacity-75' : ''
        }`}
      />
      {seat.standby && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 bottom-0.5 inline-flex h-4 w-4 items-center justify-center rounded bg-white/95 text-slate-700 shadow-2xs dark:bg-slate-900/95 dark:text-slate-300"
        >
          <Lock className="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );
}

export function OfficeFloorPlan({ jobs, isDark }: OfficeFloorPlanProps) {
  const [selectedRole, setSelectedRole] = useState<RoleKey | null>(null);
  const [movementMode, setMovementMode] = useState<OfficeMovementMode>('auto');
  const [moveHint, setMoveHint] = useState<string>(
    'Kéo để xoay góc nhìn · Nhấp bàn/nhân vật hoặc chọn ghế bên phải để soi · Nhấp nền sàn để di chuyển'
  );

  const inspectedSeat = selectedRole ? SEAT_BY_KEY[selectedRole] : null;

  return (
    <section
      id="khu-b"
      aria-labelledby="heading-khu-b"
      className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Standardized Module Header Bar + Integrated 3D Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            KHU B
          </span>
          <h2
            id="heading-khu-b"
            className="text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-50"
          >
            Phòng làm việc 3D &amp; Sơ đồ 5 bàn chuyên trách
          </h2>
        </div>

        {/* Clean Segmented Toolbar (Outside the 3D canvas for zero visual clutter) */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Chế độ di chuyển nhân vật trong văn phòng"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-950"
          >
            <button
              type="button"
              onClick={() => {
                setMovementMode('auto');
                setMoveHint(
                  'Chế độ tự do: ghế có việc ngồi tại bàn, ghế rảnh đi lại trao đổi quanh văn phòng.'
                );
              }}
              className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                movementMode === 'auto'
                  ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tự do di chuyển</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMovementMode('meeting');
                setMoveHint(
                  'Họp bàn trung tâm: 4 ghế đang hoạt động tập trung tại bàn họp (Neon giữ nguyên chờ kích hoạt).'
                );
              }}
              className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                movementMode === 'meeting'
                  ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Họp bàn trung tâm</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMovementMode('desks');
                setMoveHint(
                  'Về bàn làm việc: tất cả ghế quay về vị trí bàn chuyên trách của mình.'
                );
              }}
              className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                movementMode === 'desks'
                  ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Về bàn làm việc</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSelectedRole(null)}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              selectedRole === null
                ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white dark:border-sky-500 dark:bg-sky-600'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Toàn cảnh</span>
          </button>
        </div>
      </div>

      {/* Unified 2-Pane Split: Left 3D Stage (7 cols) + Right 5-Seat Directory (5 cols) */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0 dark:divide-slate-800">
        {/* Left Pane: Unobstructed 3D Virtual Office */}
        <div className="flex flex-col lg:col-span-7">
          <OfficeScene3D
            jobs={jobs}
            isDark={isDark}
            selectedRole={selectedRole}
            movementMode={movementMode}
            onSelectRole={setSelectedRole}
            onHintChange={setMoveHint}
          />

          {/* Compact 1-line status bar under 3D viewport */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/60 px-4 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <span className="truncate">{moveHint}</span>
            {inspectedSeat && (
              <div
                data-testid="selected-desk-inspector"
                className="flex items-center gap-2 shrink-0"
              >
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  Đang soi: {inspectedSeat.name}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedRole(null)}
                  className="font-medium text-[#1E3A5F] underline hover:no-underline dark:text-sky-400"
                >
                  Về góc toàn cảnh 3D
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Standardized 5-Seat Roster List */}
        <div className="divide-y divide-slate-200 lg:col-span-5 dark:divide-slate-800">
          {SEATS.map((seat) => {
            const runningJob = getDeskCurrentJob(jobs, seat.roleKey);
            const waitingJob = getDeskWaitingJob(jobs, seat.roleKey);
            const completedCount = getDeskCompletedCount(jobs, seat.roleKey);
            const isStandby = Boolean(seat.standby);
            const isSelected = selectedRole === seat.roleKey;

            return (
              <article
                key={seat.roleKey}
                data-testid={`desk-${seat.roleKey}`}
                onClick={() =>
                  setSelectedRole(isSelected ? null : seat.roleKey)
                }
                className={`cursor-pointer px-4 py-3 transition-colors ${
                  isSelected
                    ? 'bg-sky-50/70 dark:bg-sky-950/30'
                    : isStandby
                      ? 'bg-slate-50/60 hover:bg-slate-100/70 dark:bg-slate-900/40 dark:hover:bg-slate-800/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <SeatAvatar seat={seat} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {seat.name}
                        </h3>
                        <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                          ({seat.roleKey})
                        </span>
                      </div>

                      {isStandby ? (
                        <StatusBadge variant="standby" label="Chờ kích hoạt" />
                      ) : runningJob ? (
                        <StatusBadge variant="running" label="Đang chạy việc" />
                      ) : waitingJob ? (
                        <StatusBadge
                          variant="waiting_user"
                          label="Chờ chủ duyệt"
                        />
                      ) : (
                        <StatusBadge variant="done" label="Sẵn sàng" />
                      )}
                    </div>

                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      Model: {seat.model}
                    </p>

                    {/* Việc trên bàn */}
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <span className="font-medium text-slate-500 dark:text-slate-400">
                          Việc trên bàn:{' '}
                        </span>
                        {isStandby ? (
                          <span className="text-amber-800 dark:text-amber-300">
                            {waitingJob
                              ? waitingJob.title
                              : seat.standbyReason}
                          </span>
                        ) : runningJob ? (
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {runningJob.title}
                          </span>
                        ) : waitingJob ? (
                          <span className="font-medium text-amber-800 dark:text-amber-300">
                            {waitingJob.title}
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">
                            Bàn trống · đã xong{' '}
                            <strong className="font-mono text-slate-700 dark:text-slate-300">
                              {completedCount}
                            </strong>{' '}
                            việc
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-label={seat.agentName}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedRole(seat.roleKey);
                        }}
                        className={`shrink-0 rounded px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                          isSelected
                            ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {seat.agentName}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
