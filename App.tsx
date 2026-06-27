import React, { useEffect, useState, useRef } from 'react';
import { Text, View, Pressable, StyleSheet, AppState } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { colors } from './src/theme';
import { PremiumProvider } from './src/premium';
import { Analytics } from './src/analytics';
import { isLockEnabled, authenticate } from './src/lock';
import Onboarding from './src/screens/Onboarding';
import TodayScreen from './src/screens/TodayScreen';
import MedsScreen from './src/screens/MedsScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import Paywall from './src/screens/Paywall';

const Tab = createBottomTabNavigator();
const ONBOARDED_KEY = 'doseproof_onboarded';

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.surface,
    border: colors.border,
    text: colors.text,
    primary: colors.accent,
  },
};

const TAB_ICON: Record<string, string> = {
  Today: '💊',
  Meds: '📋',
  Proof: '📷',
  Settings: '⚙️',
};

function Tabs() {
  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.bg, shadowOpacity: 0, elevation: 0 },
          headerTitleStyle: { color: colors.text, fontWeight: '800' },
          headerTitle: 'DoseProof',
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 88,
            paddingTop: 8,
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textFaint,
          tabBarIcon: ({ focused }) => (
            <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{TAB_ICON[route.name]}</Text>
          ),
        })}
      >
        <Tab.Screen name="Today" component={TodayScreen} />
        <Tab.Screen name="Meds" component={MedsScreen} />
        <Tab.Screen name="Proof" component={HistoryScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function Root() {
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    Analytics.appOpened();
    SecureStore.getItemAsync(ONBOARDED_KEY).then((v) => setOnboarded(v === '1'));
  }, []);

  if (onboarded === null) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (!onboarded) {
    return (
      <Onboarding
        onDone={() => {
          setOnboarded(true);
          SecureStore.setItemAsync(ONBOARDED_KEY, '1').catch(() => {});
        }}
      />
    );
  }
  return <Tabs />;
}

// Optional Face ID / passcode gate. Re-locks only when returning from a real background.
function LockGate({ children }: { children: React.ReactNode }) {
  const [locked, setLocked] = useState(false);
  const appState = useRef(AppState.currentState);
  const authenticating = useRef(false);

  const tryUnlock = async () => {
    if (authenticating.current) return;
    authenticating.current = true;
    try {
      const ok = await authenticate();
      if (ok) setLocked(false);
    } finally {
      authenticating.current = false;
    }
  };

  useEffect(() => {
    let mounted = true;
    isLockEnabled().then((on) => {
      if (mounted && on) {
        setLocked(true);
        tryUnlock();
      }
    });
    const sub = AppState.addEventListener('change', (next) => {
      const prev = appState.current;
      appState.current = next;
      if (next === 'active' && prev === 'background' && !authenticating.current) {
        isLockEnabled().then((on) => {
          if (on) {
            setLocked(true);
            tryUnlock();
          }
        });
      }
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  if (!locked) return <>{children}</>;
  return (
    <View style={lockStyles.screen}>
      <Text style={lockStyles.emoji}>🔒</Text>
      <Text style={lockStyles.title}>DoseProof is locked</Text>
      <Pressable style={lockStyles.btn} onPress={tryUnlock}>
        <Text style={lockStyles.btnText}>Unlock</Text>
      </Pressable>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PremiumProvider>
        <StatusBar style="light" />
        <LockGate>
          <Root />
          <Paywall />
        </LockGate>
      </PremiumProvider>
    </SafeAreaProvider>
  );
}

const lockStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 16 },
  emoji: { fontSize: 56 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  btn: { backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 32, paddingVertical: 14, marginTop: 8 },
  btnText: { color: '#0a1410', fontSize: 16, fontWeight: '800' },
});
