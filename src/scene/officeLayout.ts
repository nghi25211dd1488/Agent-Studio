import type { Job, RoleKey } from '../types/studio';
import { getDeskCurrentJob, getDeskWaitingJob } from '../utils/studioLogic';

export interface Vec2XZ {
  x: number;
  z: number;
}

export interface WorkstationLayout {
  roleKey: RoleKey;
  deskPos: Vec2XZ;
  deskRotationY: number;
  chairPos: Vec2XZ;
  standPos: Vec2XZ;
  meetingPos: Vec2XZ;
  cameraPos: { x: number; y: number; z: number };
  cameraTarget: { x: number; y: number; z: number };
  accentHex: number;
  shirtHex: number;
  hairHex: number;
  skinHex: number;
  hasGlasses?: boolean;
  hasHeadphones?: boolean;
  isFemale?: boolean;
}

export type OfficeMovementMode = 'auto' | 'meeting' | 'desks';

export interface AgentMotionState {
  roleKey: RoleKey;
  x: number;
  z: number;
  rotationY: number;
  targetX: number;
  targetZ: number;
  isMoving: boolean;
  sitBlend: number; // 1 = seated at desk, 0 = standing/walking
  walkPhase: number;
  idleTimer: number;
  customTarget: Vec2XZ | null;
}

export const ROOM_BOUNDS = {
  minX: -6.4,
  maxX: 6.4,
  minZ: -4.2,
  maxZ: 4.0,
};

export const OVERVIEW_CAMERA = {
  pos: { x: 0.4, y: 8.8, z: 10.6 },
  target: { x: 0, y: 0.9, z: -0.4 },
};

export const WORKSTATION_LAYOUTS: Record<RoleKey, WorkstationLayout> = {
  'bien-kich': {
    roleKey: 'bien-kich',
    deskPos: { x: -4.75, z: -1.35 },
    deskRotationY: 0.34,
    chairPos: { x: -4.45, z: -0.52 },
    standPos: { x: -3.55, z: -0.1 },
    meetingPos: { x: -1.45, z: 1.05 },
    cameraPos: { x: -2.2, y: 3.0, z: 2.5 },
    cameraTarget: { x: -4.6, y: 1.1, z: -1.1 },
    accentHex: 0x1e3a5f,
    shirtHex: 0x334155,
    hairHex: 0x1c1917,
    skinHex: 0xf0c7a5,
    hasGlasses: true,
    isFemale: false,
  },
  'nghien-cuu': {
    roleKey: 'nghien-cuu',
    deskPos: { x: -1.9, z: -3.3 },
    deskRotationY: 0.0,
    chairPos: { x: -1.9, z: -2.4 },
    standPos: { x: -1.9, z: -1.35 },
    meetingPos: { x: -0.7, z: 0.35 },
    cameraPos: { x: -0.8, y: 3.0, z: 1.1 },
    cameraTarget: { x: -1.9, y: 1.1, z: -3.0 },
    accentHex: 0x1d4ed8,
    shirtHex: 0x1e3a8a,
    hairHex: 0x18181b,
    skinHex: 0xf4cfb0,
    hasGlasses: true,
    isFemale: true,
  },
  'kiem-chung': {
    roleKey: 'kiem-chung',
    deskPos: { x: 1.95, z: -3.3 },
    deskRotationY: 0.0,
    chairPos: { x: 1.95, z: -2.4 },
    standPos: { x: 1.95, z: -1.35 },
    meetingPos: { x: 0.75, z: 0.35 },
    cameraPos: { x: 0.9, y: 3.0, z: 1.1 },
    cameraTarget: { x: 1.95, y: 1.1, z: -3.0 },
    accentHex: 0x0f766e,
    shirtHex: 0x334155,
    hairHex: 0x171717,
    skinHex: 0xf2cab0,
    isFemale: true,
  },
  'san-xuat': {
    roleKey: 'san-xuat',
    deskPos: { x: 4.75, z: -1.35 },
    deskRotationY: -0.34,
    chairPos: { x: 4.45, z: -0.52 },
    standPos: { x: 3.35, z: -0.1 },
    meetingPos: { x: 1.5, z: 1.15 },
    cameraPos: { x: 2.35, y: 3.0, z: 2.5 },
    cameraTarget: { x: 4.6, y: 1.1, z: -1.1 },
    accentHex: 0x15803d,
    shirtHex: 0x475569,
    hairHex: 0x1c1917,
    skinHex: 0xe9bc97,
    hasHeadphones: true,
    isFemale: false,
  },
  neon: {
    roleKey: 'neon',
    deskPos: { x: 4.55, z: 2.35 },
    deskRotationY: -0.45,
    chairPos: { x: 4.1, z: 3.15 },
    standPos: { x: 3.35, z: 2.5 },
    meetingPos: { x: 3.35, z: 2.5 },
    cameraPos: { x: 1.8, y: 2.9, z: 5.5 },
    cameraTarget: { x: 4.4, y: 1.1, z: 2.5 },
    accentHex: 0x64748b,
    shirtHex: 0x94a3b8,
    hairHex: 0x1f2937,
    skinHex: 0xf0ceb5,
    isFemale: true,
  },
};

export const ROAM_WAYPOINTS: Vec2XZ[] = [
  { x: -2.2, z: 1.5 },
  { x: -1.4, z: 2.85 },
  { x: 0.0, z: 2.95 },
  { x: 1.55, z: 2.65 },
  { x: 2.1, z: 0.2 },
  { x: -2.6, z: 0.1 },
  { x: 0.1, z: -0.6 },
];

export function clampWalkablePoint(point: Vec2XZ): Vec2XZ {
  return {
    x: Math.max(-5.6, Math.min(5.6, point.x)),
    z: Math.max(-3.6, Math.min(3.5, point.z)),
  };
}

export function createInitialAgentStates(
  jobs: readonly Job[]
): Record<RoleKey, AgentMotionState> {
  const keys: RoleKey[] = [
    'bien-kich',
    'nghien-cuu',
    'san-xuat',
    'kiem-chung',
    'neon',
  ];

  const states = {} as Record<RoleKey, AgentMotionState>;

  keys.forEach((roleKey, idx) => {
    const layout = WORKSTATION_LAYOUTS[roleKey];
    const running = getDeskCurrentJob(jobs, roleKey);
    const waiting = getDeskWaitingJob(jobs, roleKey);
    const isStandby = roleKey === 'neon';

    // Running agents sit actively at their desk; standby neon stands beside locked pod;
    // ready agents start near their desk or at chair ready to roam
    const startAtChair = Boolean(running) || (!isStandby && !waiting && idx % 2 === 0);
    const startPos = isStandby
      ? layout.standPos
      : startAtChair
        ? layout.chairPos
        : layout.standPos;

    states[roleKey] = {
      roleKey,
      x: startPos.x,
      z: startPos.z,
      rotationY: isStandby
        ? -Math.PI * 0.65
        : startAtChair
          ? layout.deskRotationY + Math.PI
          : Math.PI * 0.15,
      targetX: startPos.x,
      targetZ: startPos.z,
      isMoving: false,
      sitBlend: startAtChair && !isStandby ? 1 : 0,
      walkPhase: idx * 1.3,
      idleTimer: 2.5 + idx * 1.4,
      customTarget: null,
    };
  });

  return states;
}

export function resolveAgentGoal(
  roleKey: RoleKey,
  mode: OfficeMovementMode,
  jobs: readonly Job[],
  customTarget: Vec2XZ | null,
  waypointIndex: number
): { target: Vec2XZ; shouldSit: boolean; faceAngle: number } {
  const layout = WORKSTATION_LAYOUTS[roleKey];

  // Neon standby seat remains stationed at its standby pod unless explicitly given a custom target
  if (roleKey === 'neon') {
    if (customTarget) {
      return { target: clampWalkablePoint(customTarget), shouldSit: false, faceAngle: 0 };
    }
    return {
      target: layout.standPos,
      shouldSit: false,
      faceAngle: -Math.PI * 0.65,
    };
  }

  if (customTarget) {
    return {
      target: clampWalkablePoint(customTarget),
      shouldSit: false,
      faceAngle: 0,
    };
  }

  if (mode === 'meeting') {
    // Face center of collaboration table (0, 1.4)
    const angleToTable = Math.atan2(
      0 - layout.meetingPos.x,
      1.4 - layout.meetingPos.z
    );
    return {
      target: layout.meetingPos,
      shouldSit: false,
      faceAngle: angleToTable,
    };
  }

  if (mode === 'desks') {
    return {
      target: layout.chairPos,
      shouldSit: true,
      faceAngle: layout.deskRotationY + Math.PI,
    };
  }

  // 'auto' mode: agents with running jobs work seated at their desk;
  // waiting_user agents stand near desk; idle agents alternate between desk and roaming waypoints
  const hasRunning = Boolean(getDeskCurrentJob(jobs, roleKey));
  if (hasRunning) {
    return {
      target: layout.chairPos,
      shouldSit: true,
      faceAngle: layout.deskRotationY + Math.PI,
    };
  }

  const hasWaiting = Boolean(getDeskWaitingJob(jobs, roleKey));
  if (hasWaiting) {
    return {
      target: layout.standPos,
      shouldSit: false,
      faceAngle: 0,
    };
  }

  // Alternate between chair and scenic office waypoint
  if (waypointIndex < 0) {
    return {
      target: layout.chairPos,
      shouldSit: true,
      faceAngle: layout.deskRotationY + Math.PI,
    };
  }

  const wp = ROAM_WAYPOINTS[waypointIndex % ROAM_WAYPOINTS.length];
  return {
    target: wp,
    shouldSit: false,
    faceAngle: Math.atan2(0 - wp.x, 1.4 - wp.z),
  };
}

function normalizeAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function stepAgentMotion(
  state: AgentMotionState,
  goal: { target: Vec2XZ; shouldSit: boolean; faceAngle: number },
  dt: number,
  speed = 1.65
): AgentMotionState {
  const safeDt = Math.min(Math.max(dt, 0), 0.2);
  const dx = goal.target.x - state.x;
  const dz = goal.target.z - state.z;
  const dist = Math.hypot(dx, dz);

  let nextX = state.x;
  let nextZ = state.z;
  let nextRotY = state.rotationY;
  let isMoving = false;
  let nextWalkPhase = state.walkPhase;
  let nextSitBlend = state.sitBlend;

  if (dist > 0.08) {
    isMoving = true;
    // Stand up first before walking smoothly
    nextSitBlend = Math.max(0, state.sitBlend - safeDt * 4.5);

    const step = Math.min(dist, speed * safeDt);
    nextX = state.x + (dx / dist) * step;
    nextZ = state.z + (dz / dist) * step;

    const desiredHeading = Math.atan2(dx, dz);
    const angleDiff = normalizeAngleDelta(desiredHeading - state.rotationY);
    nextRotY = state.rotationY + angleDiff * Math.min(1, safeDt * 8.5);
    nextWalkPhase = state.walkPhase + safeDt * 7.2;
  } else {
    nextX = goal.target.x;
    nextZ = goal.target.z;
    isMoving = false;

    const desiredFace = goal.faceAngle;
    const angleDiff = normalizeAngleDelta(desiredFace - state.rotationY);
    nextRotY = state.rotationY + angleDiff * Math.min(1, safeDt * 6.5);

    const sitTarget = goal.shouldSit ? 1 : 0;
    nextSitBlend =
      state.sitBlend + (sitTarget - state.sitBlend) * Math.min(1, safeDt * 5.0);
  }

  return {
    ...state,
    x: nextX,
    z: nextZ,
    rotationY: nextRotY,
    targetX: goal.target.x,
    targetZ: goal.target.z,
    isMoving,
    sitBlend: nextSitBlend,
    walkPhase: nextWalkPhase,
  };
}
