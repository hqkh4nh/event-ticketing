import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { useTokens } from '@/hooks/use-tokens';

/**
 * Renders a ticket's QR payload. The white padding is required for scanners to
 * find the finder patterns regardless of the surrounding theme.
 */
export function TicketQr({ value, size = 200 }: { value: string; size?: number }) {
  const tokens = useTokens();

  return (
    <View className="items-center justify-center rounded-lg bg-qr-paper p-4">
      <QRCode value={value} size={size} color={tokens['qr-ink']} backgroundColor={tokens['qr-paper']} />
    </View>
  );
}
