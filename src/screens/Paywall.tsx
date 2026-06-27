import React, { useEffect, useState } from 'react';
import { Modal, Text, View, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { Btn, Muted } from '../ui';
import { usePremium } from '../premium';
import { purchasesAvailable, getPackages, purchasePackage } from '../purchases';
import { Analytics } from '../analytics';

const BULLETS = [
  { icon: '📷', title: 'Proof, not a checkmark', sub: 'See a photo + time for every dose taken' },
  { icon: '🔔', title: 'Smart reminders', sub: 'Gentle, non-spammy — they don’t pile up' },
  { icon: '👨‍👩‍👧', title: 'Multiple people', sub: 'Track meds for everyone you care for' },
  { icon: '📄', title: 'Doctor-ready PDF', sub: 'Export a clean medication list anytime' },
];

export default function Paywall() {
  const { paywallVisible, paywallSource, hidePaywall, setPremium } = usePremium();
  const [packages, setPackages] = useState<any[] | null>(null);
  const [selected, setSelected] = useState<'annual' | 'monthly'>('annual');
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (paywallVisible) {
      Analytics.paywallViewed(paywallSource || 'unknown');
      getPackages().then(setPackages);
    }
  }, [paywallVisible, paywallSource]);

  const findPkg = (plan: 'annual' | 'monthly') =>
    packages?.find((p) =>
      plan === 'annual'
        ? /annual|year/i.test(p?.identifier ?? '')
        : /month/i.test(p?.identifier ?? '')
    ) ?? null;

  const onContinue = async () => {
    Analytics.paywallPlanSelected(selected);
    if (working) return;
    setWorking(true);
    try {
      if (purchasesAvailable()) {
        const pkg = findPkg(selected) ?? packages?.[0];
        if (!pkg) {
          Alert.alert('Just a sec', 'Plans are still loading. Please try again.');
          return;
        }
        Analytics.purchaseStarted(selected);
        const ok = await purchasePackage(pkg);
        if (ok) {
          Analytics.purchaseCompleted(selected);
          hidePaywall();
        } else {
          Analytics.purchaseFailed(selected);
        }
      } else {
        // Dev / Expo Go only (no native billing): grant locally so the flow is testable.
        setPremium(true);
        hidePaywall();
      }
    } catch {
      Analytics.purchaseFailed(selected);
    } finally {
      setWorking(false);
    }
  };

  return (
    <Modal visible={paywallVisible} animationType="slide" transparent onRequestClose={hidePaywall}>
      <SafeAreaView style={styles.sheet}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
          <Pressable onPress={hidePaywall} hitSlop={12} style={{ alignSelf: 'flex-end' }}>
            <Text style={{ color: colors.textDim, fontSize: 22 }}>✕</Text>
          </Pressable>
          <Text style={styles.title}>DoseProof Pro</Text>
          <Text style={styles.tag}>Never wonder if a dose was really taken.</Text>

          <View style={{ marginVertical: spacing.lg, gap: 14 }}>
            {BULLETS.map((b) => (
              <View key={b.title} style={styles.bullet}>
                <Text style={{ fontSize: 22 }}>{b.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bTitle}>{b.title}</Text>
                  <Text style={styles.bSub}>{b.sub}</Text>
                </View>
              </View>
            ))}
          </View>

          <PlanCard
            label="Yearly"
            price={priceFor(findPkg('annual'), '$39.99 / year')}
            note="Best value"
            active={selected === 'annual'}
            onPress={() => setSelected('annual')}
          />
          <PlanCard
            label="Monthly"
            price={priceFor(findPkg('monthly'), '$4.99 / month')}
            active={selected === 'monthly'}
            onPress={() => setSelected('monthly')}
          />

          <Btn
            title={working ? 'Please wait…' : 'Continue'}
            onPress={onContinue}
            disabled={working}
            style={{ marginTop: spacing.lg }}
          />
          <Muted style={{ textAlign: 'center', marginTop: 12, fontSize: 11 }}>
            Cancel anytime. For personal organization — not medical advice.
          </Muted>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function priceFor(pkg: any, fallback: string): string {
  return pkg?.product?.priceString ?? fallback;
}

function PlanCard({
  label,
  price,
  note,
  active,
  onPress,
}: {
  label: string;
  price: string;
  note?: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.plan, { borderColor: active ? colors.accent : colors.border }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.planLabel}>{label}</Text>
        {note && <Text style={styles.planNote}>{note}</Text>}
      </View>
      <Text style={styles.planPrice}>{price}</Text>
      <View style={[styles.radio, { borderColor: active ? colors.accent : colors.textFaint }]}>
        {active && <View style={styles.radioDot} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 28, fontWeight: '900' },
  tag: { color: colors.accent, fontSize: 15, fontWeight: '700', marginTop: 4 },
  bullet: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  bTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  bSub: { color: colors.textDim, fontSize: 13, marginTop: 1 },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  planLabel: { color: colors.text, fontSize: 16, fontWeight: '800' },
  planNote: { color: colors.accent, fontSize: 12, fontWeight: '700', marginTop: 2 },
  planPrice: { color: colors.text, fontSize: 15, fontWeight: '700' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.accent },
});
