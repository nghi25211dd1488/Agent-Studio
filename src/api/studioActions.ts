import {
  INITIAL_APPROVALS,
  INITIAL_JOBS,
  INITIAL_PRESENCES,
  INITIAL_QUESTIONS,
  INITIAL_RESOURCES,
} from '../data/studioData';
import type {
  ApprovalRequest,
  JobStatus,
  PolicyViolation,
  RoleKey,
  StudioActionName,
  StudioData,
} from '../types/studio';
import {
  applyAnswerQuestion,
  applyApproveAndHandoff,
  applyCheckResourceHealth,
  applyJobProgressBump,
  applyJobStatusUpdate,
  applyRequestRevision,
  createDispatchRecord,
  promoteDispatchRecord,
  removeDispatchById,
} from '../utils/studioLogic';

const STORAGE_KEY = 'agent-studio-state-v2';

let memoryStore: StudioData | null = null;

function createSeedState(): StudioData {
  return {
    jobs: INITIAL_JOBS.map((job) => ({
      ...job,
      artifacts: job.artifacts.map((a) => ({ ...a })),
      qaReport: {
        ...job.qaReport,
        violations: [...job.qaReport.violations],
      },
    })),
    dispatches: [],
    approvals: INITIAL_APPROVALS.map((a) => ({
      ...a,
      artifactIds: [...a.artifactIds],
    })),
    questions: INITIAL_QUESTIONS.map((q) => ({
      ...q,
      quickOptions: [...q.quickOptions],
    })),
    presences: INITIAL_PRESENCES.map((p) => ({ ...p })),
    resources: INITIAL_RESOURCES.map((r) => {
      const copy = { ...r };
      delete copy.vaultSecretRef;
      return copy;
    }),
  };
}

function readLocalCache(): StudioData {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StudioData;
        if (
          Array.isArray(parsed.jobs) &&
          Array.isArray(parsed.dispatches) &&
          Array.isArray(parsed.approvals) &&
          Array.isArray(parsed.questions) &&
          Array.isArray(parsed.presences) &&
          Array.isArray(parsed.resources)
        ) {
          return parsed;
        }
      }
    }
  } catch {
    // Fallback to memory store
  }

  if (!memoryStore) {
    memoryStore = createSeedState();
  }
  return memoryStore;
}

function writeLocalCache(next: StudioData): StudioData {
  memoryStore = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

interface BackendApiEnvelope {
  ok: boolean;
  action?: string;
  data?: StudioData;
  code?: string;
  error?: string;
}

async function callBackendEndpoint<TParams extends Record<string, unknown>>(
  endpoint: StudioActionName | 'setJobPolicyViolationsForPreview',
  params?: TParams
): Promise<StudioData | null> {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return null;
  }

  const response = await window.fetch(`/api/studio/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(params ?? {}),
  });

  const payload = (await response.json()) as BackendApiEnvelope;

  if (!response.ok || !payload.ok) {
    throw new Error(
      payload.error ?? `Lỗi từ Backend V2 (${response.status}): ${endpoint}`
    );
  }

  if (payload.data) {
    return writeLocalCache(payload.data);
  }
  return null;
}

/**
 * Action 1/12: getStudio
 */
export async function getStudio(): Promise<StudioData> {
  try {
    const remote = await callBackendEndpoint('getStudio');
    if (remote) return remote;
  } catch {
    // Fallback to local cache only if network unreachable
  }
  return readLocalCache();
}

/**
 * Action 2/12: addDispatch
 */
export async function addDispatch(params: {
  brief: string;
  roleKey: RoleKey;
  nextRoleKey?: RoleKey;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('addDispatch', params);
  if (remote) return remote;

  const current = readLocalCache();
  const nextDispatch = createDispatchRecord(
    params.brief,
    params.roleKey,
    new Date().toISOString(),
    undefined,
    params.nextRoleKey
  );
  return writeLocalCache({
    ...current,
    dispatches: [nextDispatch, ...current.dispatches],
  });
}

/**
 * Action 3/12: deleteDispatch
 */
export async function deleteDispatch(params: {
  id: string;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('deleteDispatch', params);
  if (remote) return remote;

  const current = readLocalCache();
  return writeLocalCache({
    ...current,
    dispatches: removeDispatchById(current.dispatches, params.id),
  });
}

/**
 * Action 4/12: promoteDispatch (creates new Job in `queued` status per Section 5)
 */
export async function promoteDispatch(params: {
  id: string;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('promoteDispatch', params);
  if (remote) return remote;

  const current = readLocalCache();
  const { dispatches, jobs } = promoteDispatchRecord(
    current.dispatches,
    current.jobs,
    params.id,
    new Date().toISOString()
  );
  return writeLocalCache({
    ...current,
    jobs,
    dispatches,
  });
}

/**
 * Action 5/12: updateJobStatus
 */
export async function updateJobStatus(params: {
  id: string;
  status: JobStatus;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('updateJobStatus', params);
  if (remote) return remote;

  const current = readLocalCache();
  return writeLocalCache({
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
 * Action 6/12: bumpJobProgress
 */
export async function bumpJobProgress(params: {
  id: string;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('bumpJobProgress', params);
  if (remote) return remote;

  const current = readLocalCache();
  return writeLocalCache({
    ...current,
    jobs: applyJobProgressBump(
      current.jobs,
      params.id,
      new Date().toISOString()
    ),
  });
}

/**
 * Action 7/12: submitForApproval (Worker/Muse action)
 */
export async function submitForApproval(params: {
  jobId: string;
  fromRoleKey: RoleKey;
  suggestedNextRoleKey: RoleKey;
  summary: string;
  suggestedNextBrief: string;
  artifactIds: string[];
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('submitForApproval', params);
  if (remote) return remote;

  const current = readLocalCache();
  const nowIso = new Date().toISOString();
  const sourceJob = current.jobs.find((j) => j.id === params.jobId);
  const nextApproval: ApprovalRequest = {
    id: `apr-${Date.now()}`,
    sourceJobId: params.jobId,
    fromRoleKey: params.fromRoleKey,
    suggestedNextRoleKey: params.suggestedNextRoleKey,
    title: sourceJob?.title ?? 'Trình duyệt kết quả trạm',
    summary: params.summary,
    suggestedNextBrief: params.suggestedNextBrief,
    artifactIds: params.artifactIds,
    status: 'pending',
    createdAt: nowIso,
    needsPush: true,
  };
  return writeLocalCache({
    ...current,
    approvals: [nextApproval, ...current.approvals],
  });
}

/**
 * Action 8/12: approveAndHandoff (Chủ studio — Khu F)
 */
export async function approveAndHandoff(params: {
  approvalId: string;
  targetRoleKey: RoleKey;
  overrideBrief?: string;
  autoStart: boolean;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('approveAndHandoff', params);
  if (remote) return remote;

  const current = readLocalCache();
  const { jobs, approvals, presences } = applyApproveAndHandoff({
    jobs: current.jobs,
    approvals: current.approvals,
    presences: current.presences,
    approvalId: params.approvalId,
    targetRoleKey: params.targetRoleKey,
    overrideBrief: params.overrideBrief,
    autoStart: params.autoStart,
    nowIso: new Date().toISOString(),
  });
  return writeLocalCache({
    ...current,
    jobs,
    approvals,
    presences,
  });
}

/**
 * Action 9/12: requestRevision (Chủ studio — Khu F)
 */
export async function requestRevision(params: {
  approvalId: string;
  feedback: string;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('requestRevision', params);
  if (remote) return remote;

  const current = readLocalCache();
  const { jobs, approvals, presences } = applyRequestRevision({
    jobs: current.jobs,
    approvals: current.approvals,
    presences: current.presences,
    approvalId: params.approvalId,
    feedback: params.feedback,
    nowIso: new Date().toISOString(),
  });
  return writeLocalCache({
    ...current,
    jobs,
    approvals,
    presences,
  });
}

/**
 * Action 10/12: raiseQuestion (Worker action)
 */
export async function raiseQuestion(params: {
  jobId: string;
  fromRoleKey: RoleKey;
  question: string;
  quickOptions: string[];
  checkpointId?: string;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('raiseQuestion', params);
  if (remote) return remote;

  const current = readLocalCache();
  const nowIso = new Date().toISOString();
  const qId = `q-${Date.now()}`;
  return writeLocalCache({
    ...current,
    questions: [
      {
        id: qId,
        jobId: params.jobId,
        fromRoleKey: params.fromRoleKey,
        question: params.question,
        quickOptions: params.quickOptions,
        checkpointId: params.checkpointId,
        status: 'open',
        createdAt: nowIso,
        needsPush: true,
      },
      ...current.questions,
    ],
    jobs: current.jobs.map((j) =>
      j.id === params.jobId
        ? {
            ...j,
            status: 'paused_for_input',
            activeQuestionId: qId,
            updatedAt: nowIso,
          }
        : j
    ),
  });
}

/**
 * Action 11/12: answerQuestion (Chủ studio — Khu F)
 */
export async function answerQuestion(params: {
  questionId: string;
  reply: string;
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('answerQuestion', params);
  if (remote) return remote;

  const current = readLocalCache();
  const { jobs, questions, presences } = applyAnswerQuestion({
    jobs: current.jobs,
    questions: current.questions,
    presences: current.presences,
    questionId: params.questionId,
    reply: params.reply,
    nowIso: new Date().toISOString(),
  });
  return writeLocalCache({
    ...current,
    jobs,
    questions,
    presences,
  });
}

/**
 * Action 12/12: checkResourceHealth (Khu E)
 */
export async function checkResourceHealth(params: {
  providerIds: string[];
}): Promise<StudioData> {
  const remote = await callBackendEndpoint('checkResourceHealth', params);
  if (remote) return remote;

  const current = readLocalCache();
  const nextResources = applyCheckResourceHealth(
    current.resources,
    params.providerIds,
    new Date().toISOString()
  );
  return writeLocalCache({
    ...current,
    resources: nextResources,
  });
}

/**
 * Helper for UI QA Gate demonstration: toggles a policy violation on a source job
 * on the backend server so the owner can inspect the locked button & red POLICY_VIOLATION banner state.
 */
export async function setJobPolicyViolationsForPreview(params: {
  jobId: string;
  violations: PolicyViolation[];
}): Promise<StudioData> {
  const remote = await callBackendEndpoint(
    'setJobPolicyViolationsForPreview',
    params
  );
  if (remote) return remote;

  const current = readLocalCache();
  const hasViolations = params.violations.length > 0;
  const violatedSet = new Set(params.violations.map((v) => v.code));
  const selfChecks = {
    RULE_VI_TTS_MODEL: !violatedSet.has('RULE_VI_TTS_MODEL'),
    RULE_VOICE_FIXED: !violatedSet.has('RULE_VOICE_FIXED'),
    RULE_EP2_BGM: !violatedSet.has('RULE_EP2_BGM'),
    RULE_NO_HYDROGEN_FINAL: !violatedSet.has('RULE_NO_HYDROGEN_FINAL'),
  };

  return writeLocalCache({
    ...current,
    jobs: current.jobs.map((job) => {
      if (job.id !== params.jobId) return job;
      const nextStatus: JobStatus = hasViolations
        ? 'waiting_qa'
        : job.status === 'waiting_qa'
          ? job.id === 'job-1'
            ? 'done'
            : 'running'
          : job.status;
      return {
        ...job,
        status: nextStatus,
        qaReport: {
          passed: !hasViolations,
          checkedBy: 'kiem-chung',
          violations: params.violations,
          selfChecks,
        },
      };
    }),
  });
}
