import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DESKTOP_BREAKPOINT } from '@/constants/breakpoints';

import { LogoMark, Wordmark } from './logo-mark';

const stageArt = require('../../../assets/images/launch-event-illustration.png');

export function AuthFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const split = Platform.OS === 'web' && width >= DESKTOP_BREAKPOINT;

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <View className={split ? 'flex-1 flex-row' : 'flex-1'}>
          {split ? (
            <View className="relative w-[43%] overflow-hidden border-r border-outline-variant bg-surface-container-lowest">
              <View className="absolute left-9 top-8 z-10 flex-row items-center gap-2">
                <LogoMark size={36} />
                <Wordmark className="text-display-sm" />
              </View>
              <Image source={stageArt} contentFit="contain" style={{ width: '80%', height: '82%', marginTop: 'auto', marginBottom: 'auto', alignSelf: 'center' }} />
            </View>
          ) : null}
          <ScrollView className="min-w-0 flex-1" contentContainerClassName="flex-grow justify-center px-container-padding py-8" keyboardShouldPersistTaps="handled">
            <View className="w-full max-w-md self-center gap-6">
              {!split ? <View className="flex-row items-center gap-2"><LogoMark size={32} /><Wordmark className="text-headline-md" /></View> : null}
              {children}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
