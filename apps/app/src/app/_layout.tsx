import {
  BodoniModa_400Regular,
  BodoniModa_500Medium,
  BodoniModa_600SemiBold,
  BodoniModa_600SemiBold_Italic,
  BodoniModa_700Bold,
  BodoniModa_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/bodoni-moda';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider } from '@/lib/i18n';
import { SessionProvider } from '@/lib/session';

export default function RootLayout() {
  useFonts({
    BodoniModa_400Regular,
    BodoniModa_500Medium,
    BodoniModa_600SemiBold,
    BodoniModa_600SemiBold_Italic,
    BodoniModa_700Bold,
    BodoniModa_800ExtraBold,
  });

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <SessionProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#FFFFFF' },
            }}
          />
        </SessionProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
