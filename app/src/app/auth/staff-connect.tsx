import { MaterialIcons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  Text,
  View,
} from 'react-native';

import { AuthFrame } from '@/components/brand/auth-frame';
import { Button } from '@/components/ui/button';
import { CameraView, useCameraPermissions } from '@/components/ui/qr-camera';
import { TextField } from '@/components/ui/text-field';
import { staffConnect } from '@/lib/api/auth';
import { toUserMessage } from '@/lib/api/error-message';
import { useAuthStore } from '@/stores/auth-store';

export default function StaffConnectScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const signIn = useAuthStore((s) => s.signIn);
  const [permission, requestPermission] = useCameraPermissions();

  const [code, setCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const cameraSupported = Platform.OS !== 'web';

  // The camera fires onBarcodeScanned repeatedly while the QR stays in frame;
  // a synchronous ref lock keeps a single connect request in flight.
  const lock = useRef(false);

  async function submit(raw: string) {
    const value = raw.trim().toUpperCase();
    if (!value || lock.current) return;
    lock.current = true;
    setFormError(null);
    setLoading(true);
    setScanning(false);
    try {
      const res = await staffConnect({ code: value });
      await signIn(res.accessToken, res.user);
      router.replace('/');
    } catch (err) {
      setFormError(toUserMessage(err, t));
      lock.current = false;
    } finally {
      setLoading(false);
    }
  }

  async function toggleScan() {
    if (scanning) {
      setScanning(false);
      return;
    }
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) return;
    }
    setScanning(true);
  }

  return (
    <AuthFrame>
      <View className="gap-5 border-b border-outline-variant pb-5">
        <View className="gap-1">
          <Text accessibilityRole="header" className="font-display text-display-lg text-on-surface">
            {t('auth.staffConnect.title')}
          </Text>
          <Text className="font-sans text-body-md text-on-surface-variant">
            {t(cameraSupported ? 'auth.staffConnect.subtitle' : 'auth.staffConnect.webSubtitle')}
          </Text>
        </View>
      </View>

      <View className="gap-4">
        <TextField
          label={t('auth.staffConnect.codeLabel')}
          placeholder={t('auth.staffConnect.codePlaceholder')}
          value={code}
          onChangeText={(value) => setCode(value.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={16}
          onSubmitEditing={() => void submit(code)}
          returnKeyType="go"
        />

        {formError ? (
          <View accessibilityLiveRegion="polite" className="rounded-md bg-status-danger-bg px-4 py-3">
            <Text className="font-sans text-label-md text-status-danger-fg">
              {formError}
            </Text>
          </View>
        ) : null}

        <Button
          label={t('auth.staffConnect.submit')}
          loading={loading}
          onPress={() => void submit(code)}
        />

        {cameraSupported ? (
          <Button
            variant="outline"
            icon={scanning ? 'close' : 'qr-code-scanner'}
            label={
              scanning
                ? t('auth.staffConnect.stopScan')
                : t('auth.staffConnect.scanQr')
            }
            onPress={() => void toggleScan()}
          />
        ) : null}

        {scanning ? (
          <View className="aspect-square overflow-hidden rounded-lg bg-surface-container">
            <CameraView
              style={{ flex: 1 }}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => void submit(data)}
            />
          </View>
        ) : null}
      </View>

      <View className="flex-row items-center justify-center gap-1">
        <MaterialIcons
          name="arrow-back"
          size={16}
          className="text-primary"
        />
        <Link href="/auth/login" asChild>
          <Text className="font-semibold text-body-md text-primary">
            {t('auth.staffConnect.backToLogin')}
          </Text>
        </Link>
      </View>
    </AuthFrame>
  );
}
