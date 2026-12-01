import { MaterialIcons } from '@expo/vector-icons';
import { type ReactNode, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';

type Entry = { id: string; title: string; subtitle: string };

export function ReviewWorkspace<T extends { id: string }>({
  items,
  summarize,
  renderDetail,
  renderSelected = renderDetail,
  scope,
}: {
  items: T[];
  summarize: (item: T) => Entry;
  renderDetail: (item: T) => ReactNode;
  scope: string;
  renderSelected?: (item: T) => ReactNode;
}) {
  const { width, height } = useWindowDimensions();
  const [selection, setSelection] = useState<{ scope: string; id: string }>();
  const selected = items.find((item) => selection?.scope === scope && item.id === selection.id) ?? items[0];

  if (width < 1200) return <View className="gap-3">{items.map(renderDetail)}</View>;

  const sticky = Platform.OS === 'web' ? ({ position: 'sticky', top: 12 } as unknown as ViewStyle) : undefined;

  return (
    <View className="flex-row items-start gap-5">
      <View nativeID="review-queue" style={sticky} className="w-64 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
        <ScrollView style={{ maxHeight: Math.max(220, height - 260) }}>
        {items.map((item) => {
          const { id, title, subtitle } = summarize(item);
          const active = selected?.id === id;
          const selectionState = Platform.OS === 'web'
            ? { 'aria-current': active }
            : { accessibilityState: { selected: active } };
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              {...selectionState}
              onPress={() => setSelection({ scope, id })}
              className={`min-h-touch-target-min flex-row items-center gap-2 border-b border-outline-variant px-3 py-3 ${active ? 'bg-control-selected-bg' : 'hover:bg-control-hover active:bg-control-pressed'}`}
            >
              <View className="min-w-0 flex-1 gap-1">
                <Text className="font-semibold text-label-md text-on-surface">{title}</Text>
                <Text className="font-sans text-label-md text-on-surface-variant">{subtitle}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={18} className="text-on-surface-variant" />
            </Pressable>
          );
        })}
        </ScrollView>
      </View>
      <View className="min-w-0 flex-1">{selected ? renderSelected(selected) : null}</View>
    </View>
  );
}
