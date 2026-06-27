import React, { useEffect, useState } from 'react';
import { Text, View, TextInput, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { Btn, H1, Muted } from '../ui';
import { Angle, setAngle, setRecipientName } from '../care';
import { Analytics } from '../analytics';

const ANGLES: { key: Angle; emoji: string; label: string; sub: string }[] = [
  { key: 'loved_one', emoji: '👵', label: 'My parent or loved one', sub: 'Keep track of their meds, even from afar' },
  { key: 'self', emoji: '🙋', label: 'Myself', sub: 'Simple reminders, never miss a dose' },
  { key: 'family', emoji: '👨‍👩‍👧', label: 'My whole family', sub: 'One place for everyone’s medications' },
];

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [angle, setAngleState] = useState<Angle>('loved_one');
  const [name, setName] = useState('');

  useEffect(() => {
    Analytics.onboardingStarted();
  }, []);

  const finish = async () => {
    await setAngle(angle);
    await setRecipientName(name.trim());
    Analytics.onboardingCompleted(angle);
    onDone();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        {step === 0 && (
          <View style={styles.center}>
            <Text style={styles.bigEmoji}>💊✅</Text>
            <H1 style={{ textAlign: 'center', fontSize: 30 }}>DoseProof</H1>
            <Text style={styles.tagline}>See proof, not just a checkmark.</Text>
            <Muted style={{ textAlign: 'center', marginTop: 12 }}>
              Know your loved one actually took their medication — with a quick photo, not a guess.
            </Muted>
          </View>
        )}

        {step === 1 && (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <H1>Who are you keeping on track?</H1>
            <Muted style={{ marginBottom: spacing.lg }}>This tailors the app for you.</Muted>
            {ANGLES.map((a) => (
              <Pressable
                key={a.key}
                onPress={() => {
                  setAngleState(a.key);
                  Analytics.angleChosen(a.key);
                }}
                style={[
                  styles.angle,
                  { borderColor: angle === a.key ? colors.accent : colors.border },
                ]}
              >
                <Text style={{ fontSize: 28 }}>{a.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.angleLabel}>{a.label}</Text>
                  <Text style={styles.angleSub}>{a.sub}</Text>
                </View>
                {angle === a.key && <Text style={{ color: colors.accent, fontSize: 18 }}>✓</Text>}
              </Pressable>
            ))}
            {angle !== 'self' && (
              <View style={{ marginTop: spacing.md }}>
                <Muted style={{ marginBottom: 6 }}>Their first name (optional)</Muted>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Mom, Dad, Rosa"
                  placeholderTextColor={colors.textFaint}
                  style={styles.input}
                  returnKeyType="done"
                />
              </View>
            )}
          </View>
        )}

        {step === 2 && (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={styles.bigEmoji}>📷</Text>
            <H1>Proof, not a guess.</H1>
            <Muted style={{ marginTop: 8 }}>
              Every other app shows a green checkmark when someone taps “taken.” But a tap doesn’t
              mean the pill was swallowed.
            </Muted>
            <Muted style={{ marginTop: 12 }}>
              DoseProof asks for a quick photo of the empty pill compartment when a dose is marked
              taken — so you see <Text style={{ color: colors.accent, fontWeight: '700' }}>real proof</Text>,
              with the time it happened.
            </Muted>
            <Muted style={{ marginTop: 12 }}>
              Caring from afar? Send a clean{' '}
              <Text style={{ color: colors.accent, fontWeight: '700' }}>daily proof report</Text> to family
              in one tap — who took what, when, with photos.
            </Muted>
            <Muted style={{ marginTop: 12, color: colors.textFaint, fontSize: 12 }}>
              For personal organization only — not medical advice. Your data stays on this device.
            </Muted>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Btn
          title={step < 2 ? 'Continue' : 'Get started'}
          onPress={() => (step < 2 ? setStep(step + 1) : finish())}
        />
        {step > 0 && <Btn title="Back" kind="ghost" onPress={() => setStep(step - 1)} />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: spacing.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bigEmoji: { fontSize: 52, marginBottom: 12 },
  tagline: { color: colors.accent, fontSize: 17, fontWeight: '700', marginTop: 6 },
  angle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  angleLabel: { color: colors.text, fontSize: 16, fontWeight: '700' },
  angleSub: { color: colors.textDim, fontSize: 13, marginTop: 2 },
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
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: 8 },
});
