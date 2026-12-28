import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { color, type } from '@/core/theme';
import { Button, Chips, EmptyState, Page } from '@/shared/ui';

import { statusOf } from './medicine';
import { MedicineCard } from './parts';
import { useMedicines } from './store';

export function MedicinesScreen() {
  const { list, failed } = useMedicines();
  const [filter, setFilter] = useState<'all' | 'soon' | 'expired'>('all');
  const only = (status: string) => list?.filter((m) => statusOf(m.expiry) === status) ?? [];
  const groups = { all: list ?? [], soon: only('soon'), expired: only('expired') };

  return (
    <Page heroHeight={130} sheet={color.bg} tabs
      header={<Text accessibilityRole="header" style={[type.hero, { color: color.surface }]}>Your medicines</Text>}>
      {failed && <Text style={type.body}>We couldn’t open your medicines. Close the app and try again.</Text>}
      {list?.length === 0 && (
        <EmptyState art="boxEmpty" height={176} title="Nothing here yet" text="Medicines you scan will show up here.">
          <Button title="Scan a medicine" icon="camera" variant="accent" onPress={() => router.navigate('/scan')} />
        </EmptyState>
      )}
      {!!list?.length && (
        <>
          <Chips value={filter} onChange={setFilter} options={[
            ['all', `All ${groups.all.length}`],
            ['soon', `Expiring ${groups.soon.length}`],
            ['expired', `Expired ${groups.expired.length}`],
          ]} />
          {groups[filter].length === 0 && (
            <Text style={type.body}>
              {filter === 'soon' ? 'Nothing expires in the next 30 days.' : 'Nothing has expired.'}
            </Text>
          )}
          <View style={s.grid}>
            {groups[filter].map((m) => <MedicineCard key={m.id} medicine={m} />)}
          </View>
        </>
      )}
    </Page>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
});
