import {
  AnekTamil_600SemiBold,
  AnekTamil_700Bold,
  AnekTamil_800ExtraBold,
} from '@expo-google-fonts/anek-tamil';
import {
  BalooThambi2_600SemiBold,
  BalooThambi2_800ExtraBold,
} from '@expo-google-fonts/baloo-thambi-2';
import {
  NotoSansTamil_400Regular,
  NotoSansTamil_500Medium,
} from '@expo-google-fonts/noto-sans-tamil';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '@/constants/uzhavu-theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    AnekTamil_600SemiBold,
    AnekTamil_700Bold,
    AnekTamil_800ExtraBold,
    NotoSansTamil_400Regular,
    NotoSansTamil_500Medium,
    BalooThambi2_600SemiBold,
    BalooThambi2_800ExtraBold,
  });

  useEffect(() => {
    // Keep the native splash up until the Tamil + Latin fonts are ready.
    if (loaded || error) void SplashScreen.hideAsync();
  }, [error, loaded]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor={colors.cream} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.cream },
          animation: 'none',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="weather-preview" />
        <Stack.Screen name="plant-diagnosis" />
        <Stack.Screen name="mandi" />
        <Stack.Screen name="direct-auction" />
      </Stack>
    </SafeAreaProvider>
  );
}
