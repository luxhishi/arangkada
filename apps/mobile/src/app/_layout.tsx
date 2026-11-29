// Module-scope side effects: these must run before any screen renders.
import { registerGlobals } from '@livekit/react-native';
import '@/services/location/ExpoLocationService'; // defines the background location task

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';

import { useTheme } from '@/theme/theme';
import { fontAssets } from '@/theme/typography';

registerGlobals();
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fontAssets);
  const { scheme, colors } = useTheme();

  useEffect(() => {
    // Hide the splash once fonts are in (or failed: system fonts are an acceptable fallback).
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  // The window behind every screen (seen during transitions and edge-to-edge bars).
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  if (!loaded && !error) return null;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}
