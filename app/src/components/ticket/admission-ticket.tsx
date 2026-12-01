import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { MyTicket } from '@/lib/api/orders';
import { formatDateTime, formatDayMonth } from '@/lib/format';

import { TicketQr } from './ticket-qr';
import { TicketStatusBadge } from './ticket-status-badge';

export function TicketArtwork({ uri, date, thumbnail = false }: { uri?: string | null; date: string; thumbnail?: boolean }) {
  const { i18n } = useTranslation();
  const [failed, setFailed] = useState<string>();
  return (
    <View className={`items-center justify-center overflow-hidden bg-secondary-container ${thumbnail ? 'h-12 w-12 rounded' : 'h-[168px] lg:h-[216px]'}`}>
      {uri && uri !== failed ? (
        <Image source={uri} contentFit="cover" style={{ width: '100%', height: '100%' }} onError={() => setFailed(uri)} />
      ) : thumbnail ? (
        <MaterialIcons name="confirmation-number" size={23} className="text-on-secondary-container" />
      ) : (
        <View className="w-full flex-row items-center justify-between px-6">
          <Text className="font-display text-display-lg text-on-secondary-container">{formatDayMonth(date, i18n.language)}</Text>
          <MaterialIcons name="confirmation-number" size={52} className="text-on-secondary-container" />
        </View>
      )}
    </View>
  );
}

export function AdmissionTicket({ ticket, poster, split = false }: { ticket: MyTicket; poster?: string | null; split?: boolean }) {
  const { t, i18n } = useTranslation();
  const status = t(`tickets.status.${ticket.status.toLowerCase()}`);
  const fields = [
    [t('tickets.eventTime'), formatDateTime(ticket.eventStartAt, i18n.language)],
    [t('tickets.eventVenue'), ticket.eventVenue],
    [t('tickets.ticketTier'), ticket.ticketTypeName],
    [t('tickets.ticketCode'), ticket.code],
  ];

  return (
    <View className="overflow-hidden rounded-card border border-outline-variant bg-surface-container-lowest">
      <TicketArtwork uri={poster} date={ticket.eventStartAt} />
      <View className={split ? 'flex-row items-stretch' : ''}>
        <View className="min-w-0 flex-1 gap-4 p-5 lg:p-6">
          <View className="gap-2">
            <Text accessibilityRole="header" className="font-display text-display-sm text-on-surface xl:text-display-lg">{ticket.eventTitle}</Text>
            <TicketStatusBadge status={ticket.status} label={status} quiet />
          </View>
          <View className="flex-row flex-wrap">
            {fields.map(([label, value], index) => (
              <View key={label} className="w-1/2 gap-1 pb-3 pr-3">
                <Text className="font-sans text-xs text-on-surface-variant">{label}</Text>
                <Text selectable={index === 3} className={index === 3 ? 'font-mono text-xs text-secondary' : 'font-semibold text-label-sm text-on-surface'}>{value}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className={`relative items-center justify-center gap-2 border-dashed border-outline bg-surface-container px-3 py-4 ${split ? 'w-[174px] border-l xl:w-[216px]' : 'border-t'}`}>
          <View pointerEvents="none" className="absolute -left-2 -top-2 h-4 w-4 rounded-full bg-surface" />
          <View pointerEvents="none" className={`absolute h-4 w-4 rounded-full bg-surface ${split ? '-bottom-2 -left-2' : '-right-2 -top-2'}`} />
          {ticket.status === 'ISSUED' ? (
            <>
              <Text className="text-center font-semibold text-label-md text-on-surface">{t('tickets.entryCode')}</Text>
              <TicketQr value={ticket.qrPayload} size={112} />
              <Text className="max-w-52 text-center font-sans text-xs text-on-surface-variant">{t('tickets.securityWarning')}</Text>
            </>
          ) : (
            <>
              <MaterialIcons name={ticket.status === 'USED' ? 'history' : 'cancel'} size={30} className="text-on-surface-variant" />
              <Text className="text-center font-semibold text-label-md text-on-surface">{status}</Text>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
