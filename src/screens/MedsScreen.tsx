import React, { useCallback, useState } from 'react';
import { Text, View, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius, spacing } from '../theme';
import { ScreenScroll, Card, Btn, H1, Muted } from '../ui';
import { Med } from '../types';
import { getMeds } from '../db';
import { formatHHMM } from '../notifications';
import MedForm from './MedForm';

export default function MedsScreen() {
  const [meds, setMeds] = useState<Med[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Med | null>(null);

  const load = useCallback(() => {
    getMeds().then(setMeds);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (m: Med) => {
    setEditing(m);
    setFormOpen(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenScroll>
        <H1>Medications</H1>
        <Muted style={{ marginBottom: spacing.md }}>
          {meds.length ? `${meds.length} active` : 'Add the medications you’re tracking.'}
        </Muted>

        {meds.map((m) => (
          <Pressable key={m.id} onPress={() => openEdit(m)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={[styles.dot, { backgroundColor: m.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{m.name}</Text>
                <Text style={styles.meta}>
                  {(m.dosage ? m.dosage + ' · ' : '') + m.times.map(formatHHMM).join(', ')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  {!!m.require_proof && <Tag text="📷 Proof" />}
                  {!!m.with_food && <Tag text="🍽️ Food" />}
                  {m.count_remaining != null && m.count_remaining <= 7 && (
                    <Tag text={`⚠️ ${m.count_remaining} left`} warn />
                  )}
                </View>
              </View>
              <Text style={{ color: colors.textFaint, fontSize: 20 }}>›</Text>
            </Card>
          </Pressable>
        ))}

        {meds.length === 0 && (
          <Card>
            <Text style={{ fontSize: 34, textAlign: 'center', marginBottom: 8 }}>💊</Text>
            <Muted style={{ textAlign: 'center' }}>No medications yet. Add the first one to start.</Muted>
          </Card>
        )}

        <Btn title="＋ Add medication" onPress={openAdd} style={{ marginTop: spacing.sm }} />
      </ScreenScroll>

      <MedForm
        visible={formOpen}
        med={editing}
        isFirst={meds.length === 0}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          load();
        }}
      />
    </View>
  );
}

function Tag({ text, warn }: { text: string; warn?: boolean }) {
  return (
    <View style={[styles.tag, warn && { backgroundColor: 'rgba(240,138,138,0.15)' }]}>
      <Text style={{ color: warn ? colors.bad : colors.textDim, fontSize: 11, fontWeight: '700' }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 14, height: 14, borderRadius: 7 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  tag: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
