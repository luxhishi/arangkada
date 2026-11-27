// Module-scope side effects: these must run before any screen renders.
import { registerGlobals } from '@livekit/react-native';
import '@/services/location/ExpoLocationService'; // defines the background location task

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/theme/tokens';

registerGlobals();

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}
