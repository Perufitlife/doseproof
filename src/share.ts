// Caregiver-first differentiator: a free, shareable "daily proof report".
// A remote caregiver gets a clean digest (who · date · X/Y taken · per-dose time + ✓ + photo flag)
// straight to WhatsApp / Messages / email via the native share sheet. No backend, no account.
// Each share also markets the app (growth loop) — sharing is intentionally FREE.
import { Share } from 'react-native';
import { DoseView } from './types';
import { formatHHMM } from './notifications';
import { Adherence } from './db';

function dateLabel(dateKey: string): string {
  // dateKey = YYYY-MM-DD (today). Render as e.g. "Sat, Jun 28".
  const d = new Date(dateKey + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/** Build the human-readable digest a caregiver receives. */
export function buildDailyProofText(
  doses: DoseView[],
  who: string,
  dateKey: string,
  adh: Adherence | null
): string {
  const subject = who && who !== 'You' ? `${who}'s` : 'My';
  const taken = doses.filter((d) => d.status === 'taken').length;
  const total = doses.length;
  const head = `💊 ${subject} medication — ${dateLabel(dateKey)}`;
  const summary =
    total === 0
      ? 'No doses scheduled today.'
      : `✅ ${taken} of ${total} doses taken today`;

  const lines = doses.map((d) => {
    const t = formatHHMM(d.time);
    if (d.status === 'taken') return `• ${d.med_name} — ${t} ✓${d.proof_uri ? ' 📷' : ''}`;
    if (d.status === 'missed') return `• ${d.med_name} — ${t} ⚠️ missed`;
    if (d.status === 'skipped') return `• ${d.med_name} — ${t} ⏭️ skipped`;
    return `• ${d.med_name} — ${t} ⏰ due`;
  });

  const adhLine = adh && adh.total > 0 ? `\n30-day adherence: ${Math.round(adh.rate * 100)}%` : '';

  return (
    `${head}\n\n${summary}\n${lines.join('\n')}${adhLine}\n\n` +
    `Sent from DoseProof — proof, not just a checkmark.`
  );
}

/** Open the native share sheet with today's proof digest. Returns false if nothing to share. */
export async function shareDailyProof(
  doses: DoseView[],
  who: string,
  dateKey: string,
  adh: Adherence | null
): Promise<boolean> {
  if (doses.length === 0) return false;
  const message = buildDailyProofText(doses, who, dateKey, adh);
  try {
    await Share.share({ message }, { subject: 'Medication update' });
    return true;
  } catch {
    return false;
  }
}
