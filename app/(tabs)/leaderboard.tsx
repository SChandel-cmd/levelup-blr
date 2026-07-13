import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { Screen, Text, Card } from '@/components';
import { fetchLeaderboard } from '@/api/leaderboard';
import { useAuth } from '@/auth/AuthProvider';
import { colors, space, border, radius, fonts } from '@/theme';
import type { LeaderboardRow } from '@/lib/database.types';

const SQUAD_KEY = 'levelup:squad_members';

async function loadSquad(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(SQUAD_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveSquad(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(SQUAD_KEY, JSON.stringify(ids));
}

export default function Squad() {
  const { session } = useAuth();
  const myId = session?.user?.id ?? '';
  const [squadIds, setSquadIds] = useState<string[]>([]);
  const [tab, setTab] = useState<'squad' | 'browse'>('squad');
  const [search, setSearch] = useState('');

  const { data: allUsers = [], isLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => fetchLeaderboard(100),
  });

  useEffect(() => {
    loadSquad().then(setSquadIds);
  }, []);

  const toggleSquad = useCallback(async (userId: string) => {
    setSquadIds((prev) => {
      const next = prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId];
      saveSquad(next);
      return next;
    });
  }, []);

  const squadMembers = allUsers.filter((u) => squadIds.includes(u.id) && u.id !== myId);
  const browseList = allUsers.filter(
    (u) =>
      u.id !== myId &&
      (!search || (u.display_name ?? '').toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <Screen>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.kicker}>◆ SQUAD</Text>
        <Text style={styles.title}>YOUR CREW</Text>
      </View>

      {/* Tab switcher */}
      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tabPill, tab === 'squad' && styles.tabPillActive]}
          onPress={() => setTab('squad')}
        >
          <Text style={[styles.tabLabel, tab === 'squad' && styles.tabLabelActive]}>
            SQUAD ({squadMembers.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabPill, tab === 'browse' && styles.tabPillActive]}
          onPress={() => setTab('browse')}
        >
          <Text style={[styles.tabLabel, tab === 'browse' && styles.tabLabelActive]}>
            BROWSE
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={styles.loader} />
      ) : tab === 'squad' ? (
        squadMembers.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>◇</Text>
            <Text style={styles.emptyTitle}>NO SQUAD YET</Text>
            <Text style={styles.emptyBody}>
              Switch to BROWSE to find and add fighters to your crew.
            </Text>
          </Card>
        ) : (
          <View style={styles.list}>
            {squadMembers.map((user) => (
              <MemberCard
                key={user.id}
                user={user}
                inSquad
                onToggle={() => toggleSquad(user.id)}
              />
            ))}
          </View>
        )
      ) : (
        <>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="SEARCH BY NAME"
            placeholderTextColor={colors.textDisabled}
            style={styles.searchInput}
            autoCapitalize="none"
          />
          <View style={styles.list}>
            {browseList.map((user) => (
              <MemberCard
                key={user.id}
                user={user}
                inSquad={squadIds.includes(user.id)}
                onToggle={() => toggleSquad(user.id)}
              />
            ))}
            {browseList.length === 0 && search.length > 0 && (
              <Card style={styles.emptyCard}>
                <Text style={styles.emptyBody}>No fighters found for "{search}".</Text>
              </Card>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

function MemberCard({
  user,
  inSquad,
  onToggle,
}: {
  user: LeaderboardRow;
  inSquad: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={[card.wrap, inSquad && card.inSquad]}>
      <View style={card.rankBadge}>
        <Text style={card.rank}>#{user.rank}</Text>
      </View>
      <View style={card.info}>
        <Text style={card.name}>{user.display_name || 'Anonymous'}</Text>
        <Text style={card.meta}>
          LV {user.level} · {user.total_points.toLocaleString()} PTS
        </Text>
      </View>
      <Pressable
        onPress={onToggle}
        style={[card.btn, inSquad && card.btnActive]}
        hitSlop={8}
      >
        <Text style={[card.btnLabel, inSquad && card.btnLabelActive]}>
          {inSquad ? 'REMOVE' : '+ ADD'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: space.xl },
  kicker: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.accent,
    letterSpacing: 1.5,
    marginBottom: space.xs,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 34,
    color: colors.text,
    letterSpacing: -1,
    lineHeight: 36,
  },
  tabRow: {
    flexDirection: 'row',
    gap: space.sm,
    marginBottom: space.xl,
  },
  tabPill: {
    flex: 1,
    paddingVertical: space.sm,
    borderWidth: border.hair,
    borderColor: colors.border,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  tabLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  tabLabelActive: { color: colors.accentText },
  searchInput: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.text,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    marginBottom: space.lg,
  },
  loader: { marginTop: space.xxxl },
  list: { gap: space.md },
  emptyCard: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl },
  emptyIcon: { fontSize: 32, color: colors.textFaint },
  emptyTitle: {
    fontFamily: fonts.mono,
    fontSize: 13,
    letterSpacing: 1.5,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  emptyBody: { fontFamily: fonts.body, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});

const card = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  inSquad: { borderColor: colors.accent },
  rankBadge: {
    width: 36,
    height: 36,
    borderWidth: border.hair,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rank: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textFaint,
    letterSpacing: 0.5,
  },
  info: { flex: 1, gap: space.xs },
  name: {
    fontFamily: fonts.heading,
    fontSize: 15,
    color: colors.text,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textFaint,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  btn: {
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
  },
  btnActive: { borderColor: colors.danger, backgroundColor: 'transparent' },
  btnLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  btnLabelActive: { color: colors.danger },
});
