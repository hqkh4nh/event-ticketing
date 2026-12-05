import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AssistantEntry } from '@/components/assistant/assistant-entry';
import { CategorySelector } from '@/components/discovery/category-selector';
import { CityPickerSheet } from '@/components/discovery/city-picker-sheet';
import { DiscoveryHeader } from '@/components/discovery/discovery-header';
import { DiscoverySkeleton } from '@/components/discovery/discovery-skeleton';
import { DiscoveryFilterControls, EventFilterSheet } from '@/components/discovery/event-filter-sheet';
import { EventResultCard } from '@/components/discovery/event-result-card';
import { EventSearchBar } from '@/components/discovery/event-search-bar';
import { EventShelf } from '@/components/discovery/event-shelf';
import { FeaturedEventCard } from '@/components/event/featured-event-card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { DESKTOP_BREAKPOINT, WIDE_BREAKPOINT, WIDE_WIDTH } from '@/constants/breakpoints';
import {
  getVietnamProvince,
  VIETNAM_PROVINCES,
} from '@/constants/vietnam-provinces';
import { useDiscoveryCity } from '@/hooks/use-discovery-city';
import { eventsKeys, listEvents, type EventSummary } from '@/lib/api/events';
import { toUserMessage } from '@/lib/api/error-message';
import {
  buildDiscoverySections,
  countActiveFilters,
  DEFAULT_DISCOVERY_FILTERS,
  filterAndSortEvents,
  isResultMode,
  type CategoryFilter,
  type DiscoveryFilters,
} from '@/lib/discovery';

const CONTAINER_PADDING = 20;
const FILTER_WIDTH = 224;
const FILTER_GAP = 24;
const LIST_CONTENT_STYLE = {
  paddingHorizontal: CONTAINER_PADDING,
  paddingVertical: 20,
} as const;
const GRID_CONTENT_STYLE = {
  ...LIST_CONTENT_STYLE,
  gap: 16,
} as const;
const GRID_COLUMN_STYLE = { gap: 16 } as const;
const LIST_HEADER_STYLE = { marginBottom: 6 } as const;
const EMPTY_EVENTS: EventSummary[] = [];
/** Widths where another poster still has room to be worth looking at. */
const THREE_COLUMN_WIDTH = 1024;
const FOUR_COLUMN_WIDTH = 1400;

function columnsFor(width: number): number {
  if (width < 375) return 1;
  if (width < THREE_COLUMN_WIDTH) return 2;
  if (width < FOUR_COLUMN_WIDTH) return 3;
  return 4;
}

function ItemSeparator() {
  return <View className="h-3" />;
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<EventSummary>>(null);
  const compact = width < 360;
  const isWide = width >= WIDE_BREAKPOINT;
  const desktop = Platform.OS === 'web' && width >= DESKTOP_BREAKPOINT;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [filters, setFilters] = useState<DiscoveryFilters>(DEFAULT_DISCOVERY_FILTERS);
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [sidebarRequested, setSidebarRequested] = useState(false);
  const { selectedCity, setSelectedCity, isHydrated } = useDiscoveryCity();

  const eventsQuery = useQuery({
    queryKey: eventsKeys.list({}),
    queryFn: () => listEvents(),
  });
  const hasResolvedData = eventsQuery.data !== undefined;
  const events = eventsQuery.data ?? EMPTY_EVENTS;
  const sections = useMemo(
    () => buildDiscoverySections(events, selectedCity),
    [events, selectedCity],
  );
  const filteredResults = useMemo(
    () =>
      filterAndSortEvents(events, {
        ...filters,
        query,
        city: selectedCity,
        category,
      }),
    [category, events, filters, query, selectedCity],
  );
  const trimmedQuery = query.trim();
  const hasSearchCriteria = isResultMode(query, category, filters);
  const showingResults = selectedCity !== null || hasSearchCriteria;
  const criteria = [
    selectedCity,
    trimmedQuery && t('home.titleCriterion', { query: trimmedQuery.length > 48 ? trimmedQuery.slice(0, 48) + '…' : trimmedQuery }),
    category !== 'ALL' && t('event.category.' + category),
    filters.time !== 'ALL' && t('home.filters.time.' + filters.time),
    filters.price !== 'ALL' && t('home.filters.price.' + filters.price),
    filters.sort !== 'SOONEST' && t('home.filters.sort.' + filters.sort),
  ].filter(Boolean).join(' · ');
  const activeFilterCount = countActiveFilters(filters) + Number((compact || desktop) && category !== 'ALL');
  const showSidebar = desktop && sidebarRequested;
  const featureEvents = sections.featured.slice(0, 3);
  const columns = showSidebar ? width >= FOUR_COLUMN_WIDTH ? 4 : 3 : width >= THREE_COLUMN_WIDTH && !showingResults && featureEvents.length ? 3 : columnsFor(width);
  const isGrid = columns > 1;
  const gridCellWidth = (Math.min(width, WIDE_WIDTH) - CONTAINER_PADDING * 2 -
    (showSidebar ? FILTER_WIDTH + FILTER_GAP : 0) - (columns - 1) * GRID_COLUMN_STYLE.gap) / columns;
  const featuredIds = new Set(featureEvents.map((event) => event.id));
  const displayedEvents = showingResults || showSidebar ? filteredResults : sections.all.filter((event) => !featuredIds.has(event.id));

  const scrollToTop = useCallback(() => {
    listRef.current?.scrollToOffset({ animated: true, offset: 0 });
  }, []);

  useEffect(() => {
    if (!isHydrated || !selectedCity) return;

    const canonicalProvince = getVietnamProvince(selectedCity);
    if (!canonicalProvince) {
      setSelectedCity(null);
    } else if (canonicalProvince !== selectedCity) {
      setSelectedCity(canonicalProvince);
    }
  }, [isHydrated, selectedCity, setSelectedCity]);

  const applyPreset = useCallback(
    (preset: DiscoveryFilters) => {
      setQuery('');
      setCategory('ALL');
      setFilters(preset);
      scrollToTop();
    },
    [scrollToTop],
  );

  const resetDiscovery = () => {
    setSelectedCity(null);
    applyPreset(DEFAULT_DISCOVERY_FILTERS);
  };

  const listHeader = !hasResolvedData ? null : (
    <View className="gap-6">
      {eventsQuery.isError ? (
        <Pressable
          accessibilityLabel={t('home.refreshError')}
          accessibilityRole="button"
          className="min-h-touch-target-min flex-row items-center gap-2 rounded-ctl bg-status-danger-bg px-4 py-2 active:opacity-80"
          onPress={() => void eventsQuery.refetch()}
        >
          <MaterialIcons name="refresh" size={18} className="text-status-danger-icon" />
          <Text className="min-w-0 flex-1 font-sans text-label-md text-status-danger-fg">
            {t('home.refreshError')}
          </Text>
        </Pressable>
      ) : null}

      {!showingResults && !showSidebar && featureEvents[0] ? (
        <View className={desktop ? 'flex-row items-stretch gap-5' : 'gap-4'}>
          <View className={desktop ? 'min-w-0 flex-[2.25]' : ''}>
            <FeaturedEventCard event={featureEvents[0]} layout={desktop ? 'lead-wide' : 'lead'} />
          </View>
          {featureEvents.length > 1 ? (
            <View className={desktop ? 'min-w-0 flex-1 gap-2' : 'gap-2'}>
              <Text accessibilityRole="header" className="font-display text-body-lg text-on-surface">{t('home.moreFeatured')}</Text>
              <View className={desktop || compact ? 'flex-1 gap-2.5' : 'flex-row gap-2.5'}>
                {featureEvents.slice(1).map((event) => (
                  <FeaturedEventCard
                    key={event.id}
                    event={event}
                    layout={desktop || compact ? 'support' : 'poster'}
                    posterRatio={desktop || compact ? undefined : 1.8}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
      {displayedEvents.length || showingResults ? (
        <View className="gap-1">
          <View className="flex-row flex-wrap items-baseline justify-between gap-2">
            <Text accessibilityRole="header" className="font-display text-display-sm text-on-surface">
              {showingResults ? t('home.results') : featureEvents.length && !showSidebar ? t('home.moreEvents') : t('home.allEvents')}
            </Text>
            {showingResults ? (
              <Text accessibilityLiveRegion="polite" className="font-sans text-label-md text-on-surface-variant">
                {t('home.resultCount', { count: filteredResults.length })}
              </Text>
            ) : null}
          </View>
          {criteria ? <Text className="break-words font-sans text-label-md text-on-surface-variant">{criteria}</Text> : null}
        </View>
      ) : null}
    </View>
  );

  const listEmpty = eventsQuery.isPending ? (
    <DiscoverySkeleton />
  ) : eventsQuery.isError && !hasResolvedData ? (
    <EmptyState
      icon="cloud-off"
      title={t('home.loadErrorTitle')}
      description={toUserMessage(eventsQuery.error, t)}
      action={
        <Button label={t('common.retry')} onPress={() => void eventsQuery.refetch()} />
      }
    />
  ) : showingResults ? (
    <EmptyState
      icon="search-off"
      title={t('home.emptyTitle')}
      description={
        selectedCity && !hasSearchCriteria
          ? t('home.noEventsInCity', { city: selectedCity })
          : trimmedQuery && !selectedCity && category === 'ALL' && activeFilterCount === 0
            ? t('home.noResults', { query: trimmedQuery })
            : t('home.noFilteredResults')
      }
      action={
        <View className="flex-row flex-wrap justify-center gap-2">
          <Button variant="outline" label={t('home.resetDiscovery')} onPress={resetDiscovery} />
          {selectedCity && hasSearchCriteria ? (
            <Button variant="ghost" label={t('home.anyLocation')} onPress={() => setSelectedCity(null)} />
          ) : null}
        </View>
      }
    />
  ) : sections.all.length ? null : (
    <EmptyState icon="event-busy" title={t('home.emptyTitle')} description={t('home.emptyDescription')} />
  );

  return (
    <>
      <SafeAreaView edges={['top']} className="flex-1 bg-surface">
        <View
          className={`w-full flex-1 self-center ${isWide ? 'max-w-wide' : 'max-w-content'}`}
        >
          <View className={desktop ? 'gap-3 px-container-padding pb-2 pt-8' : 'gap-3 px-container-padding pb-2 pt-5'}>
            <View className={desktop ? 'flex-row items-end justify-between gap-6' : 'gap-3'}>
              <View className={desktop ? 'shrink' : 'flex-row items-center justify-between gap-2'}>
                <Text accessibilityRole="header" className={desktop ? 'font-display text-display-xl text-on-surface' : 'shrink font-display text-display-lg text-on-surface'}>{t('tabs.explore')}</Text>
                {!desktop ? <DiscoveryHeader condensed iconOnly={compact} selectedCity={selectedCity} onOpenCityPicker={() => setCityPickerVisible(true)} /> : null}
              </View>
              <View className={desktop ? 'w-[46%] flex-row items-center gap-2' : 'flex-row items-center gap-2'}>
                <View className="min-w-0 flex-1">
                  <EventSearchBar activeFilterCount={activeFilterCount} query={query} filtersExpanded={desktop ? showSidebar : undefined}
                    onChangeQuery={(nextQuery) => { setQuery(nextQuery); scrollToTop(); }}
                    onOpenFilters={() => {
                      if (desktop) setSidebarRequested((visible) => !visible);
                      else setFilterSheetVisible(true);
                    }}
                  />
                </View>
                <AssistantEntry compact />
                {desktop ? <DiscoveryHeader condensed selectedCity={selectedCity} onOpenCityPicker={() => setCityPickerVisible(true)} /> : null}
              </View>
            </View>
            {!desktop && !compact ? <CategorySelector value={category} onChange={(nextCategory) => { setCategory(nextCategory); scrollToTop(); }} /> : null}
          </View>

          <View className="flex-1 flex-row" style={showSidebar ? { paddingLeft: CONTAINER_PADDING, gap: FILTER_GAP } : undefined}>
            {showSidebar ? (
              <ScrollView className="mt-5 grow-0" style={{ width: FILTER_WIDTH }} contentContainerClassName="pb-5" showsVerticalScrollIndicator={false}>
                <View className="gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-3.5">
                  <Text accessibilityRole="header" className="font-display text-body-lg text-on-surface">{t('home.filters.title')}</Text>
                  <CategorySelector value={category} compact onChange={(nextCategory) => { setCategory(nextCategory); scrollToTop(); }} />
                  <DiscoveryFilterControls value={filters} compact onChange={(nextFilters) => { setFilters(nextFilters); scrollToTop(); }} />
                  <Button variant="ghost" label={t('home.resetDiscovery')} onPress={resetDiscovery} />
                </View>
              </ScrollView>
            ) : null}
            <FlatList
              ref={listRef}
              className="min-w-0 flex-1"
              key={columns}
              data={displayedEvents}
              keyExtractor={(event) => event.id}
              numColumns={columns}
              columnWrapperStyle={isGrid ? GRID_COLUMN_STYLE : undefined}
              renderItem={({ item }) => isGrid ? (
                <View style={{ width: gridCellWidth }}><FeaturedEventCard event={item} layout="poster" posterRatio={desktop && !showSidebar && !showingResults ? 1.65 : undefined} /></View>
              ) : <EventResultCard event={item} />}
              ItemSeparatorComponent={isGrid ? undefined : ItemSeparator}
              ListHeaderComponent={listHeader}
              ListHeaderComponentStyle={listHeader ? LIST_HEADER_STYLE : undefined}
              ListEmptyComponent={listEmpty}
              ListFooterComponent={!showingResults && !showSidebar && hasResolvedData && sections.all.length ? (
                <View className="gap-7 pt-7">
                  {sections.thisWeek.length ? <EventShelf actionAccessibilityLabel={t('home.seeAllThisWeek')} actionLabel={t('home.seeAll')} events={sections.thisWeek} onPressAction={() => applyPreset({ ...DEFAULT_DISCOVERY_FILTERS, time: 'THIS_WEEK' })} title={t('home.thisWeek')} /> : null}
                  {sections.free.length ? <EventShelf actionAccessibilityLabel={t('home.seeAllFreeEvents')} actionLabel={t('home.seeAll')} events={sections.free} onPressAction={() => applyPreset({ ...DEFAULT_DISCOVERY_FILTERS, price: 'FREE' })} title={t('home.freeEvents')} /> : null}
                </View>
              ) : undefined}
              refreshing={eventsQuery.isRefetching && !eventsQuery.isPending}
              onRefresh={() => void eventsQuery.refetch()}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[isGrid ? GRID_CONTENT_STYLE : LIST_CONTENT_STYLE, showSidebar ? { paddingLeft: 0 } : undefined]}
            />
          </View>
        </View>
      </SafeAreaView>

      <CityPickerSheet
        cities={[...VIETNAM_PROVINCES]}
        selectedCity={selectedCity}
        visible={cityPickerVisible}
        onClose={() => setCityPickerVisible(false)}
        onSelect={(city) => {
          setSelectedCity(city);
          scrollToTop();
        }}
      />
      <EventFilterSheet
        category={compact ? category : undefined}
        value={filters}
        visible={!desktop && filterSheetVisible}
        onApply={(nextFilters, nextCategory) => {
          if (compact) setCategory(nextCategory);
          setFilters(nextFilters);
          scrollToTop();
        }}
        onClose={() => setFilterSheetVisible(false)}
      />
    </>
  );
}
