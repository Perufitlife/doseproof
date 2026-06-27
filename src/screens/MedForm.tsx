import React, { useState } from 'react';
import {
  Modal,
  Text,
  View,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing, MED_COLORS } from '../theme';
import { Btn, Muted, Pill } from '../ui';
import { Med } from '../types';
import { addMed, updateMed, getMeds, archiveMed, MedInput } from '../db';
import { rescheduleReminders, formatHHMM } from '../notifications';
import { Analytics } from '../analytics';

const COMMON_TIMES = ['06:00', '08:00', '12:00', '14:00', '18:00', '20:00', '21:00', '22:00'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function MedForm({
  visible,
  med,
  isFirst,
  onClose,
  onSaved,
}: {
  visible: boolean;
  med: Med | null;
  isFirst: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(med?.name ?? '');
  const [dosage, setDosage] = useState(med?.dosage ?? '');
  const [times, setTimes] = useState<string[]>(med?.times ?? ['08:00']);
  const [days, setDays] = useState<number[]>(med?.days ?? []);
  const [withFood, setWithFood] = useState(!!med?.with_food);
  const [requireProof, setRequireProof] = useState(med ? !!med.require_proof : true);
  const [count, setCount] = useState(med?.count_remaining != null ? String(med.count_remaining) : '');
  const [color, setColor] = useState(med?.color ?? MED_COLORS[0]);

  const toggleTime = (t: string) =>
    setTimes((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t].sort()));
  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  const save = async () => {
    if (!name.trim()) {
      Alert.alert('Name needed', 'Please enter the medication name.');
      return;
    }
    if (times.length === 0) {
      Alert.alert('Add a time', 'Pick at least one time of day.');
      return;
    }
    const input: MedInput = {
      name,
      dosage,
      times,
      days,
      with_food: withFood,
      notes: med?.notes ?? '',
      color,
      require_proof: requireProof,
      count_remaining: count.trim() ? Math.max(0, parseInt(count, 10) || 0) : null,
    };
    if (med) await updateMed(med.id, input);
    else {
      await addMed(input);
      Analytics.medAdded(isFirst);
    }
    await rescheduleReminders(await getMeds());
    onSaved();
  };

  const remove = () => {
    if (!med) return;
    Alert.alert('Remove medication', `Stop tracking ${med.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await archiveMed(med.id);
          await rescheduleReminders(await getMeds());
          onSaved();
        },
      },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.headerBtn}>Cancel</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{med ? 'Edit' : 'Add medication'}</Text>
          <Pressable onPress={save} hitSlop={12}>
            <Text style={[styles.headerBtn, { color: colors.accent, fontWeight: '800' }]}>Save</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 60 }}>
          <Label>Name</Label>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Lisinopril"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
          />

          <Label>Dose</Label>
          <TextInput
            value={dosage}
            onChangeText={setDosage}
            placeholder="e.g. 10 mg · 1 tablet"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
          />

          <Label>Times of day</Label>
          <View style={styles.wrap}>
            {COMMON_TIMES.map((t) => (
              <Pill key={t} label={formatHHMM(t)} active={times.includes(t)} onPress={() => toggleTime(t)} />
            ))}
          </View>

          <Label>Days</Label>
          <Muted style={{ marginTop: -6, marginBottom: 8, fontSize: 12 }}>
            None selected = every day.
          </Muted>
          <View style={styles.wrap}>
            {DOW.map((d, i) => (
              <Pill key={i} label={d} active={days.includes(i)} onPress={() => toggleDay(i)} />
            ))}
          </View>

          <Label>Options</Label>
          <View style={styles.wrap}>
            <Pill label="📷 Ask for proof photo" active={requireProof} onPress={() => setRequireProof((v) => !v)} />
            <Pill label="🍽️ With food" active={withFood} onPress={() => setWithFood((v) => !v)} />
          </View>

          <Label>Pills remaining (optional, for refill alerts)</Label>
          <TextInput
            value={count}
            onChangeText={setCount}
            placeholder="e.g. 30"
            placeholderTextColor={colors.textFaint}
            keyboardType="number-pad"
            style={styles.input}
          />

          <Label>Color</Label>
          <View style={styles.wrap}>
            {MED_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[
                  styles.swatch,
                  { backgroundColor: c, borderColor: color === c ? colors.white : 'transparent' },
                ]}
              />
            ))}
          </View>

          {med && (
            <Btn title="Remove medication" kind="danger" onPress={remove} style={{ marginTop: spacing.lg }} />
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  headerBtn: { color: colors.textDim, fontSize: 16 },
  label: { color: colors.textDim, fontSize: 13, fontWeight: '700', marginTop: spacing.lg, marginBottom: 8 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2 },
});
