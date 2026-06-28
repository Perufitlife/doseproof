import React, { useCallback, useState } from 'react';
import { Text, View, StyleSheet, Switch, TextInput, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius, spacing } from '../theme';
import { ScreenScroll, Card, Btn, H1, Muted } from '../ui';
import { getMeds, adherence, seedSampleData, clearAll } from '../db';
import { getRecipientName, setRecipientName } from '../care';
import { isRemindersEnabled, setRemindersEnabled, sendTestNotification } from '../notifications';
import { isLockEnabled, setLockEnabled, lockAvailable } from '../lock';
import { exportMedicationPdf } from '../pdf';
import { usePremium } from '../premium';
import { Analytics } from '../analytics';

const DEV = process.env.EXPO_PUBLIC_DEVTOOLS === '1' || __DEV__;

export default function SettingsScreen() {
  const { premium, showPaywall, setPremium, restore } = usePremium();
  const [name, setName] = useState('');
  const [reminders, setReminders] = useState(false);
  const [lock, setLock] = useState(false);
  const [canLock, setCanLock] = useState(false);

  const load = useCallback(async () => {
    setName(await getRecipientName());
    setReminders(await isRemindersEnabled());
    setLock(await isLockEnabled());
    setCanLock(await lockAvailable());
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleReminders = async (on: boolean) => {
    const ok = await setRemindersEnabled(on, await getMeds());
    if (on && !ok) {
      Alert.alert('Notifications off', 'Enable notifications for DoseProof in iOS Settings to get reminders.');
      setReminders(false);
      return;
    }
    setReminders(on);
    if (on) Analytics.reminderEnabled();
  };

  const toggleLock = async (on: boolean) => {
    await setLockEnabled(on);
    setLock(on);
  };

  const exportPdf = async () => {
    if (!premium) {
      showPaywall('pdf');
      return;
    }
    const meds = await getMeds();
    if (meds.length === 0) {
      Alert.alert('Nothing to export', 'Add medications first.');
      return;
    }
    const ok = await exportMedicationPdf(meds, name, await adherence(30));
    if (ok) Analytics.pdfExported();
  };

  return (
    <ScreenScroll>
      <H1>Settings</H1>

      <Card>
        <Label>Who you’re caring for</Label>
        <TextInput
          value={name}
          onChangeText={setName}
          onBlur={() => setRecipientName(name.trim())}
          placeholder="Name (optional)"
          placeholderTextColor={colors.textFaint}
          style={styles.input}
        />
      </Card>

      <Card>
        <Row label="💊 Dose reminders" value={reminders} onChange={toggleReminders} />
        {canLock && <Divider />}
        {canLock && <Row label="🔒 Face ID lock" value={lock} onChange={toggleLock} />}
      </Card>

      <Card>
        <Btn title={premium ? '📄 Export medication list (PDF)' : '📄 Export medication PDF — Pro'} kind="secondary" onPress={exportPdf} />
      </Card>

      <Card>
        {premium ? (
          <Text style={{ color: colors.good, fontWeight: '800', textAlign: 'center', fontSize: 16 }}>
            ✓ DoseProof Pro active
          </Text>
        ) : (
          <>
            <Text style={styles.proTitle}>Unlock DoseProof Pro</Text>
            <Muted style={{ marginBottom: 12 }}>
              Proof photos, multiple people, smart reminders and PDF export.
            </Muted>
            <Btn title="See Pro" onPress={() => showPaywall('settings')} />
            <Btn
              title="Restore purchases"
              kind="ghost"
              onPress={async () => {
                const ok = await restore();
                Alert.alert(ok ? 'Restored' : 'Nothing to restore', '');
              }}
            />
          </>
        )}
      </Card>

      <Muted style={{ textAlign: 'center', fontSize: 12, marginVertical: spacing.md }}>
        Your data stays on this device. DoseProof is for personal organization only and is not
        medical advice. Always follow your doctor and pharmacist.
      </Muted>

      {DEV && (
        <Card style={{ borderColor: colors.warn }}>
          <Label>Dev tools</Label>
          <Btn title="Seed sample data" kind="secondary" onPress={async () => { await seedSampleData(); Alert.alert('Seeded'); }} />
          <View style={{ height: 8 }} />
          <Btn title="Send test notification" kind="secondary" onPress={() => sendTestNotification()} />
          <View style={{ height: 8 }} />
          <Btn title={premium ? 'Premium OFF' : 'Premium ON'} kind="secondary" onPress={() => setPremium(!premium)} />
          <View style={{ height: 8 }} />
          <Btn title="Clear all data" kind="danger" onPress={() => Alert.alert('Clear all?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: () => clearAll() }])} />
        </Card>
      )}
    </ScreenScroll>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}
function Row({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.accentDim, false: colors.surfaceAlt }}
        thumbColor={value ? colors.accent : '#888'}
      />
    </View>
  );
}
function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 6 }} />;
}

const styles = StyleSheet.create({
  label: { color: colors.textDim, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: { color: colors.text, fontSize: 16 },
  proTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 4 },
});
