import React, { useCallback, useState } from 'react';
import { Text, View, StyleSheet, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius, spacing, STATUS_META } from '../theme';
import { ScreenScroll, Card, H1, Muted } from '../ui';
import { DoseView } from '../types';
import { adherence, getProofDoses, getRecentDoses, Adherence } from '../db';
import { formatHHMM } from '../notifications';

export default function HistoryScreen() {
  const [adh, setAdh] = useState<Adherence | null>(null);
  const [proofs, setProofs] = useState<DoseView[]>([]);
  const [recent, setRecent] = useState<DoseView[]>([]);

  const load = useCallback(async () => {
    setAdh(await adherence(30));
    setProofs(await getProofDoses(50));
    setRecent(await getRecentDoses(120));
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pct = adh ? Math.round(adh.rate * 100) : 100;

  return (
    <ScreenScroll>
      <H1>Proof & history</H1>
      <Muted style={{ marginBottom: spacing.md }}>What actually happened — not just checkmarks.</Muted>

      <Card>
        <Text style={styles.bigPct}>{pct}%</Text>
        <Text style={styles.pctLabel}>30-day adherence</Text>
        {adh && (
          <View style={styles.barRow}>
            <View style={[styles.bar, { flex: Math.max(adh.taken, 0.001), backgroundColor: colors.good }]} />
            <View style={[styles.bar, { flex: Math.max(adh.missed, 0.001), backgroundColor: colors.bad }]} />
          </View>
        )}
        {adh && (
          <Text style={styles.legend}>
            ✅ {adh.taken} taken   ⚠️ {adh.missed} missed
          </Text>
        )}
      </Card>

      <Text style={styles.section}>📷 Proof gallery</Text>
      {proofs.length === 0 ? (
        <Muted style={{ marginBottom: spacing.md }}>
          No proof photos yet. When a dose is marked taken with a photo, it shows here.
        </Muted>
      ) : (
        <View style={styles.grid}>
          {proofs.map((p) => (
            <View key={p.id} style={styles.proofCell}>
              <Image source={{ uri: p.proof_uri! }} style={styles.proofImg} />
              <Text style={styles.proofName} numberOfLines={1}>{p.med_name}</Text>
              <Text style={styles.proofDate}>
                {p.date.slice(5)} · {formatHHMM(p.time)}
              </Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.section}>Recent</Text>
      {recent.length === 0 ? (
        <Muted>Nothing logged yet.</Muted>
      ) : (
        recent.map((r) => {
          const meta = STATUS_META[r.status];
          return (
            <View key={r.id} style={styles.logRow}>
              <View style={[styles.logDot, { backgroundColor: r.color }]} />
              <Text style={styles.logName} numberOfLines={1}>{r.med_name}</Text>
              <Text style={styles.logDate}>{r.date.slice(5)} {formatHHMM(r.time)}</Text>
              <Text style={{ color: meta.color, fontSize: 12, fontWeight: '700', width: 64, textAlign: 'right' }}>
                {meta.emoji} {meta.label}
              </Text>
            </View>
          );
        })
      )}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  bigPct: { color: colors.accent, fontSize: 44, fontWeight: '900', textAlign: 'center' },
  pctLabel: { color: colors.textDim, fontSize: 13, textAlign: 'center', marginBottom: 12 },
  barRow: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 },
  bar: { height: 10, borderRadius: 5 },
  legend: { color: colors.textDim, fontSize: 13, textAlign: 'center', marginTop: 10 },
  section: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: spacing.sm, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: spacing.md },
  proofCell: { width: 96 },
  proofImg: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  proofName: { color: colors.text, fontSize: 12, fontWeight: '700', marginTop: 4 },
  proofDate: { color: colors.textFaint, fontSize: 11 },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  logName: { color: colors.text, fontSize: 14, fontWeight: '600', flex: 1 },
  logDate: { color: colors.textDim, fontSize: 12, width: 96 },
});
