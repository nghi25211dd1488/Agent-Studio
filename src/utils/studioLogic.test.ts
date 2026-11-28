import test from 'node:test';
import assert from 'node:assert/strict';
import { AI_RESOURCES, INITIAL_JOBS, SEATS } from '../data/studioData';
import {
  applyJobProgressBump,
  applyJobStatusUpdate,
  calculateProgressPercent,
  canBumpJobProgress,
  computeStudioStats,
  createDispatchRecord,
  getDeskCompletedCount,
  getDeskCurrentJob,
  getDeskWaitingJob,
  groupJobsByStatus,
  promoteDispatchRecord,
  removeDispatchById,
} from './studioLogic';

test('seed data preserves exact 5 seats, 7 real jobs, and 10 AI resources', () => {
  assert.equal(SEATS.length, 5);
  assert.equal(INITIAL_JOBS.length, 7);
  assert.equal(AI_RESOURCES.length, 10);

  const neonSeat = SEATS.find((s) => s.roleKey === 'neon');
  assert.ok(neonSeat);
  assert.equal(neonSeat.standby, true);
});

test('computeStudioStats counts real job statuses accurately', () => {
  const stats = computeStudioStats(INITIAL_JOBS);
  assert.equal(stats.running, 1);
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

test('dispatch lifecycle: create, reject empty brief, promote to running job, and delete', () => {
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
  assert.equal(promoted.promotedJob.status, 'running');
  assert.equal(promoted.promotedJob.roleKey, 'bien-kich');
  assert.equal(promoted.promotedJob.progressDone, 0);
  assert.equal(promoted.promotedJob.progressTotal, 4);

  const solNowRunning = getDeskCurrentJob(promoted.jobs, 'bien-kich');
  assert.equal(solNowRunning?.id, 'job-promoted-1');
});

test('updateJobStatus moves job across grouped status buckets', () => {
  const updated = applyJobStatusUpdate(
    INITIAL_JOBS,
    'job-2',
    'waiting_user',
    '2026-11-28T06:15:00Z'
  );
  const grouped = groupJobsByStatus(updated);
  assert.equal(grouped.running.length, 0);
  assert.equal(grouped.waiting_user.length, 2);
  assert.equal(grouped.done.length, 5);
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

  // Unstepped job (progressTotal = 0) stays unchanged
  const beforeUnstepped = jobs.find((j) => j.id === 'job-2')!;
  assert.equal(canBumpJobProgress(beforeUnstepped), false);
  assert.equal(calculateProgressPercent(beforeUnstepped), null);
  const afterUnstepped = applyJobProgressBump(
    jobs,
    'job-2',
    '2026-11-28T06:20:00Z'
  );
  assert.equal(
    afterUnstepped.find((j) => j.id === 'job-2')?.progressDone,
    beforeUnstepped.progressDone
  );
});
