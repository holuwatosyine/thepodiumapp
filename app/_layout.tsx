import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useNewsStore } from '../store/newsStore';
import { notificationService } from '../services/notificationService';
import { offlineService } from '../services/offlineService';
import { ttsService } from '../services/ttsService';

export default function RootLayout() {
  const systemColorScheme = useColorScheme();
  const { darkMode, loadPersistedData, updateThemeFromSystem } = useNewsStore();

  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';

  const initializeApp = async () => {
    try {
      await Promise.all([
        loadPersistedData(),
        notificationService.initialize(),
        offlineService.initialize(),
      ]);
      console.log('App initialized successfully');
    } catch (error) {
      console.error('Error initializing app:', error);
    }
  };

  useEffect(() => {
    const init = async () => { await initializeApp(); };
    init();
  }, []);

  useEffect(() => {
    updateThemeFromSystem(systemColorScheme || 'light');
  }, [systemColorScheme]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: isDark ? '#111827' : '#F9FAFB' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="post/[id]" />
        <Stack.Screen name="category/[id]" />
      </Stack>
    </GestureHandlerRootView>
  );
}
