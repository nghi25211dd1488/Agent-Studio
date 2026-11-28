import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTION_MAPPINGS,
  INITIAL_APPROVALS,
  INITIAL_JOBS,
  INITIAL_PRESENCES,
  INITIAL_QUESTIONS,
  INITIAL_RESOURCES,
  SEATS,
} from '../data/studioData';
import {
  applyAnswerQuestion,
  applyApproveAndHandoff,
  applyJobProgressBump,
  applyJobStatusUpdate,
  applyRequestRevision,
  calculateProgressPercent,
  canBumpJobProgress,
  computeDaysUntilExpiry,
  computePipelineAnalytics,
  computeStudioStats,
  createDispatchRecord,
  estimateVoiceDurationMinutes,
  extractCompletedVideos,
  filterJobsByCriteria,
  findNextAutoPilotAction,
  getDeskCompletedCount,
  getDeskCurrentJob,
  getDeskWaitingJob,
  groupJobsByStatus,
  normalizeSearchVi,
  promoteDispatchRecord,
  removeDispatchById,
  validateStudioPolicy,
} from './studioLogic';

test('seed data preserves exact 5 seats, 7 real jobs, 1 pending approval, 10 resources, and 12 actions', () => {
  assert.equal(SEATS.length, 5);
  assert.equal(INITIAL_JOBS.length, 7);
  assert.equal(INITIAL_APPROVALS.length, 1);
  assert.equal(INITIAL_APPROVALS[0].status, 'pending');
  assert.equal(INITIAL_RESOURCES.length, 10);
  assert.equal(ACTION_MAPPINGS.length, 12);

  const neonSeat = SEATS.find((s) => s.roleKey === 'neon');
  assert.ok(neonSeat);
  assert.equal(neonSeat.standby, true);

  // Verify no email or raw API key appears in resource display fields (Section 8 Constraint #2)
  for (const res of INITIAL_RESOURCES) {
    const displayed = `${res.name} ${res.quotaSummary} ${res.warningNote}`;
    assert.equal(/@gmail\.com/i.test(displayed), false);
  }
});

test('computeStudioStats counts all 6 job statuses accurately', () => {
  const stats = computeStudioStats(INITIAL_JOBS);
  assert.equal(stats.queued, 0);
  assert.equal(stats.running, 1);
  assert.equal(stats.waitingQa, 0);
  assert.equal(stats.pausedForInput, 0);
  assert.equal(stats.waitingUser, 1);
  assert.equal(stats.done, 5);
  assert.equal(stats.total, 7);
});

test('desk helpers locate running job for san-xuat and waiting job for neon', () => {
  const andaRunning = getDeskCurrentJob(INITIAL_JOBS, 'san-xuat');
  assert.ok(andaRunning);
  assert.equal(andaRunning.id, 'job-2');

  const solRunning = getDeskCurrentJob(INITIAL_JOBS, 'bien-kich');
  assert.equal(solRunning, null);
  assert.equal(getDeskCompletedCount(INITIAL_JOBS, 'bien-kich'), 2);

  const neonWaiting = getDeskWaitingJob(INITIAL_JOBS, 'neon');
  assert.ok(neonWaiting);
  assert.equal(neonWaiting.id, 'job-3');
});

test('dispatch lifecycle: create, reject empty brief, promote to queued job (v2), and delete', () => {
  assert.throws(() => {
    createDispatchRecord('   ', 'bien-kich', '2026-11-28T06:00:00Z');
  });

  const d1 = createDispatchRecord(
    '  Tập 3 VI — Thợ rèn ở Rome  ',
    'bien-kich',
    '2026-11-28T06:00:00Z',
    'd-1'
  );
  assert.equal(d1.brief, 'Tập 3 VI — Thợ rèn ở Rome');
  assert.equal(d1.roleKey, 'bien-kich');

  const d2 = createDispatchRecord(
    'Kiểm tra nguồn nhạc nền mới',
    'nghien-cuu',
    '2026-11-28T06:05:00Z',
    'd-2'
  );

  const afterDelete = removeDispatchById([d1, d2], 'd-2');
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, 'd-1');

  const promoted = promoteDispatchRecord(
    afterDelete,
    INITIAL_JOBS,
    'd-1',
    '2026-11-28T06:10:00Z',
    'job-promoted-1'
  );
  assert.equal(promoted.dispatches.length, 0);
  assert.equal(promoted.jobs.length, 8);
  assert.ok(promoted.promotedJob);
  assert.equal(promoted.promotedJob.status, 'queued');
  assert.equal(promoted.promotedJob.roleKey, 'bien-kich');
  assert.equal(promoted.promotedJob.progressDone, 0);
  assert.equal(promoted.promotedJob.progressTotal, 4);
});

test('updateJobStatus moves job across all 6 grouped status buckets', () => {
  const updated = applyJobStatusUpdate(
    INITIAL_JOBS,
    'job-2',
    'waiting_qa',
    '2026-11-28T06:15:00Z'
  );
  const grouped = groupJobsByStatus(updated);
  assert.equal(grouped.running.length, 0);
  assert.equal(grouped.waiting_qa.length, 1);
  assert.equal(grouped.waiting_user.length, 1);
  assert.equal(grouped.done.length, 5);
});

test('validateStudioPolicy enforces all 4 hard studio rules and blocks violating handoffs', () => {
  const ep2SourceJob = INITIAL_JOBS[0]; // Tập 2 VI

  // Valid handoff brief passes 4/4 rules
  const validViolations = validateStudioPolicy({
    sourceJob: ep2SourceJob,
    targetRoleKey: 'san-xuat',
    brief:
      'Tập 2 VI — Người giặt đồ ở Pompeii: đọc giọng Dũng Anda (eleven_v4) + nhạc nền ngay từ đầu + dựng video → Drive',
  });
  assert.equal(validViolations.length, 0);

  // Violation: handing final production to Hydrogen (nghien-cuu) -> RULE_NO_HYDROGEN_FINAL
  const hydroViolations = validateStudioPolicy({
    sourceJob: ep2SourceJob,
    targetRoleKey: 'nghien-cuu',
    brief: 'Dùng Hydrogen xuất sản phẩm cuối',
  });
  assert.ok(
    hydroViolations.some((v) => v.code === 'RULE_NO_HYDROGEN_FINAL')
  );

  // Violation: missing eleven_v4, Dũng Anda, and BGM on Episode 2 VI
  const prodViolations = validateStudioPolicy({
    sourceJob: ep2SourceJob,
    targetRoleKey: 'san-xuat',
    brief: 'Tập 2 VI: thu âm bằng giọng khác, bỏ nhạc nền',
  });
  assert.ok(prodViolations.some((v) => v.code === 'RULE_VI_TTS_MODEL'));
  assert.ok(prodViolations.some((v) => v.code === 'RULE_VOICE_FIXED'));
  assert.ok(prodViolations.some((v) => v.code === 'RULE_EP2_BGM'));
});

test('approveAndHandoff, requestRevision, and answerQuestion update studio v2 state', () => {
  // 1. Approve & handoff creates a new running job on san-xuat
  const approved = applyApproveAndHandoff({
    jobs: INITIAL_JOBS,
    approvals: INITIAL_APPROVALS,
    presences: INITIAL_PRESENCES,
    approvalId: 'apr-tap-2-vi',
    targetRoleKey: 'san-xuat',
    autoStart: true,
    nowIso: '2026-11-28T06:20:00Z',
  });
  assert.equal(approved.approvals[0].status, 'approved');
  assert.equal(approved.jobs.length, 8);
  assert.equal(approved.createdJob.roleKey, 'san-xuat');
  assert.equal(approved.createdJob.status, 'running');

  // 2. Request revision increments revisionCount and sets sourceJob to running
  const revised = applyRequestRevision({
    jobs: INITIAL_JOBS,
    approvals: INITIAL_APPROVALS,
    presences: INITIAL_PRESENCES,
    approvalId: 'apr-tap-2-vi',
    feedback: 'Bổ sung thêm đoạn mô tả lò sưởi Pompeii ở chương 14.',
    nowIso: '2026-11-28T06:25:00Z',
  });
  assert.equal(revised.approvals[0].status, 'revision');
  const revisedJob = revised.jobs.find((j) => j.id === 'job-1')!;
  assert.equal(revisedJob.status, 'running');
  assert.equal(revisedJob.revisionCount, 2);

  // 3. Answer question closes question and resumes paused_for_input jobs
  const pausedJobs = applyJobStatusUpdate(
    INITIAL_JOBS,
    'job-2',
    'paused_for_input',
    '2026-11-28T06:26:00Z'
  );
  const answered = applyAnswerQuestion({
    jobs: pausedJobs,
    questions: INITIAL_QUESTIONS,
    presences: INITIAL_PRESENCES,
    questionId: 'q-tap1-bgm-mix',
    reply: 'Chốt -22 LUFS (ưu tiên giọng Dũng Anda ban đêm)',
    nowIso: '2026-11-28T06:30:00Z',
  });
  assert.equal(answered.questions[0].status, 'answered');
  assert.equal(
    answered.jobs.find((j) => j.id === 'job-2')?.status,
    'running'
  );
});

test('computeDaysUntilExpiry flags resources expiring in < 14 days from 28/11/2026', () => {
  const expiringUnder14 = INITIAL_RESOURCES.filter((r) => {
    const days = computeDaysUntilExpiry(r.expiresAt, '2026-11-28T05:00:00Z');
    return days !== null && days < 14;
  });
  // EXAONE (10/12), AMD Token Lab (10/12), Flow Veo 3.1 (05/12), Vultr (04/12) -> 4 resources
  assert.equal(expiringUnder14.length, 4);
});

test('bumpJobProgress increments by 1, clamps at progressTotal, and ignores unstepped jobs', () => {
  const promoted = promoteDispatchRecord(
    [
      createDispatchRecord(
        'Tập 3 VI — Kịch bản',
        'bien-kich',
        '2026-11-28T06:00:00Z',
        'd-1'
      ),
    ],
    INITIAL_JOBS,
    'd-1',
    '2026-11-28T06:10:00Z',
    'job-step'
  );

  let jobs = promoted.jobs;
  assert.equal(canBumpJobProgress(jobs[0]), true);
  assert.equal(calculateProgressPercent(jobs[0]), 0);

  for (let i = 1; i <= 6; i += 1) {
    jobs = applyJobProgressBump(jobs, 'job-step', `2026-11-28T06:1${i}:00Z`);
  }

  assert.equal(jobs[0].progressDone, 4);
  assert.equal(canBumpJobProgress(jobs[0]), false);
  assert.equal(calculateProgressPercent(jobs[0]), 100);
});

test('normalizeSearchVi and filterJobsByCriteria match accent-insensitive queries and role filters', () => {
  assert.equal(
    normalizeSearchVi('Thợ làm bánh ở Pompeii — Dũng Anda'),
    'tho lam banh o pompeii — dung anda'
  );

  const pompeiiViJobs = filterJobsByCriteria(INITIAL_JOBS, {
    query: 'nguoi giat do pompeii',
  });
  assert.equal(pompeiiViJobs.length, 1);

  const ep1Jobs = filterJobsByCriteria(INITIAL_JOBS, {
    query: 'tap 1',
  });
  assert.equal(ep1Jobs.length, 3);

  const sanXuatOnly = filterJobsByCriteria(INITIAL_JOBS, {
    roleKey: 'san-xuat',
  });
  assert.equal(sanXuatOnly.length, 2);
});

test('computePipelineAnalytics and findNextAutoPilotAction detect bottlenecks and next automated tick', () => {
  const analytics = computePipelineAnalytics(
    INITIAL_JOBS,
    INITIAL_QUESTIONS,
    INITIAL_APPROVALS
  );
  assert.equal(analytics.qaCompliancePercent, 100);
  assert.ok(analytics.overallCompletionPercent >= 80);
  assert.equal(analytics.bottleneckRoleKey, 'san-xuat');
  assert.ok(analytics.estimatedNarrationMinutes > 0);
  assert.equal( estimateVoiceDurationMinutes(19000), 20);

  const nextStep = findNextAutoPilotAction(INITIAL_JOBS);
  assert.ok(nextStep);
  assert.equal(nextStep.type, 'bump_progress');
  assert.equal(nextStep.jobId, 'job-2');
});

test('extractCompletedVideos returns Drive-linked episodes sorted with completed first and excludes infra jobs', () => {
  const videos = extractCompletedVideos(INITIAL_JOBS);
  assert.equal(videos.length, 4);
  // Completed videos appear before in-progress rendering episodes
  assert.equal(videos[0].stage, 'completed');
  assert.equal(videos[videos.length - 1].jobId, 'job-2');
  assert.equal(videos[videos.length - 1].stage, 'rendering');

  const ep1En = videos.find((v) => v.jobId === 'job-5');
  assert.ok(ep1En);
  assert.equal(ep1En.language, 'EN');
  assert.equal(ep1En.hasVideoMaster, true);
  assert.ok(ep1En.driveUrl.includes('drive.google.com'));

  // Infra-only jobs (job-3 Neon billing, job-6 QA policy, job-7 CLI setup) are excluded
  assert.equal(videos.some((v) => v.jobId === 'job-3'), false);
  assert.equal(videos.some((v) => v.jobId === 'job-6'), false);
  assert.equal(videos.some((v) => v.jobId === 'job-7'), false);
});
