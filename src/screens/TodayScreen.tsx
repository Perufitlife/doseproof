import React, { useCallback, useState } from 'react';
import { Text, View, StyleSheet, Image, Pressable, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius, spacing, STATUS_META } from '../theme';
import { ScreenScroll, Card, Btn, H1, Muted } from '../ui';
import { DoseView } from '../types';
import { ensureDosesForDate, getDosesForDate, markDose, todayKey, adherence, Adherence } from '../db';
import { getRecipientName, getAngle, Angle } from '../care';
import { captureProof } from '../proof';
import { shareDailyProof } from '../share';
import { formatHHMM } from '../notifications';
import { Analytics } from '../analytics';

export default function TodayScreen() {
  const [doses, setDoses] = useState<DoseView[]>([]);
  const [name, setName] = useState('');
  const [angle, setAngle] = useState<Angle>('loved_one');
  const [adh, setAdh] = useState<Adherence | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const t = todayKey();
    await ensureDosesForDate(t);
    setDoses(await getDosesForDate(t));
    setName(await getRecipientName());
    setAngle(await getAngle());
    setAdh(await adherence(30));
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const takenToday = doses.filter((d) => d.status === 'taken').length;
  const total = doses.length;
  const who = angle === 'self' ? 'You' : name || 'Your loved one';

  const handleTaken = async (dose: DoseView) => {
    if (busy) return;
    setBusy(true);
    try {
      let proofUri: string | null = null;
      if (dose.require_proof) {
        proofUri = await captureProof();
        if (!proofUri) {
          const goAhead = await confirmAsync(
            'No photo taken',
            'Mark as taken without a proof photo?'
          );
          if (!goAhead) return;
        } else {
          Analytics.proofCaptured();
        }
      }
      await markDose(dose.id, 'taken', proofUri);
      Analytics.doseTaken(!!proofUri);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleSkip = async (dose: DoseView) => {
    await markDose(dose.id, 'skipped');
    await load();
  };

  const handleShare = async () => {
    const ok = await shareDailyProof(doses, who, todayKey(), adh);
    if (ok) Analytics.proofShared(takenToday, total);
  };

  return (
    <ScreenScroll>
      <H1>Today</H1>
      <Muted style={{ marginBottom: spacing.md }}>
        {total === 0
          ? 'No doses scheduled today. Add medications to get started.'
          : `${who}: ${takenToday} of ${total} doses taken today.`}
      </Muted>

      {doses.map((d) => {
        const meta = STATUS_META[d.status];
        return (
          <Card key={d.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.dot, { backgroundColor: d.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{d.med_name}</Text>
                <Text style={styles.meta}>
                  {formatHHMM(d.time)}
                  {d.dosage ? ` · ${d.dosage}` : ''}
                  {d.with_food ? ' · 🍽️' : ''}
                </Text>
              </View>
              <View style={[styles.statusTag, { borderColor: meta.color }]}>
                <Text style={{ color: meta.color, fontSize: 12, fontWeight: '700' }}>
                  {meta.emoji} {meta.label}
                </Text>
              </View>
            </View>

            {d.status === 'taken' && d.proof_uri && (
              <View style={styles.proofRow}>
                <Image source={{ uri: d.proof_uri }} style={styles.proofImg} />
                <Text style={styles.proofText}>
                  ✅ Proof captured{d.taken_at ? ` · ${new Date(d.taken_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                </Text>
              </View>
            )}
            {d.status === 'taken' && !d.proof_uri && (
              <Text style={[styles.proofText, { marginTop: 8 }]}>Marked taken (no photo)</Text>
            )}

            {(d.status === 'pending' || d.status === 'missed') && (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: spacing.md }}>
                <Btn
                  title={d.require_proof ? '✓ Taken — snap proof' : '✓ Taken'}
                  onPress={() => handleTaken(d)}
                  disabled={busy}
                  style={{ flex: 1 }}
                />
                {d.status === 'pending' && (
                  <Pressable onPress={() => handleSkip(d)} style={styles.skipBtn}>
                    <Text style={{ color: colors.textDim, fontWeight: '700' }}>Skip</Text>
                  </Pressable>
                )}
              </View>
            )}
          </Card>
        );
      })}

      {total > 0 && (
        <Btn
          title="📤 Send proof to family"
          kind="secondary"
          onPress={handleShare}
          style={{ marginTop: spacing.sm }}
        />
      )}

      {adh && adh.total > 0 && (
        <Muted style={{ textAlign: 'center', marginTop: spacing.sm }}>
          30-day adherence: {Math.round(adh.rate * 100)}% · {adh.taken} taken, {adh.missed} missed
        </Muted>
      )}
    </ScreenScroll>
  );
}

// Promise-based confirm wrapper around Alert.
function confirmAsync(title: string, message: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Mark taken', onPress: () => resolve(true) },
    ]);
  });
}

const styles = StyleSheet.create({
  dot: { width: 14, height: 14, borderRadius: 7 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  statusTag: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  proofRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: spacing.md },
  proofImg: { width: 54, height: 54, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  proofText: { color: colors.textDim, fontSize: 13 },
  skipBtn: {
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
});
