import { generateUUID } from './generateUUID';

export type DowntimeReason = 'Ambiente' | 'Acesso' | 'Infra' | 'Dados' | 'Outro';

export interface DowntimeEntry {
  id: string;
  projectId: string;
  date: string; // yyyy-MM-dd
  hours: number;
  reason: DowntimeReason;
  note?: string;
  createdAt: string;
}

export interface BugFlowMeta {
  bugId: string;
  devFixAt?: string; // ISO datetime
  qaRetestAt?: string; // ISO datetime
}

export interface DataReadinessMeta {
  projectId: string;
  percentage: number;
  note?: string;
  updatedAt: string;
}

export interface SuiteOwnershipMeta {
  suiteId: string;
  creatorEmail: string;
  editorEmail: string;
  updatedAt: string;
}

const DOWNTIME_KEY = 'qa_downtime_entries_v1';
const BUG_FLOW_KEY = 'qa_bug_flow_meta_v1';
const DATA_READINESS_KEY = 'qa_data_readiness_v1';
const SUITE_OWNERSHIP_KEY = 'qa_suite_ownership_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getDowntimeEntries(): DowntimeEntry[] {
  return readJson<DowntimeEntry[]>(DOWNTIME_KEY, []);
}

export function addDowntimeEntry(
  payload: Omit<DowntimeEntry, 'id' | 'createdAt'>
): DowntimeEntry {
  const entries = getDowntimeEntries();
  const entry: DowntimeEntry = {
    ...payload,
    id: generateUUID(),
    createdAt: new Date().toISOString(),
  };
  writeJson(DOWNTIME_KEY, [entry, ...entries]);
  return entry;
}

export function removeDowntimeEntry(id: string) {
  const entries = getDowntimeEntries().filter((e) => e.id !== id);
  writeJson(DOWNTIME_KEY, entries);
}

export function getBugFlowMetaMap(): Record<string, BugFlowMeta> {
  return readJson<Record<string, BugFlowMeta>>(BUG_FLOW_KEY, {});
}

export function getBugFlowMeta(bugId: string): BugFlowMeta | undefined {
  return getBugFlowMetaMap()[bugId];
}

export function upsertBugFlowMeta(payload: BugFlowMeta) {
  const map = getBugFlowMetaMap();
  map[payload.bugId] = payload;
  writeJson(BUG_FLOW_KEY, map);
}

export function getDataReadinessMap(): Record<string, DataReadinessMeta> {
  return readJson<Record<string, DataReadinessMeta>>(DATA_READINESS_KEY, {});
}

export function getDataReadiness(projectId: string): DataReadinessMeta | undefined {
  return getDataReadinessMap()[projectId];
}

export function upsertDataReadiness(
  payload: Omit<DataReadinessMeta, 'updatedAt'>
) {
  const map = getDataReadinessMap();
  map[payload.projectId] = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  writeJson(DATA_READINESS_KEY, map);
}

export function getSuiteOwnershipMap(): Record<string, SuiteOwnershipMeta> {
  return readJson<Record<string, SuiteOwnershipMeta>>(SUITE_OWNERSHIP_KEY, {});
}

export function getSuiteOwnership(suiteId: string): SuiteOwnershipMeta | undefined {
  return getSuiteOwnershipMap()[suiteId];
}

export function upsertSuiteOwnership(payload: {
  suiteId: string;
  creatorEmail?: string;
  editorEmail: string;
}) {
  const map = getSuiteOwnershipMap();
  const existing = map[payload.suiteId];
  map[payload.suiteId] = {
    suiteId: payload.suiteId,
    creatorEmail: payload.creatorEmail || existing?.creatorEmail || payload.editorEmail,
    editorEmail: payload.editorEmail,
    updatedAt: new Date().toISOString(),
  };
  writeJson(SUITE_OWNERSHIP_KEY, map);
}
