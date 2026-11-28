import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_JOBS } from '../data/studioData';
import type { RoleKey } from '../types/studio';
import {
  clampWalkablePoint,
  createInitialAgentStates,
  resolveAgentGoal,
  ROOM_BOUNDS,
  stepAgentMotion,
  WORKSTATION_LAYOUTS,
} from './officeLayout';

test('all 5 workstations sit within room bounds without overlapping', () => {
  const keys = Object.keys(WORKSTATION_LAYOUTS) as RoleKey[];
  assert.equal(keys.length, 5);

  for (const key of keys) {
    const desk = WORKSTATION_LAYOUTS[key].deskPos;
    assert.ok(desk.x >= ROOM_BOUNDS.minX && desk.x <= ROOM_BOUNDS.maxX);
    assert.ok(desk.z >= ROOM_BOUNDS.minZ && desk.z <= ROOM_BOUNDS.maxZ);
  }

  // Ensure minimum separation between desks >= 2.2m
  for (let i = 0; i < keys.length; i += 1) {
    for (let j = i + 1; j < keys.length; j += 1) {
      const a = WORKSTATION_LAYOUTS[keys[i]].deskPos;
      const b = WORKSTATION_LAYOUTS[keys[j]].deskPos;
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(dist >= 2.2, `Desks ${keys[i]} and ${keys[j]} overlap (${dist})`);
    }
  }
});

test('clampWalkablePoint constrains out-of-bounds floor clicks inside room', () => {
  const clamped = clampWalkablePoint({ x: 99, z: -42 });
  assert.equal(clamped.x, 5.6);
  assert.equal(clamped.z, -3.6);
});

test('running agent (san-xuat) resolves to seated desk goal while neon stays on standby', () => {
  const andaGoal = resolveAgentGoal('san-xuat', 'auto', INITIAL_JOBS, null, 2);
  assert.equal(andaGoal.shouldSit, true);
  assert.deepEqual(andaGoal.target, WORKSTATION_LAYOUTS['san-xuat'].chairPos);

  const neonGoal = resolveAgentGoal('neon', 'meeting', INITIAL_JOBS, null, 0);
  assert.equal(neonGoal.shouldSit, false);
  assert.deepEqual(neonGoal.target, WORKSTATION_LAYOUTS.neon.standPos);
});

test('stepAgentMotion walks an agent smoothly to meeting table and arrives cleanly', () => {
  const states = createInitialAgentStates(INITIAL_JOBS);
  let sol = states['bien-kich'];
  const meetingGoal = resolveAgentGoal('bien-kich', 'meeting', INITIAL_JOBS, null, 0);

  // Step forward in 0.1s increments until arrival
  for (let i = 0; i < 60; i += 1) {
    sol = stepAgentMotion(sol, meetingGoal, 0.1);
  }

  assert.equal(sol.isMoving, false);
  assert.ok(Math.hypot(sol.x - meetingGoal.target.x, sol.z - meetingGoal.target.z) < 0.01);
  assert.ok(sol.sitBlend < 0.1);
});
