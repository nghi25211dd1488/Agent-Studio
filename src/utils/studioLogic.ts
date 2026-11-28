import type { Dispatch, Job, JobStatus, RoleKey } from '../types/studio';

export interface StudioStats {
  running: number;
  waitingUser: number;
  done: number;
  total: number;
}

export interface GroupedJobs {
  waiting_user: Job[];
  running: Job[];
  done: Job[];
}

export function computeStudioStats(jobs: readonly Job[]): StudioStats {
  let running = 0;
  let waitingUser = 0;
  let done = 0;

  for (const job of jobs) {
    if (job.status === 'running') running += 1;
    else if (job.status === 'waiting_user') waitingUser += 1;
    else if (job.status === 'done') done += 1;
  }

  return {
    running,
    waitingUser,
    done,
    total: jobs.length,
  };
}

export function groupJobsByStatus(jobs: readonly Job[]): GroupedJobs {
  const grouped: GroupedJobs = {
    waiting_user: [],
    running: [],
    done: [],
  };

  for (const job of jobs) {
    grouped[job.status].push(job);
  }

  return grouped;
}

export function getDeskCurrentJob(
  jobs: readonly Job[],
  roleKey: RoleKey
): Job | null {
  const runningForSeat = jobs.filter(
    (job) => job.roleKey === roleKey && job.status === 'running'
  );
  if (runningForSeat.length === 0) return null;

  return runningForSeat.reduce((latest, current) =>
    current.updatedAt > latest.updatedAt ? current : latest
  );
}

export function getDeskWaitingJob(
  jobs: readonly Job[],
  roleKey: RoleKey
): Job | null {
  const waitingForSeat = jobs.filter(
    (job) => job.roleKey === roleKey && job.status === 'waiting_user'
  );
  if (waitingForSeat.length === 0) return null;

  return waitingForSeat.reduce((latest, current) =>
    current.updatedAt > latest.updatedAt ? current : latest
  );
}

export function getDeskCompletedCount(
  jobs: readonly Job[],
  roleKey: RoleKey
): number {
  return jobs.filter(
    (job) => job.roleKey === roleKey && job.status === 'done'
  ).length;
}

export function slugifyVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function createDispatchRecord(
  brief: string,
  roleKey: RoleKey,
  nowIso: string,
  id?: string
): Dispatch {
  const trimmed = brief.trim();
  if (!trimmed) {
    throw new Error('Nội dung brief không được để trống.');
  }

  return {
    id: id ?? `dispatch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    brief: trimmed,
    roleKey,
    createdAt: nowIso,
  };
}

export function removeDispatchById(
  dispatches: readonly Dispatch[],
  id: string
): Dispatch[] {
  return dispatches.filter((item) => item.id !== id);
}

export function promoteDispatchRecord(
  dispatches: readonly Dispatch[],
  jobs: readonly Job[],
  id: string,
  nowIso: string,
  newJobId?: string
): { dispatches: Dispatch[]; jobs: Job[]; promotedJob: Job | null } {
  const target = dispatches.find((item) => item.id === id);
  if (!target) {
    return {
      dispatches: [...dispatches],
      jobs: [...jobs],
      promotedJob: null,
    };
  }

  const promotedJob: Job = {
    id: newJobId ?? `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    slug: slugifyVietnamese(target.brief) || 'viec-moi',
    title: target.brief,
    detail: 'Nâng từ quầy tiếp nhận brief sang bảng điều phối sản xuất.',
    roleKey: target.roleKey,
    status: 'running',
    progressDone: 0,
    progressTotal: 4,
    progressLabel: 'bước',
    updatedAt: nowIso,
  };

  return {
    dispatches: dispatches.filter((item) => item.id !== id),
    jobs: [promotedJob, ...jobs],
    promotedJob,
  };
}

export function applyJobStatusUpdate(
  jobs: readonly Job[],
  id: string,
  status: JobStatus,
  nowIso: string
): Job[] {
  return jobs.map((job) =>
    job.id === id
      ? {
          ...job,
          status,
          updatedAt: nowIso,
        }
      : job
  );
}

export function applyJobProgressBump(
  jobs: readonly Job[],
  id: string,
  nowIso: string
): Job[] {
  return jobs.map((job) => {
    if (job.id !== id) return job;
    if (job.progressTotal <= 0) return job;

    const nextDone = Math.min(job.progressDone + 1, job.progressTotal);
    if (nextDone === job.progressDone) return job;

    return {
      ...job,
      progressDone: nextDone,
      updatedAt: nowIso,
    };
  });
}

export function calculateProgressPercent(job: Pick<Job, 'progressDone' | 'progressTotal'>): number | null {
  if (job.progressTotal <= 0) return null;
  const ratio = Math.max(0, Math.min(1, job.progressDone / job.progressTotal));
  return Math.round(ratio * 100);
}

export function canBumpJobProgress(job: Pick<Job, 'progressDone' | 'progressTotal'>): boolean {
  return job.progressTotal > 0 && job.progressDone < job.progressTotal;
}

export function formatShortDateVi(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month} · ${hours}:${minutes}`;
}
