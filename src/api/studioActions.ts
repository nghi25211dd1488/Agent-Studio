import { INITIAL_JOBS } from '../data/studioData';
import type { JobStatus, RoleKey, StudioData } from '../types/studio';
import {
  applyJobProgressBump,
  applyJobStatusUpdate,
  createDispatchRecord,
  promoteDispatchRecord,
  removeDispatchById,
} from '../utils/studioLogic';

const STORAGE_KEY = 'agent-studio-state-v1';

let memoryStore: StudioData | null = null;

function createSeedState(): StudioData {
  return {
    jobs: INITIAL_JOBS.map((job) => ({ ...job })),
    dispatches: [],
  };
}

function readStore(): StudioData {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StudioData;
        if (Array.isArray(parsed.jobs) && Array.isArray(parsed.dispatches)) {
          return parsed;
        }
      }
      const seeded = createSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
  } catch {
    // Fallback to in-memory store if storage is unavailable
  }

  if (!memoryStore) {
    memoryStore = createSeedState();
  }
  return memoryStore;
}

function writeStore(next: StudioData): StudioData {
  memoryStore = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors in sandboxed contexts
  }
  return next;
}

/**
 * Action 1/6: getStudio
 * Lấy toàn bộ bảng việc (jobs) + hàng chờ brief (dispatches).
 */
export async function getStudio(): Promise<StudioData> {
  return readStore();
}

/**
 * Action 2/6: addDispatch
 * Thêm brief mới vào quầy tiếp nhận với ghế nhận (roleKey).
 */
export async function addDispatch(params: {
  brief: string;
  roleKey: RoleKey;
}): Promise<StudioData> {
  const current = readStore();
  const nextDispatch = createDispatchRecord(
    params.brief,
    params.roleKey,
    new Date().toISOString()
  );
  return writeStore({
    ...current,
    dispatches: [nextDispatch, ...current.dispatches],
  });
}

/**
 * Action 3/6: deleteDispatch
 * Xóa một brief khỏi hàng chờ tiếp nhận theo id.
 */
export async function deleteDispatch(params: {
  id: string;
}): Promise<StudioData> {
  const current = readStore();
  return writeStore({
    ...current,
    dispatches: removeDispatchById(current.dispatches, params.id),
  });
}

/**
 * Action 4/6: promoteDispatch
 * Nâng brief thành việc trên bảng điều phối, gán cho ghế của brief.
 */
export async function promoteDispatch(params: {
  id: string;
}): Promise<StudioData> {
  const current = readStore();
  const { dispatches, jobs } = promoteDispatchRecord(
    current.dispatches,
    current.jobs,
    params.id,
    new Date().toISOString()
  );
  return writeStore({ jobs, dispatches });
}

/**
 * Action 5/6: updateJobStatus
 * Đổi trạng thái một việc trên bảng điều phối.
 */
export async function updateJobStatus(params: {
  id: string;
  status: JobStatus;
}): Promise<StudioData> {
  const current = readStore();
  return writeStore({
    ...current,
    jobs: applyJobStatusUpdate(
      current.jobs,
      params.id,
      params.status,
      new Date().toISOString()
    ),
  });
}

/**
 * Action 6/6: bumpJobProgress
 * Tăng tiến độ một việc thêm 1 bước (tối đa = progressTotal).
 */
export async function bumpJobProgress(params: {
  id: string;
}): Promise<StudioData> {
  const current = readStore();
  return writeStore({
    ...current,
    jobs: applyJobProgressBump(
      current.jobs,
      params.id,
      new Date().toISOString()
    ),
  });
}
