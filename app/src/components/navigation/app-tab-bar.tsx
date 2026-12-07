import { MaterialIcons } from '@expo/vector-icons';
import { type ColorValue, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DESKTOP_BREAKPOINT, WIDE_BREAKPOINT, WIDE_WIDTH } from '@/constants/breakpoints';
import { useTokens } from '@/hooks/use-tokens';

export const ATTENDEE_TAB_BAR_HEIGHT = 72;

type IconName = keyof typeof MaterialIcons.glyphMap;

export function AppTabIcon({
  name,
  color,
  size,
  focused,
}: {
  name: IconName;
  color: ColorValue;
  size: number;
  focused: boolean;
}) {
  return (
    <View
      className={`h-8 w-9 items-center justify-center rounded-ctl ${focused ? 'bg-primary-container' : ''}`}
    >
      <MaterialIcons name={name} size={size} style={{ color }} />
    </View>
  );
}

/** Shared tab behavior for role shells: bottom on phones, top at desktop width. */
export function useAppTabScreenOptions(operations = false) {
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;

  const rail = operations && width >= DESKTOP_BREAKPOINT;

  return {
    headerShown: false,
    tabBarPosition: rail ? ('left' as const) : isWide ? ('top' as const) : ('bottom' as const),
    tabBarLabelPosition: rail ? ('beside-icon' as const) : undefined,
    tabBarVariant: rail ? ('material' as const) : ('uikit' as const),
    tabBarActiveBackgroundColor: rail ? tokens['primary-container'] : undefined,
    tabBarActiveTintColor: tokens.primary,
    tabBarInactiveTintColor: tokens['on-surface-variant'],
    tabBarStyle: {
      backgroundColor: tokens['surface-container-lowest'],
      borderTopColor: tokens['outline-variant'],
      borderBottomColor: tokens['outline-variant'],
      ...(rail ? { width: 208, paddingTop: insets.top + 16, paddingHorizontal: 8, borderRightColor: tokens['outline-variant'] } : isWide
        ? {
            // Matches the browse width the screens themselves use. At the old
            // 800px the bar and the content below it were centred on two
            // different axes, which reads as a rendering fault.
            height: 64,
            width: '100%' as const,
            maxWidth: WIDE_WIDTH,
            alignSelf: 'center' as const,
          }
        : {
            height: ATTENDEE_TAB_BAR_HEIGHT + insets.bottom,
            paddingTop: 4,
            paddingBottom: insets.bottom,
          }),
    },
    tabBarLabelStyle: {
      fontFamily: 'BeVietnamPro_500Medium',
      fontSize: width < 360 ? 10 : 12,
    },
    tabBarAllowFontScaling: true,
    tabBarIconStyle: {
      width: 32,
      height: 32,
    },
  };
}
