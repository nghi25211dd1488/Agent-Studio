export type RoleKey =
  | 'bien-kich'
  | 'nghien-cuu'
  | 'san-xuat'
  | 'kiem-chung'
  | 'neon';

export type JobStatus = 'running' | 'waiting_user' | 'done';

export interface Job {
  id: string;
  slug: string;
  title: string;
  detail: string;
  roleKey: RoleKey;
  status: JobStatus;
  progressDone: number;
  progressTotal: number;
  progressLabel: string;
  updatedAt: string;
}

export interface Dispatch {
  id: string;
  brief: string;
  roleKey: RoleKey;
  createdAt: string;
}

export interface StudioData {
  jobs: Job[];
  dispatches: Dispatch[];
}

export interface SeatConfig {
  roleKey: RoleKey;
  name: string;
  shortTitle: string;
  agentName: string;
  model: string;
  portraitUrl: string;
  standby?: boolean;
  standbyReason?: string;
}

export type ResourceVerification = 'verified' | 'active' | 'expiring' | 'limited';

export interface ResourceItem {
  id: string;
  name: string;
  category: string;
  quotaStatus: string;
  verificationLabel: string;
  verificationState: ResourceVerification;
  expiryOrNote: string;
}

export type StudioActionName =
  | 'getStudio'
  | 'addDispatch'
  | 'deleteDispatch'
  | 'promoteDispatch'
  | 'updateJobStatus'
  | 'bumpJobProgress';

export interface ActionMapping {
  action: StudioActionName;
  area: string;
  trigger: string;
  params: string;
  purpose: string;
}
