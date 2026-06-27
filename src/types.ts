import { DoseStatus } from './theme';

// A medication the care-recipient takes. Schedule = list of "HH:MM" times, on the given weekdays.
export interface Med {
  id: string;
  name: string;
  dosage: string; // e.g. "10 mg, 1 tablet"
  times: string[]; // ["08:00", "20:00"]
  days: number[]; // weekday numbers 0..6 (Sun..Sat); empty/length-7 = every day
  with_food: number; // 0/1
  notes: string;
  color: string;
  require_proof: number; // 0/1 — ask for a proof photo when marking taken
  count_remaining: number | null; // pills left, for refill reminders; null = not tracked
  active: number; // 0/1
  created_at: number;
}

// A single scheduled dose occurrence (one per med-time per day), logged as it's handled.
export interface Dose {
  id: string;
  med_id: string;
  date: string; // YYYY-MM-DD
  time: string; // scheduled "HH:MM"
  status: DoseStatus;
  taken_at: number | null;
  proof_uri: string | null; // local file path to the proof photo
  created_at: number;
}

// A dose joined with its med, for rendering Today / History.
export interface DoseView extends Dose {
  med_name: string;
  dosage: string;
  color: string;
  with_food: number;
  require_proof: number;
}
