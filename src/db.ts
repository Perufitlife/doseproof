// Local-only data layer. Everything lives ONLY on this device's SQLite file (v0).
// Nothing is sent to a server. iOS encrypts app data at rest (Data Protection).
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { Med, DoseView } from './types';
import { DoseStatus } from './theme';

let _db: SQLite.SQLiteDatabase | null = null;

async function db(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('doseproof.db');
  await _db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meds (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      dosage TEXT NOT NULL DEFAULT '',
      times TEXT NOT NULL DEFAULT '[]',
      days TEXT NOT NULL DEFAULT '[]',
      with_food INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT '#3ecf9a',
      require_proof INTEGER NOT NULL DEFAULT 1,
      count_remaining INTEGER,
      active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS doses (
      id TEXT PRIMARY KEY NOT NULL,
      med_id TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      taken_at INTEGER,
      proof_uri TEXT,
      created_at INTEGER NOT NULL,
      UNIQUE(med_id, date, time)
    );
    CREATE INDEX IF NOT EXISTS idx_doses_date ON doses(date);
  `);
  return _db;
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function nowHHMM(d = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ---------- Meds ----------

export interface MedInput {
  name: string;
  dosage: string;
  times: string[];
  days: number[];
  with_food: boolean;
  notes: string;
  color: string;
  require_proof: boolean;
  count_remaining: number | null;
}

function rowToMed(r: any): Med {
  return {
    id: r.id,
    name: r.name,
    dosage: r.dosage,
    times: safeParse(r.times, []),
    days: safeParse(r.days, []),
    with_food: r.with_food,
    notes: r.notes,
    color: r.color,
    require_proof: r.require_proof,
    count_remaining: r.count_remaining ?? null,
    active: r.active,
    created_at: r.created_at,
  };
}

function safeParse<T>(s: string, fallback: T): T {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

export async function addMed(input: MedInput): Promise<string> {
  const d = await db();
  const id = Crypto.randomUUID();
  await d.runAsync(
    `INSERT INTO meds (id, name, dosage, times, days, with_food, notes, color, require_proof, count_remaining, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      input.name.trim(),
      input.dosage.trim(),
      JSON.stringify(input.times),
      JSON.stringify(input.days),
      input.with_food ? 1 : 0,
      input.notes.trim(),
      input.color,
      input.require_proof ? 1 : 0,
      input.count_remaining,
      Date.now(),
    ]
  );
  return id;
}

export async function updateMed(id: string, input: MedInput): Promise<void> {
  const d = await db();
  await d.runAsync(
    `UPDATE meds SET name=?, dosage=?, times=?, days=?, with_food=?, notes=?, color=?, require_proof=?, count_remaining=? WHERE id=?`,
    [
      input.name.trim(),
      input.dosage.trim(),
      JSON.stringify(input.times),
      JSON.stringify(input.days),
      input.with_food ? 1 : 0,
      input.notes.trim(),
      input.color,
      input.require_proof ? 1 : 0,
      input.count_remaining,
      id,
    ]
  );
}

export async function getMeds(includeInactive = false): Promise<Med[]> {
  const d = await db();
  const rows = await d.getAllAsync<any>(
    `SELECT * FROM meds ${includeInactive ? '' : 'WHERE active = 1'} ORDER BY name COLLATE NOCASE`
  );
  return rows.map(rowToMed);
}

export async function getMed(id: string): Promise<Med | null> {
  const d = await db();
  const r = await d.getFirstAsync<any>('SELECT * FROM meds WHERE id = ?', [id]);
  return r ? rowToMed(r) : null;
}

export async function archiveMed(id: string): Promise<void> {
  const d = await db();
  await d.runAsync('UPDATE meds SET active = 0 WHERE id = ?', [id]);
  // Remove still-pending future/today doses for this med so they stop showing/reminding.
  await d.runAsync("DELETE FROM doses WHERE med_id = ? AND status = 'pending' AND date >= ?", [
    id,
    todayKey(),
  ]);
}

// ---------- Doses ----------

function medAppliesOn(med: Med, dow: number): boolean {
  if (!med.days || med.days.length === 0 || med.days.length === 7) return true;
  return med.days.includes(dow);
}

/**
 * Materialize the pending dose rows for a given date from the active meds' schedules,
 * and sweep any past-due pending doses to 'missed'. Idempotent (UNIQUE guards dedupe).
 */
export async function ensureDosesForDate(date: string): Promise<void> {
  const d = await db();
  const meds = await getMeds();
  const dow = new Date(date + 'T00:00:00').getDay();
  for (const med of meds) {
    if (!medAppliesOn(med, dow)) continue;
    for (const t of med.times) {
      await d.runAsync(
        `INSERT OR IGNORE INTO doses (id, med_id, date, time, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)`,
        [Crypto.randomUUID(), med.id, date, t, Date.now()]
      );
    }
  }
  // Sweep: any pending dose on a past day -> missed. (Today's stay actionable.)
  await d.runAsync("UPDATE doses SET status = 'missed' WHERE status = 'pending' AND date < ?", [
    todayKey(),
  ]);
}

function rowToDoseView(r: any): DoseView {
  return {
    id: r.id,
    med_id: r.med_id,
    date: r.date,
    time: r.time,
    status: r.status as DoseStatus,
    taken_at: r.taken_at ?? null,
    proof_uri: r.proof_uri ?? null,
    created_at: r.created_at,
    med_name: r.med_name,
    dosage: r.dosage,
    color: r.color,
    with_food: r.with_food,
    require_proof: r.require_proof,
  };
}

export async function getDosesForDate(date: string): Promise<DoseView[]> {
  const d = await db();
  const rows = await d.getAllAsync<any>(
    `SELECT ds.*, m.name AS med_name, m.dosage, m.color, m.with_food, m.require_proof
     FROM doses ds JOIN meds m ON m.id = ds.med_id
     WHERE ds.date = ? ORDER BY ds.time, m.name COLLATE NOCASE`,
    [date]
  );
  return rows.map(rowToDoseView);
}

export async function markDose(
  doseId: string,
  status: DoseStatus,
  proofUri: string | null = null
): Promise<void> {
  const d = await db();
  const dose = await d.getFirstAsync<any>('SELECT * FROM doses WHERE id = ?', [doseId]);
  if (!dose) return;
  await d.runAsync('UPDATE doses SET status = ?, taken_at = ?, proof_uri = ? WHERE id = ?', [
    status,
    status === 'taken' ? Date.now() : null,
    proofUri,
    doseId,
  ]);
  // Decrement remaining pill count on "taken" (for refill reminders).
  if (status === 'taken') {
    await d.runAsync(
      'UPDATE meds SET count_remaining = MAX(0, count_remaining - 1) WHERE id = ? AND count_remaining IS NOT NULL',
      [dose.med_id]
    );
  }
}

export async function getRecentDoses(limit = 200): Promise<DoseView[]> {
  const d = await db();
  const rows = await d.getAllAsync<any>(
    `SELECT ds.*, m.name AS med_name, m.dosage, m.color, m.with_food, m.require_proof
     FROM doses ds JOIN meds m ON m.id = ds.med_id
     WHERE ds.status != 'pending'
     ORDER BY ds.date DESC, ds.time DESC LIMIT ?`,
    [limit]
  );
  return rows.map(rowToDoseView);
}

/** Doses that carry a proof photo — the caregiver "proof gallery". */
export async function getProofDoses(limit = 100): Promise<DoseView[]> {
  const d = await db();
  const rows = await d.getAllAsync<any>(
    `SELECT ds.*, m.name AS med_name, m.dosage, m.color, m.with_food, m.require_proof
     FROM doses ds JOIN meds m ON m.id = ds.med_id
     WHERE ds.proof_uri IS NOT NULL
     ORDER BY ds.taken_at DESC LIMIT ?`,
    [limit]
  );
  return rows.map(rowToDoseView);
}

export interface Adherence {
  taken: number;
  missed: number;
  total: number;
  rate: number; // 0..1
}

export async function adherence(days = 30): Promise<Adherence> {
  const d = await db();
  const since = todayKey(new Date(Date.now() - days * 86400000));
  const r = await d.getFirstAsync<{ taken: number; missed: number; total: number }>(
    `SELECT
       SUM(CASE WHEN status='taken' THEN 1 ELSE 0 END) AS taken,
       SUM(CASE WHEN status='missed' THEN 1 ELSE 0 END) AS missed,
       SUM(CASE WHEN status IN ('taken','missed') THEN 1 ELSE 0 END) AS total
     FROM doses WHERE date >= ?`,
    [since]
  );
  const taken = r?.taken ?? 0;
  const missed = r?.missed ?? 0;
  const total = r?.total ?? 0;
  return { taken, missed, total, rate: total ? taken / total : 1 };
}

export async function countMeds(): Promise<number> {
  const d = await db();
  const r = await d.getFirstAsync<{ n: number }>('SELECT COUNT(*) as n FROM meds WHERE active = 1');
  return r?.n ?? 0;
}

// Meds running low (for refill nudges).
export async function lowMeds(threshold = 7): Promise<Med[]> {
  const d = await db();
  const rows = await d.getAllAsync<any>(
    'SELECT * FROM meds WHERE active = 1 AND count_remaining IS NOT NULL AND count_remaining <= ? ORDER BY count_remaining',
    [threshold]
  );
  return rows.map(rowToMed);
}

// ---------- Dev / sample data (gated behind a build flag, hidden in App Store build) ----------
export async function seedSampleData(): Promise<void> {
  const m1 = await addMed({
    name: 'Lisinopril',
    dosage: '10 mg · 1 tablet',
    times: ['08:00'],
    days: [],
    with_food: false,
    notes: 'Blood pressure',
    color: '#3ecf9a',
    require_proof: true,
    count_remaining: 12,
  });
  const m2 = await addMed({
    name: 'Metformin',
    dosage: '500 mg · 1 tablet',
    times: ['08:00', '20:00'],
    days: [],
    with_food: true,
    notes: 'With breakfast and dinner',
    color: '#8b93ff',
    require_proof: true,
    count_remaining: 30,
  });
  const m3 = await addMed({
    name: 'Vitamin D',
    dosage: '1000 IU',
    times: ['08:00'],
    days: [],
    with_food: false,
    notes: '',
    color: '#f0b75e',
    require_proof: false,
    count_remaining: null,
  });
  const d = await db();
  // Backfill a week of doses with realistic taken/missed so History + adherence look lived-in.
  for (let i = 1; i <= 7; i++) {
    const date = todayKey(new Date(Date.now() - i * 86400000));
    await ensureDosesForDate(date);
    const rows = await d.getAllAsync<any>('SELECT id FROM doses WHERE date = ?', [date]);
    rows.forEach((row, idx) => {
      const missed = (i + idx) % 6 === 0; // ~1 in 6 missed
      d.runAsync('UPDATE doses SET status = ?, taken_at = ? WHERE id = ?', [
        missed ? 'missed' : 'taken',
        missed ? null : Date.now() - i * 86400000,
        row.id,
      ]);
    });
  }
  await ensureDosesForDate(todayKey());
  void m1;
  void m2;
  void m3;
}

export async function clearAll(): Promise<void> {
  const d = await db();
  await d.runAsync('DELETE FROM doses');
  await d.runAsync('DELETE FROM meds');
}

export { nowHHMM };
