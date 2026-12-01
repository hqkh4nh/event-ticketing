import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { CameraView, useCameraPermissions } from '@/components/ui/qr-camera';
import { TextField } from '@/components/ui/text-field';
import { postCheckin, type CheckinResponse, type CheckinResult } from '@/lib/api/checkin';
import { toUserMessage } from '@/lib/api/error-message';
import { getScannerEvents, scannerKeys } from '@/lib/api/scanner';
import { formatDateTime } from '@/lib/format';

// Each check-in result maps to its status container plus a distinct icon, so a
// gate operator never reads colour alone (see DESIGN.md, "Scanner Result").
// WRONG_EVENT is tertiary, not error: it must not read as an invalid ticket.
const RESULT_STYLE: Record<CheckinResult, { container: string; foreground: string }> = {
  VALID: { container: 'bg-success-container', foreground: 'text-on-success-container' },
  ALREADY_USED: { container: 'bg-warning-container', foreground: 'text-on-warning-container' },
  INVALID: { container: 'bg-error-container', foreground: 'text-on-error-container' },
  WRONG_EVENT: { container: 'bg-tertiary-container', foreground: 'text-on-tertiary-container' },
};

const RESULT_ICON: Record<CheckinResult, keyof typeof MaterialIcons.glyphMap> = {
  VALID: 'check-circle',
  ALREADY_USED: 'history',
  INVALID: 'cancel',
  WRONG_EVENT: 'error',
};

function focusWebResult(node: View | null) {
  if (Platform.OS === 'web') node?.focus();
}

export default function ScanScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const event = useQuery({
    queryKey: scannerKeys.events(),
    queryFn: getScannerEvents,
    select: (events) => events.find((item) => item.id === eventId),
  }).data;
  const focusNextInput = useRef(false);
  const [editing, setEditing] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const [manual, setManual] = useState('');
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState(true);
  const [response, setResponse] = useState<CheckinResponse | null>(null);
  const result = response?.result;
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cameraSupported = Platform.OS !== 'web';

  // The camera fires onBarcodeScanned repeatedly while a code is in frame, and
  // every queued callback closes over the same render's `pending`. A synchronous
  // ref lock rejects the extra scans before any second POST is dispatched. The
  // state flag alone would let several through before the re-render.
  const lock = useRef(false);

  async function submit(qr: string) {
    const payload = qr.trim();
    if (!payload || lock.current) return;
    lock.current = true;
    setPending(true);
    setActive(false);
    setError(null);
    try {
      const res = await postCheckin(eventId, payload);
      setResponse(res);
      setCount(res.checkedInCount);
    } catch (err) {
      setError(toUserMessage(err, t));
    } finally {
      setPending(false);
    }
  }

  function reset() {
    focusNextInput.current = Platform.OS === 'web';
    setEditing(false);
    lock.current = false;
    setResponse(null);
    setError(null);
    setManual('');
    setActive(true);
  }

  function restoreInputFocus(node: TextInput | null) {
    if (node && focusNextInput.current) {
      focusNextInput.current = false;
      node.focus();
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="px-container-padding py-4"
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-content self-center gap-6">
            <View className="flex-row flex-wrap items-start gap-2 border-b border-outline-variant pb-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('scanner.back')}
                onPress={() => {
                  if (router.canGoBack()) router.back();
                  else router.replace('/scanner');
                }}
                className="h-12 w-12 items-center justify-center rounded-ctl hover:bg-surface-container active:bg-surface-container-high"
              >
                <MaterialIcons name="arrow-back" size={24} className="text-on-surface" />
              </Pressable>
              <View nativeID="scanner-event-context" className="min-w-0 flex-1 gap-1">
                <Text accessibilityRole="header" numberOfLines={3} className="font-display text-display-sm text-on-surface">
                  {event?.title ?? t('scanner.scanTitle')}
                </Text>
                {event ? (
                  <Text numberOfLines={2} className="font-sans text-label-md text-on-surface-variant">
                    {formatDateTime(event.startAt, i18n.language)} {' · '} {event.venue}
                  </Text>
                ) : null}
              </View>
              {count !== null ? (
                <View className="rounded-ctl bg-surface-container px-3 py-1">
                  <Text className="font-semibold text-label-md text-on-surface">
                    {t('scanner.checkedIn', { count })}
                  </Text>
                </View>
              ) : null}
            </View>

            {result ? (
              <View
                ref={focusWebResult}
                tabIndex={cameraSupported ? undefined : -1}
                accessibilityLiveRegion="polite"
                className={`items-start gap-3 rounded-card px-5 py-7 ${RESULT_STYLE[result].container}`}
              >
                <MaterialIcons
                  name={RESULT_ICON[result]}
                  size={40}
                  className={RESULT_STYLE[result].foreground}
                />
                <Text
                  className={`font-display text-display-lg ${RESULT_STYLE[result].foreground}`}
                >
                  {t(`scanner.result.${result}`)}
                </Text>
                {response?.ticket ? (
                  <Text className={`font-semibold text-body-md ${RESULT_STYLE[result].foreground}`}>
                    {response.ticket.ticketTypeName}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {error ? (
              <View
                ref={focusWebResult}
                tabIndex={cameraSupported ? undefined : -1}
                accessibilityLiveRegion="assertive"
                className="rounded-md bg-error-container px-4 py-3"
              >
                <Text className="font-sans text-label-md text-on-error-container">
                  {error}
                </Text>
              </View>
            ) : null}

            {!result && !error && !editing && cameraSupported ? (
              permission?.granted ? (
                <View className="aspect-square overflow-hidden rounded-lg bg-surface-container">
                  {active && !pending ? (
                    <CameraView
                      style={{ flex: 1 }}
                      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                      onBarcodeScanned={({ data }) => void submit(data)}
                    />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      {pending ? (
                        <ActivityIndicator className="text-primary" />
                      ) : (
                        <MaterialIcons
                          name="qr-code-scanner"
                          size={48}
                          className="text-on-surface-variant"
                        />
                      )}
                    </View>
                  )}
                </View>
              ) : (
                <View className="items-center gap-3 rounded-lg bg-surface-container px-4 py-8">
                  <Text className="text-center font-sans text-label-md text-on-surface-variant">
                    {t('scanner.cameraPermission')}
                  </Text>
                  <Button
                    icon="photo-camera"
                    label={t('scanner.grantCamera')}
                    onPress={() => void requestPermission()}
                  />
                </View>
              )
            ) : !cameraSupported && !result && !error ? (
              <View className="flex-row items-start gap-2.5 rounded-ctl bg-secondary-container px-4 py-3">
                <MaterialIcons name="info-outline" size={18} className="text-on-secondary-container" />
                <Text className="min-w-0 flex-1 font-sans text-label-md text-on-secondary-container">
                  {t('scanner.cameraUnavailable')}
                </Text>
              </View>
            ) : null}

            {result || error ? (
              <View className="gap-3">
                {manual.trim() && (result === 'INVALID' || error) ? (
                  <Button icon="edit" label={t('scanner.editCode')} onPress={() => {
                    setEditing(true);
                    lock.current = false;
                    setResponse(null);
                    setError(null);
                  }} />
                ) : null}
                <Button
                  icon="refresh"
                  variant={manual.trim() && (result === 'INVALID' || error) ? 'outline' : 'primary'}
                  label={t('scanner.scanNext')}
                  onPress={reset}
                />
              </View>
            ) : (
              <View className="gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-4 md:p-6">
                <TextField
                  ref={restoreInputFocus}
                  autoFocus={editing}
                  label={t('scanner.manualLabel')}
                  placeholder={t('scanner.manualPlaceholder')}
                  value={manual}
                  onChangeText={setManual}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!pending}
                  onSubmitEditing={() => void submit(manual)}
                  returnKeyType="go"
                />
                <Button
                  label={t('scanner.manualSubmit')}
                  loading={pending}
                  disabled={!manual.trim()}
                  onPress={() => void submit(manual)}
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
