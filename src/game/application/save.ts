import { valid, type Progress } from '../domain/progress';
export interface SaveRepository {
  load(): Promise<Progress | undefined>;
  save(data: Progress): Promise<void>;
  delete(): Promise<void>;
}
export function envelope(data: Progress) {
  return {
    schemaVersion: 1,
    contentVersion: 'dew-1',
    slotId: 'main',
    savedAt: new Date().toISOString(),
    data
  };
}
export function restore(value: unknown) {
  if (value === undefined) return;
  const s = value as ReturnType<typeof envelope>;
  // Add explicit upgrades here before validation. Never overwrite unknown versions.
  if (s?.schemaVersion !== 1 || s.contentVersion !== 'dew-1' || s.slotId !== 'main' || !valid(s.data))
    throw Error('Save incompatível');
  return s.data;
}
