import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BackendError,
  StudioBackendEngine,
  sanitizeStudioDataForClient,
} from './studioBackend';

test('StudioBackendEngine: getStudio returns sanitized V2 seed data without vaultSecretRef or email leaks', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });
  const studio = engine.getStudio();

  assert.equal(studio.jobs.length, 7);
  assert.equal(studio.approvals.length, 1);
  assert.equal(studio.questions.length, 1);
  assert.equal(studio.presences.length, 5);
  assert.equal(studio.resources.length, 10);

  // Security check: no resource has vaultSecretRef or @gmail.com
  const serialized = JSON.stringify(studio);
  assert.equal(serialized.includes('vaultSecretRef'), false);
  assert.equal(serialized.includes('@gmail.com'), false);
});

test('StudioBackendEngine: addDispatch -> promoteDispatch creates new job in queued status and updates seat presence', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });
  const nowIso = '2026-11-28T06:00:00Z';

  const afterAdd = engine.addDispatch({
    brief: 'Tập 3 VI — Thợ rèn ở Kyoto: nghiên cứu tư liệu lịch sử',
    roleKey: 'nghien-cuu',
    nowIso,
  });
  assert.equal(afterAdd.dispatches.length, 1);
  const dispatchId = afterAdd.dispatches[0].id;

  const afterPromote = engine.promoteDispatch({
    id: dispatchId,
    nowIso,
  });
  assert.equal(afterPromote.dispatches.length, 0);
  assert.equal(afterPromote.jobs.length, 8);
  assert.equal(afterPromote.jobs[0].status, 'queued');
  assert.equal(afterPromote.jobs[0].roleKey, 'nghien-cuu');
});

test('StudioBackendEngine: approveAndHandoff enforces 4-rule QA policy gate and blocks violations with POLICY_VIOLATION', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });

  // Attempt to hand off Vietnamese episode 2 to Hydrogen (nghien-cuu) -> violates RULE_NO_HYDROGEN_FINAL
  assert.throws(
    () => {
      engine.approveAndHandoff({
        approvalId: 'apr-tap-2-vi',
        targetRoleKey: 'nghien-cuu',
        overrideBrief: 'Xuất sản phẩm cuối bằng Hydrogen',
        autoStart: true,
      });
    },
    (err: unknown) => {
      assert.ok(err instanceof BackendError);
      assert.equal(err.code, 'POLICY_VIOLATION');
      assert.equal(err.statusCode, 422);
      assert.ok(
        err.violations?.some((v) => v.code === 'RULE_NO_HYDROGEN_FINAL')
      );
      return true;
    }
  );

  // Attempt to hand off to locked Neon seat -> blocked with SEAT_LOCKED
  assert.throws(
    () => {
      engine.approveAndHandoff({
        approvalId: 'apr-tap-2-vi',
        targetRoleKey: 'neon',
        autoStart: true,
      });
    },
    (err: unknown) => {
      assert.ok(err instanceof BackendError);
      assert.equal(err.code, 'SEAT_LOCKED');
      return true;
    }
  );

  // Valid handoff to san-xuat with eleven_v4, Dũng Anda, and nhạc nền passes QA gate
  const afterApprove = engine.approveAndHandoff({
    approvalId: 'apr-tap-2-vi',
    targetRoleKey: 'san-xuat',
    autoStart: true,
    nowIso: '2026-11-28T06:05:00Z',
  });
  assert.equal(afterApprove.approvals[0].status, 'approved');
  assert.equal(afterApprove.jobs[0].roleKey, 'san-xuat');
  assert.equal(afterApprove.jobs[0].status, 'running');
});

test('StudioBackendEngine: requestRevision increments revisionCount and sets job back to running', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });
  const afterRevision = engine.requestRevision({
    approvalId: 'apr-tap-2-vi',
    feedback: 'Bổ sung thêm chi tiết phản ứng hóa học của tro núi lửa ở Chương 14',
    nowIso: '2026-11-28T06:10:00Z',
  });

  assert.equal(afterRevision.approvals[0].status, 'revision');
  const sourceJob = afterRevision.jobs.find((j) => j.id === 'job-1');
  assert.ok(sourceJob);
  assert.equal(sourceJob.status, 'running');
  assert.equal(sourceJob.revisionCount, 2);
});

test('StudioBackendEngine: raiseQuestion pauses job and answerQuestion resumes job to running', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });

  const afterRaise = engine.raiseQuestion({
    jobId: 'job-1',
    fromRoleKey: 'san-xuat',
    question: 'Tập 1 EN có cần xuất thêm bản phụ đề rời (.srt) không?',
    quickOptions: ['Có xuất .srt', 'Chỉ nhúng cứng vào video'],
    nowIso: '2026-11-28T06:12:00Z',
  });

  const pausedJob = afterRaise.jobs.find((j) => j.id === 'job-1');
  assert.equal(pausedJob?.status, 'paused_for_input');
  const newQuestionId = afterRaise.questions[0].id;

  const afterAnswer = engine.answerQuestion({
    questionId: newQuestionId,
    reply: 'Có xuất .srt',
    nowIso: '2026-11-28T06:15:00Z',
  });

  const resumedJob = afterAnswer.jobs.find((j) => j.id === 'job-1');
  assert.equal(resumedJob?.status, 'running');
  assert.equal(resumedJob?.activeQuestionId, null);
  assert.equal(afterAnswer.questions[0].status, 'answered');
  assert.equal(afterAnswer.questions[0].bossReply, 'Có xuất .srt');
});

test('StudioBackendEngine: submitForApproval runs QA policy gate and checkResourceHealth updates timestamps', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });
  const nowIso = '2026-11-28T06:20:00Z';

  const afterSubmit = engine.submitForApproval({
    jobId: 'job-3',
    fromRoleKey: 'nghien-cuu',
    suggestedNextRoleKey: 'bien-kich',
    summary: 'Đã hoàn tất hồ sơ khảo cổ Pompeii 20 mục tư liệu.',
    suggestedNextBrief: 'Viết đề cương kịch bản dựa trên hồ sơ khảo cổ Pompeii.',
    artifactIds: ['art-pompeii-research-v1'],
    nowIso,
  });

  assert.equal(afterSubmit.approvals.length, 2);
  const job3 = afterSubmit.jobs.find((j) => j.id === 'job-3');
  assert.equal(job3?.status, 'waiting_user');

  const afterHealth = engine.checkResourceHealth({
    providerIds: ['all'],
    nowIso,
  });
  assert.equal(afterHealth.resources[0].lastVerifiedAt, nowIso);

  const sanitized = sanitizeStudioDataForClient(afterHealth);
  assert.equal(
    sanitized.resources.some((r) => 'vaultSecretRef' in r),
    false
  );
});

test('StudioBackendEngine: Agent A -> Agent B relay chain preserves nextRoleKey and seeds viewable previewContent', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });
  const nowIso = '2026-11-28T06:25:00Z';

  // 1. Add dispatch with explicit Agent A (nghien-cuu) -> Agent B (bien-kich) chain
  const afterDispatch = engine.addDispatch({
    brief: 'Tập 3 VI — Thợ đóng tàu ở Venice: tra cứu xưởng gỗ Arsenal',
    roleKey: 'nghien-cuu',
    nextRoleKey: 'bien-kich',
    nowIso,
  });
  assert.equal(afterDispatch.dispatches[0].roleKey, 'nghien-cuu');
  assert.equal(afterDispatch.dispatches[0].nextRoleKey, 'bien-kich');

  // 2. Promote dispatch -> new job inherits nextRoleKey and has viewable previewContent
  const afterPromote = engine.promoteDispatch({
    id: afterDispatch.dispatches[0].id,
    nowIso,
  });
  const promotedJob = afterPromote.jobs[0];
  assert.equal(promotedJob.roleKey, 'nghien-cuu');
  assert.equal(promotedJob.nextRoleKey, 'bien-kich');
  assert.equal(promotedJob.artifacts.length, 1);
  assert.ok(promotedJob.artifacts[0].previewContent?.includes('BẢN XEM TRƯỚC'));

  // 3. Submit for approval from Agent A (nghien-cuu) to Agent B (bien-kich)
  const afterSubmit = engine.submitForApproval({
    jobId: promotedJob.id,
    fromRoleKey: 'nghien-cuu',
    suggestedNextRoleKey: 'bien-kich',
    summary: 'Đã hoàn tất 15 mục tư liệu xưởng đóng tàu Arsenal.',
    suggestedNextBrief: 'Viết kịch bản 20 chương từ hồ sơ xưởng đóng tàu Arsenal.',
    nowIso,
  });
  const newApproval = afterSubmit.approvals[0];
  assert.equal(newApproval.fromRoleKey, 'nghien-cuu');
  assert.equal(newApproval.suggestedNextRoleKey, 'bien-kich');

  // 4. Boss approves and hands off to Agent B (bien-kich) -> Agent B receives job with inherited previewContent
  const afterHandoff = engine.approveAndHandoff({
    approvalId: newApproval.id,
    targetRoleKey: 'bien-kich',
    autoStart: true,
    nowIso,
  });
  const agentBJob = afterHandoff.jobs[0];
  assert.equal(agentBJob.roleKey, 'bien-kich');
  assert.equal(agentBJob.nextRoleKey, 'san-xuat');
  assert.equal(agentBJob.status, 'running');
  assert.ok(
    agentBJob.artifacts[0].previewContent?.includes('BIÊN BẢN BÀN GIAO GIỮA CÁC AGENT')
  );
});

test('StudioBackendEngine: QA Self-Verification Checklist toggles violations and selfChecks accurately', () => {
  const engine = new StudioBackendEngine({ persistFilePath: null });
  const nowIso = '2026-11-28T06:30:00Z';

  // Worker unchecks RULE_VI_TTS_MODEL on job-2 -> job enters waiting_qa and records violation
  const afterUncheck = engine.setJobPolicyViolationsForPreview({
    jobId: 'job-2',
    violations: [
      {
        code: 'RULE_VI_TTS_MODEL',
        message: 'Vi phạm RULE_VI_TTS_MODEL: Chưa xác nhận model TTS tiếng Việt là ElevenLabs eleven_v4.',
      },
    ],
    nowIso,
  });
  const job2Flagged = afterUncheck.jobs.find((j) => j.id === 'job-2');
  assert.ok(job2Flagged);
  assert.equal(job2Flagged.status, 'waiting_qa');
  assert.equal(job2Flagged.qaReport.passed, false);
  assert.equal(job2Flagged.qaReport.selfChecks?.RULE_VI_TTS_MODEL, false);
  assert.equal(job2Flagged.qaReport.selfChecks?.RULE_VOICE_FIXED, true);

  // Worker checks all 4 rules -> violations cleared, job-2 returns to running
  const afterReverify = engine.setJobPolicyViolationsForPreview({
    jobId: 'job-2',
    violations: [],
    nowIso,
  });
  const job2Verified = afterReverify.jobs.find((j) => j.id === 'job-2');
  assert.ok(job2Verified);
  assert.equal(job2Verified.status, 'running');
  assert.equal(job2Verified.qaReport.passed, true);
  assert.equal(job2Verified.qaReport.selfChecks?.RULE_VI_TTS_MODEL, true);
});


