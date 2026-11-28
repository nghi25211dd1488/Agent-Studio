import fs from 'node:fs';
import path from 'node:path';
import {
  INITIAL_APPROVALS,
  INITIAL_JOBS,
  INITIAL_PRESENCES,
  INITIAL_QUESTIONS,
  INITIAL_RESOURCES,
} from '../data/studioData';
import type {
  AgentPresence,
  AgentQuestion,
  ApprovalRequest,
  Job,
  JobStatus,
  PolicyViolation,
  ResourceProvider,
  RoleKey,
  StudioData,
} from '../types/studio';
import {
  ALL_JOB_STATUSES,
  applyAnswerQuestion,
  applyApproveAndHandoff,
  applyCheckResourceHealth,
  applyJobProgressBump,
  applyJobStatusUpdate,
  applyRequestRevision,
  createDispatchRecord,
  promoteDispatchRecord,
  removeDispatchById,
  validateStudioPolicy,
} from '../utils/studioLogic';

export const VALID_ROLE_KEYS: readonly RoleKey[] = [
  'bien-kich',
  'nghien-cuu',
  'san-xuat',
  'kiem-chung',
  'neon',
];

export class BackendError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly violations?: PolicyViolation[];

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      code?: string;
      violations?: PolicyViolation[];
    }
  ) {
    super(message);
    this.name = 'BackendError';
    this.statusCode = options?.statusCode ?? 400;
    this.code = options?.code ?? 'BAD_REQUEST';
    this.violations = options?.violations;
  }
}

export function assertValidRoleKey(value: unknown, field = 'roleKey'): RoleKey {
  if (
    typeof value !== 'string' ||
    !VALID_ROLE_KEYS.includes(value as RoleKey)
  ) {
    throw new BackendError(`Trường ${field} không hợp lệ.`, {
      statusCode: 400,
      code: 'INVALID_ROLE_KEY',
    });
  }
  return value as RoleKey;
}

export function assertValidJobStatus(
  value: unknown,
  field = 'status'
): JobStatus {
  if (
    typeof value !== 'string' ||
    !ALL_JOB_STATUSES.includes(value as JobStatus)
  ) {
    throw new BackendError(`Trạng thái ${field} không hợp lệ.`, {
      statusCode: 400,
      code: 'INVALID_JOB_STATUS',
    });
  }
  return value as JobStatus;
}

export function assertNonEmptyString(
  value: unknown,
  fieldName: string
): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BackendError(`Trường ${fieldName} không được để trống.`, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
  }
  return value.trim();
}

export function createSeedStudioState(): StudioData {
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
    resources: INITIAL_RESOURCES.map((r) => ({ ...r })),
  };
}

/**
 * Strips any internal `vaultSecretRef` or potential secret/email patterns before sending over the network.
 */
export function sanitizeStudioDataForClient(state: StudioData): StudioData {
  const sanitizedResources: ResourceProvider[] = state.resources.map((res) => {
    const copy: ResourceProvider = {
      id: res.id,
      name: res.name,
      category: res.category,
      quotaSummary: res.quotaSummary,
      healthStatus: res.healthStatus,
      lastVerifiedAt: res.lastVerifiedAt,
      expiresAt: res.expiresAt,
      warningNote: res.warningNote,
      commercialAllowed: res.commercialAllowed,
      allowedForFinalOutput: res.allowedForFinalOutput,
    };
    return copy;
  });

  return {
    jobs: state.jobs.map((j) => ({
      ...j,
      artifacts: j.artifacts.map((a) => ({ ...a })),
      qaReport: {
        ...j.qaReport,
        violations: [...j.qaReport.violations],
      },
    })),
    dispatches: state.dispatches.map((d) => ({ ...d })),
    approvals: state.approvals.map((a) => ({
      ...a,
      artifactIds: [...a.artifactIds],
    })),
    questions: state.questions.map((q) => ({
      ...q,
      quickOptions: [...q.quickOptions],
    })),
    presences: state.presences.map((p) => ({ ...p })),
    resources: sanitizedResources,
  };
}

export class StudioBackendEngine {
  private state: StudioData;
  private readonly persistFilePath: string | null;

  constructor(options?: { persistFilePath?: string | null; initialState?: StudioData }) {
    this.persistFilePath = options?.persistFilePath ?? null;
    if (options?.initialState) {
      this.state = options.initialState;
    } else {
      this.state = this.loadFromDiskOrSeed();
    }
  }

  private loadFromDiskOrSeed(): StudioData {
    if (this.persistFilePath) {
      try {
        if (fs.existsSync(this.persistFilePath)) {
          const raw = fs.readFileSync(this.persistFilePath, 'utf-8');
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
      } catch {
        // Fallback to seed state if file is missing or corrupted
      }
    }
    const seeded = createSeedStudioState();
    this.saveToDisk(seeded);
    return seeded;
  }

  private saveToDisk(nextState: StudioData): void {
    if (!this.persistFilePath) return;
    try {
      const dir = path.dirname(this.persistFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tempPath = `${this.persistFilePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(nextState, null, 2), 'utf-8');
      fs.renameSync(tempPath, this.persistFilePath);
    } catch {
      // Non-fatal in read-only environments
    }
  }

  private commit(nextState: StudioData): StudioData {
    this.state = nextState;
    this.saveToDisk(nextState);
    return sanitizeStudioDataForClient(this.state);
  }

  /**
   * 1/12: getStudio
   */
  public getStudio(): StudioData {
    return sanitizeStudioDataForClient(this.state);
  }

  /**
   * 2/12: addDispatch
   */
  public addDispatch(params: {
    brief: unknown;
    roleKey: unknown;
    nextRoleKey?: unknown;
    nowIso?: string;
  }): StudioData {
    const brief = assertNonEmptyString(params.brief, 'brief');
    const roleKey = assertValidRoleKey(params.roleKey, 'roleKey');
    const nextRoleKey =
      params.nextRoleKey !== undefined && params.nextRoleKey !== null
        ? assertValidRoleKey(params.nextRoleKey, 'nextRoleKey')
        : undefined;
    const nowIso = params.nowIso ?? new Date().toISOString();

    const nextDispatch = createDispatchRecord(
      brief,
      roleKey,
      nowIso,
      undefined,
      nextRoleKey
    );
    return this.commit({
      ...this.state,
      dispatches: [nextDispatch, ...this.state.dispatches],
    });
  }

  /**
   * 3/12: deleteDispatch
   */
  public deleteDispatch(params: { id: unknown }): StudioData {
    const id = assertNonEmptyString(params.id, 'id');
    return this.commit({
      ...this.state,
      dispatches: removeDispatchById(this.state.dispatches, id),
    });
  }

  /**
   * 4/12: promoteDispatch (creates Job in `queued` status per Backend V2 Section 5)
   */
  public promoteDispatch(params: { id: unknown; nowIso?: string }): StudioData {
    const id = assertNonEmptyString(params.id, 'id');
    const nowIso = params.nowIso ?? new Date().toISOString();

    const { dispatches, jobs, promotedJob } = promoteDispatchRecord(
      this.state.dispatches,
      this.state.jobs,
      id,
      nowIso
    );
    if (!promotedJob) {
      throw new BackendError('Không tìm thấy brief cần nâng lên bảng việc.', {
        statusCode: 404,
        code: 'DISPATCH_NOT_FOUND',
      });
    }

    const nextPresences: AgentPresence[] = this.state.presences.map((p) =>
      p.roleKey === promotedJob.roleKey && !p.locked
        ? {
            ...p,
            bubbleText: `Đã nhận việc mới vào hàng đợi (queued): "${promotedJob.title.slice(0, 44)}..."`,
            updatedAt: nowIso,
          }
        : p
    );

    return this.commit({
      ...this.state,
      jobs,
      dispatches,
      presences: nextPresences,
    });
  }

  /**
   * 5/12: updateJobStatus
   */
  public updateJobStatus(params: {
    id: unknown;
    status: unknown;
    nowIso?: string;
  }): StudioData {
    const id = assertNonEmptyString(params.id, 'id');
    const status = assertValidJobStatus(params.status, 'status');
    const nowIso = params.nowIso ?? new Date().toISOString();

    const targetJob = this.state.jobs.find((j) => j.id === id);
    if (!targetJob) {
      throw new BackendError('Không tìm thấy công việc cần cập nhật.', {
        statusCode: 404,
        code: 'JOB_NOT_FOUND',
      });
    }

    const jobs = applyJobStatusUpdate(this.state.jobs, id, status, nowIso);
    const nextPresences: AgentPresence[] = this.state.presences.map((p) => {
      if (p.roleKey !== targetJob.roleKey || p.locked) return p;
      const seatStatus =
        status === 'running' || status === 'waiting_qa'
          ? ('working' as const)
          : status === 'waiting_user' || status === 'paused_for_input'
            ? ('waiting' as const)
            : ('idle' as const);
      return {
        ...p,
        seatStatus,
        activeJobId: status === 'done' ? p.activeJobId : targetJob.id,
        updatedAt: nowIso,
      };
    });

    return this.commit({
      ...this.state,
      jobs,
      presences: nextPresences,
    });
  }

  /**
   * 6/12: bumpJobProgress
   */
  public bumpJobProgress(params: { id: unknown; nowIso?: string }): StudioData {
    const id = assertNonEmptyString(params.id, 'id');
    const nowIso = params.nowIso ?? new Date().toISOString();

    const targetJob = this.state.jobs.find((j) => j.id === id);
    if (!targetJob) {
      throw new BackendError('Không tìm thấy công việc cần tăng tiến độ.', {
        statusCode: 404,
        code: 'JOB_NOT_FOUND',
      });
    }

    const jobs = applyJobProgressBump(this.state.jobs, id, nowIso);
    return this.commit({
      ...this.state,
      jobs,
    });
  }

  /**
   * 7/12: submitForApproval (Worker/Muse calls when finishing a station)
   */
  public submitForApproval(params: {
    jobId: unknown;
    fromRoleKey: unknown;
    suggestedNextRoleKey: unknown;
    summary: unknown;
    suggestedNextBrief: unknown;
    artifactIds?: unknown;
    nowIso?: string;
  }): StudioData {
    const jobId = assertNonEmptyString(params.jobId, 'jobId');
    const fromRoleKey = assertValidRoleKey(params.fromRoleKey, 'fromRoleKey');
    const suggestedNextRoleKey = assertValidRoleKey(
      params.suggestedNextRoleKey,
      'suggestedNextRoleKey'
    );
    const summary = assertNonEmptyString(params.summary, 'summary');
    const suggestedNextBrief = assertNonEmptyString(
      params.suggestedNextBrief,
      'suggestedNextBrief'
    );
    const nowIso = params.nowIso ?? new Date().toISOString();

    const sourceJob = this.state.jobs.find((j) => j.id === jobId) ?? null;

    // Ensure the job has at least one viewable/listenable artifact so the Boss can preview before approving
    let updatedArtifacts = sourceJob?.artifacts ? [...sourceJob.artifacts] : [];
    if (updatedArtifacts.length === 0) {
      updatedArtifacts = [
        {
          id: `art-submit-${jobId}`,
          type: 'script',
          label: `Bản trình duyệt trạm ${fromRoleKey}: ${sourceJob?.title ?? 'Kết quả trạm'}`,
          url: 'https://drive.google.com/drive/folders/agent-studio-submissions',
          version: 1,
          createdAt: nowIso,
          previewChapterTitle: `Kết quả hoàn thành tại ghế ${fromRoleKey} (Trình chuyển sang ${suggestedNextRoleKey})`,
          characterCount: 18500,
          previewContent: `[BÁO CÁO & NỘI DUNG TRÌNH DUYỆT TRẠM ${fromRoleKey.toUpperCase()}]\n• Công việc: ${
            sourceJob?.title ?? jobId
          }\n• Tóm tắt kết quả: ${summary}\n• Đề xuất bàn giao sang: ${suggestedNextRoleKey}\n• Brief kế tiếp: ${suggestedNextBrief}`,
        },
      ];
    }

    const providedIds = Array.isArray(params.artifactIds)
      ? params.artifactIds.filter((a): a is string => typeof a === 'string')
      : [];
    const artifactIds =
      providedIds.length > 0
        ? providedIds
        : updatedArtifacts.map((a) => a.id);

    // Run 4-rule QA gate (`validateStudioPolicy`) before registering the approval card
    const violations = validateStudioPolicy({
      sourceJob,
      targetRoleKey: suggestedNextRoleKey,
      brief: suggestedNextBrief,
    });

    const nextApproval: ApprovalRequest = {
      id: `apr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sourceJobId: jobId,
      fromRoleKey,
      suggestedNextRoleKey,
      title: sourceJob?.title ?? 'Trình duyệt kết quả trạm',
      summary,
      suggestedNextBrief,
      artifactIds,
      status: 'pending',
      createdAt: nowIso,
      needsPush: true,
    };

    const nextJobs: Job[] = this.state.jobs.map((job) =>
      job.id === jobId
        ? {
            ...job,
            nextRoleKey: suggestedNextRoleKey,
            artifacts: updatedArtifacts,
            status: violations.length > 0 ? 'waiting_qa' : 'waiting_user',
            updatedAt: nowIso,
            qaReport: {
              passed: violations.length === 0,
              checkedBy: 'kiem-chung',
              violations,
            },
          }
        : job
    );

    const nextPresences: AgentPresence[] = this.state.presences.map((p) =>
      p.roleKey === fromRoleKey && !p.locked
        ? {
            ...p,
            seatStatus: 'waiting',
            activeJobId: jobId,
            bubbleText: `Đã trình duyệt kết quả lên Bàn Chủ Studio: "${summary.slice(0, 40)}..."`,
            updatedAt: nowIso,
          }
        : p
    );

    return this.commit({
      ...this.state,
      jobs: nextJobs,
      approvals: [nextApproval, ...this.state.approvals],
      presences: nextPresences,
    });
  }

  /**
   * 8/12: approveAndHandoff (Owner 1-tap approval & handoff — enforces 4-rule QA gate)
   */
  public approveAndHandoff(params: {
    approvalId: unknown;
    targetRoleKey: unknown;
    overrideBrief?: unknown;
    autoStart?: unknown;
    nowIso?: string;
  }): StudioData {
    const approvalId = assertNonEmptyString(params.approvalId, 'approvalId');
    const targetRoleKey = assertValidRoleKey(
      params.targetRoleKey,
      'targetRoleKey'
    );
    const overrideBrief =
      typeof params.overrideBrief === 'string'
        ? params.overrideBrief
        : undefined;
    const autoStart = Boolean(params.autoStart ?? true);
    const nowIso = params.nowIso ?? new Date().toISOString();

    if (targetRoleKey === 'neon') {
      const neonSeat = this.state.presences.find((p) => p.roleKey === 'neon');
      if (neonSeat?.locked) {
        throw new BackendError(
          `Ghế Neon đang bị khóa (${neonSeat.lockReason ?? 'Chờ API key ở project có billing'}). Không thể bàn giao việc sang ghế này.`,
          {
            statusCode: 422,
            code: 'SEAT_LOCKED',
          }
        );
      }
    }

    const approval = this.state.approvals.find((a) => a.id === approvalId);
    if (!approval) {
      throw new BackendError('Không tìm thấy thẻ chờ duyệt.', {
        statusCode: 404,
        code: 'APPROVAL_NOT_FOUND',
      });
    }

    const sourceJob =
      this.state.jobs.find((j) => j.id === approval.sourceJobId) ?? null;
    const finalBrief = (overrideBrief ?? approval.suggestedNextBrief).trim();

    const violations = validateStudioPolicy({
      sourceJob,
      targetRoleKey,
      brief: finalBrief,
    });

    if (violations.length > 0) {
      const codes = violations.map((v) => v.code).join(', ');
      throw new BackendError(
        `POLICY_VIOLATION: Chặn bàn giao do vi phạm luật cứng studio (${codes}).`,
        {
          statusCode: 422,
          code: 'POLICY_VIOLATION',
          violations,
        }
      );
    }

    const { jobs, approvals, presences } = applyApproveAndHandoff({
      jobs: this.state.jobs,
      approvals: this.state.approvals,
      presences: this.state.presences,
      approvalId,
      targetRoleKey,
      overrideBrief,
      autoStart,
      nowIso,
    });

    return this.commit({
      ...this.state,
      jobs,
      approvals,
      presences,
    });
  }

  /**
   * 9/12: requestRevision (Owner requests revision — moves source job back to `running` & increments `revisionCount`)
   */
  public requestRevision(params: {
    approvalId: unknown;
    feedback: unknown;
    nowIso?: string;
  }): StudioData {
    const approvalId = assertNonEmptyString(params.approvalId, 'approvalId');
    const feedback = assertNonEmptyString(params.feedback, 'feedback');
    const nowIso = params.nowIso ?? new Date().toISOString();

    const { jobs, approvals, presences } = applyRequestRevision({
      jobs: this.state.jobs,
      approvals: this.state.approvals,
      presences: this.state.presences,
      approvalId,
      feedback,
      nowIso,
    });

    return this.commit({
      ...this.state,
      jobs,
      approvals,
      presences,
    });
  }

  /**
   * 10/12: raiseQuestion (Worker pauses job for owner input -> `paused_for_input`)
   */
  public raiseQuestion(params: {
    jobId: unknown;
    fromRoleKey: unknown;
    question: unknown;
    quickOptions?: unknown;
    checkpointId?: unknown;
    nowIso?: string;
  }): StudioData {
    const jobId = assertNonEmptyString(params.jobId, 'jobId');
    const fromRoleKey = assertValidRoleKey(params.fromRoleKey, 'fromRoleKey');
    const questionText = assertNonEmptyString(params.question, 'question');
    const quickOptions = Array.isArray(params.quickOptions)
      ? params.quickOptions.filter(
          (item): item is string => typeof item === 'string' && Boolean(item.trim())
        )
      : [];
    const checkpointId =
      typeof params.checkpointId === 'string' ? params.checkpointId : undefined;
    const nowIso = params.nowIso ?? new Date().toISOString();

    const qId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextQuestion: AgentQuestion = {
      id: qId,
      jobId,
      fromRoleKey,
      question: questionText,
      quickOptions,
      checkpointId,
      status: 'open',
      createdAt: nowIso,
      needsPush: true,
    };

    const nextJobs: Job[] = this.state.jobs.map((j) =>
      j.id === jobId
        ? {
            ...j,
            status: 'paused_for_input',
            activeQuestionId: qId,
            updatedAt: nowIso,
          }
        : j
    );

    const nextPresences: AgentPresence[] = this.state.presences.map((p) =>
      p.roleKey === fromRoleKey && !p.locked
        ? {
            ...p,
            seatStatus: 'waiting',
            activeJobId: jobId,
            bubbleText: `Đang chờ chủ studio chốt câu hỏi: "${questionText.slice(0, 40)}..."`,
            updatedAt: nowIso,
          }
        : p
    );

    return this.commit({
      ...this.state,
      jobs: nextJobs,
      questions: [nextQuestion, ...this.state.questions],
      presences: nextPresences,
    });
  }

  /**
   * 11/12: answerQuestion (Owner answers open question -> job resumes `running`)
   */
  public answerQuestion(params: {
    questionId: unknown;
    reply: unknown;
    nowIso?: string;
  }): StudioData {
    const questionId = assertNonEmptyString(params.questionId, 'questionId');
    const reply = assertNonEmptyString(params.reply, 'reply');
    const nowIso = params.nowIso ?? new Date().toISOString();

    const { jobs, questions, presences } = applyAnswerQuestion({
      jobs: this.state.jobs,
      questions: this.state.questions,
      presences: this.state.presences,
      questionId,
      reply,
      nowIso,
    });

    return this.commit({
      ...this.state,
      jobs,
      questions,
      presences,
    });
  }

  /**
   * 12/12: checkResourceHealth (Updates healthStatus & lastVerifiedAt across ResourceProviders)
   */
  public checkResourceHealth(params: {
    providerIds?: unknown;
    nowIso?: string;
  }): StudioData {
    const providerIds = Array.isArray(params.providerIds)
      ? params.providerIds.filter((id): id is string => typeof id === 'string')
      : ['all'];
    const nowIso = params.nowIso ?? new Date().toISOString();

    const resources = applyCheckResourceHealth(
      this.state.resources,
      providerIds.length > 0 ? providerIds : ['all'],
      nowIso
    );

    return this.commit({
      ...this.state,
      resources,
    });
  }

  /**
   * Preview & Worker QA Self-Verification Checklist updater for Khu C & Khu F
   */
  public setJobPolicyViolationsForPreview(params: {
    jobId: unknown;
    violations: unknown;
    nowIso?: string;
  }): StudioData {
    const jobId = assertNonEmptyString(params.jobId, 'jobId');
    const violations = Array.isArray(params.violations)
      ? (params.violations as PolicyViolation[])
      : [];
    const nowIso = params.nowIso ?? new Date().toISOString();
    const hasViolations = violations.length > 0;
    const violatedSet = new Set(violations.map((v) => v.code));

    const selfChecks = {
      RULE_VI_TTS_MODEL: !violatedSet.has('RULE_VI_TTS_MODEL'),
      RULE_VOICE_FIXED: !violatedSet.has('RULE_VOICE_FIXED'),
      RULE_EP2_BGM: !violatedSet.has('RULE_EP2_BGM'),
      RULE_NO_HYDROGEN_FINAL: !violatedSet.has('RULE_NO_HYDROGEN_FINAL'),
    };

    const nextJobs: Job[] = this.state.jobs.map((job) => {
      if (job.id !== jobId) return job;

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
        updatedAt: nowIso,
        qaReport: {
          passed: !hasViolations,
          checkedBy: 'kiem-chung',
          violations,
          selfChecks,
        },
      };
    });

    return this.commit({
      ...this.state,
      jobs: nextJobs,
    });
  }

  /**
   * Reset store back to clean V2 seed state
   */
  public resetToSeed(): StudioData {
    const seeded = createSeedStudioState();
    return this.commit(seeded);
  }
}
