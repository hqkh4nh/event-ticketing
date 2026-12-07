import { MaterialIcons } from '@expo/vector-icons';
import { usePathname, useRouter, type Href } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssistantConversation } from '@/components/assistant/assistant-conversation';
import { ATTENDEE_TAB_BAR_HEIGHT } from '@/components/navigation/app-tab-bar';
import { WIDE_BREAKPOINT } from '@/constants/breakpoints';
import { themes } from '@/design/themes';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { AssistantContext } from '@/stores/assistant-session';
import { useAuthStore } from '@/stores/auth-store';

export type AssistantPageContext = AssistantContext & { contextTitle?: string };

const launcherPaths = new Set(['/', '/tickets', '/notifications', '/profile']);
const AssistantLauncher = createContext<(context?: AssistantPageContext) => void>(() => {});

export function useOpenAssistant() {
  return useContext(AssistantLauncher);
}

type Panel = {
  userId: string;
  path: string;
  context: AssistantPageContext;
};

export function AssistantWidget({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const activePath = useRef(pathname);
  const userId = useAuthStore((state) =>
    state.token && state.user?.role === 'ATTENDEE' ? state.user.id : undefined,
  );
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const desktop = Platform.OS === 'web' && width >= WIDE_BREAKPOINT;
  const [panel, setPanel] = useState<Panel>();
  const [keyboardInset, setKeyboardInset] = useState(0);
  const closeButton = useRef<ViewInstance>(null);
  const desktopPanel = useRef<ViewInstance>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const visible = panel?.path === pathname && panel.userId === userId;
  const showLauncher = !!userId && launcherPaths.has(pathname);

  useEffect(() => {
    activePath.current = pathname;
    setPanel((current) => current?.path === pathname ? current : undefined);
  }, [pathname]);

  const open = useCallback((context: AssistantPageContext = {}) => {
    if (!userId) return;
    if (Platform.OS === 'web') {
      trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else {
      Keyboard.dismiss();
    }
    setPanel({ userId, path: pathname, context });
  }, [pathname, userId]);

  const close = useCallback(() => {
    Keyboard.dismiss();
    setPanel(undefined);
    if (desktop) requestAnimationFrame(() => trigger.current?.focus());
  }, [desktop]);

  useEffect(() => {
    if (!visible || !desktop) return;
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      const element = desktopPanel.current as unknown as HTMLElement | null;
      if (event.key === 'Escape' && element?.contains(document.activeElement)) {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [close, desktop, visible]);

  useEffect(() => {
    if (Platform.OS !== 'web' || desktop || !visible) return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setKeyboardInset(
      Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop),
    );
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [desktop, visible]);

  const navigate = (href: Href) => {
    if (activePath.current !== pathname) return;
    Keyboard.dismiss();
    setPanel(undefined);
    router.navigate(href);
  };

  const conversation = visible && panel ? (
    <AssistantConversation
      userId={panel.userId}
      {...panel.context}
      onClose={close}
      onNavigate={navigate}
      closeButtonRef={closeButton}
    />
  ) : null;

  return (
    <AssistantLauncher.Provider value={open}>
      {children}
      {showLauncher ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('assistant.open')}
          accessibilityState={{ expanded: visible }}
          accessibilityElementsHidden={visible}
          importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}
          aria-hidden={visible}
          tabIndex={visible ? -1 : 0}
          onPress={() => open()}
          style={{
            bottom: insets.bottom + (width < WIDE_BREAKPOINT ? ATTENDEE_TAB_BAR_HEIGHT + 12 : 24),
            right: insets.right + (desktop ? 24 : 16),
            pointerEvents: visible ? 'none' : 'auto',
          }}
          className="absolute z-10 min-h-12 flex-row items-center gap-2 rounded-full bg-primary px-4 shadow-lg hover:opacity-90 active:opacity-80"
        >
          <MaterialIcons name="chat-bubble-outline" size={20} className="text-on-primary" />
          <Text className="font-semibold text-label-md text-on-primary">
            {t('assistant.open')}
          </Text>
        </Pressable>
      ) : null}
      {desktop ? (
        visible ? (
          <View
            ref={desktopPanel}
            accessibilityLabel={t('assistant.title')}
            role="dialog"
            style={{ width: 420, height: Math.min(650, height - 48) }}
            className="absolute bottom-6 right-6 z-20 overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-xl"
          >
            {conversation}
          </View>
        ) : null
      ) : (
        <Modal
          aria-label={t('assistant.title')}
          animationType="fade"
          onRequestClose={close}
          statusBarTranslucent
          navigationBarTranslucent
          transparent
          visible={visible}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={Platform.OS === 'web' ? { paddingBottom: keyboardInset } : undefined}
            className="flex-1 justify-end"
          >
            <Pressable
              aria-hidden
              accessible={false}
              tabIndex={-1}
              className="absolute inset-0 bg-media-overlay/50"
              onPress={close}
            />
            <SafeAreaView
              accessibilityViewIsModal
              edges={['left', 'right', 'bottom']}
              style={[themes[scheme], styles.sheet]}
              className="overflow-hidden rounded-t-2xl bg-surface"
            >
              {conversation}
            </SafeAreaView>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </AssistantLauncher.Provider>
  );
}

const styles = StyleSheet.create({
  sheet: {
    height: '90%',
    maxHeight: 720,
  },
});
