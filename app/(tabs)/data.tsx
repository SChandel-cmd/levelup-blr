import React, { useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
  ScrollView as HScroll,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Svg, { Polyline, Line, Text as SvgText, Circle } from 'react-native-svg';
import { Screen, Text, Kicker, Card, StatBlock } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { fetchRecentSets } from '@/api/sessions';
import { fetchCheckinHistory } from '@/api/parameters';
import { colors, space, border, fonts } from '@/theme';

type Tab = 'strength' | 'volume' | 'params';
type Range = '30d' | '90d' | 'all';

const MUSCLE_COLORS: Record<string, string> = {
  chest:      '#FF4D4D',
  back:       '#4DA6FF',
  quads:      '#D6FF00',
  triceps:    '#FF9A00',
  shoulders:  '#C65AFF',
  hamstrings: '#00FFB3',
  abs:        '#FF6B9D',
  biceps:     '#FFD700',
  calves:     '#7FFF00',
  glutes:     '#FF8C00',
};

function brzyckiOneRM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  const d = 1.0278 - 0.0278 * reps;
  return d > 0 ? weight / d : weight;
}

export default function Data() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id ?? '';
  const [tab, setTab] = useState<Tab>('strength');
  const [range, setRange] = useState<Range>('30d');
  const { width: screenW } = useWindowDimensions();

  const days = range === '30d' ? 30 : range === '90d' ? 90 : 3650;
  // chart width = screen - screen padding - card padding - card border
  const chartW = screenW - space.xl * 2 - space.lg * 2 - 2;

  const { data: sets = [], isLoading: setsLoading } = useQuery({
    queryKey: ['sets', userId, days],
    queryFn: () => fetchRecentSets(userId, days),
    enabled: !!userId,
  });

  const { data: checkins = [], isLoading: checkinsLoading } = useQuery({
    queryKey: ['checkins', userId],
    queryFn: () => fetchCheckinHistory(userId, 500),
    enabled: !!userId,
  });

  // ── Exercise frequency (top 6) ───────────────────────────────────────────
  const exerciseFreq = useMemo(() => {
    const freq: Record<string, { name: string; count: number }> = {};
    for (const s of sets) {
      if (!s.exercise_id) continue;
      if (!freq[s.exercise_id]) freq[s.exercise_id] = { name: s.exercise_name || s.exercise_id, count: 0 };
      freq[s.exercise_id].count++;
    }
    return Object.entries(freq)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6)
      .map(([id, v]) => ({ id, ...v }));
  }, [sets]);

  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);
  const activeExercise = selectedExercise ?? exerciseFreq[0]?.id ?? null;

  // ── Strength: best estimated 1RM per session date ─────────────────────────
  const strengthSeries = useMemo(() => {
    if (!activeExercise) return [];
    const byDate: Record<string, number> = {};
    for (const s of sets) {
      if (s.exercise_id !== activeExercise) continue;
      const date = s.started_at?.split('T')[0];
      if (!date) continue;
      const orm = brzyckiOneRM(s.weight_kg ?? 0, s.reps ?? 0);
      if (orm > (byDate[date] ?? 0)) byDate[date] = orm;
    }
    return Object.entries(byDate)
      .map(([d, y]) => ({ x: new Date(d).getTime(), y }))
      .sort((a, b) => a.x - b.x);
  }, [sets, activeExercise]);

  const allTimePB = strengthSeries.length > 0 ? Math.max(...strengthSeries.map((p) => p.y)) : null;

  // ── Volume: daily kg moved ────────────────────────────────────────────────
  const volumeSeries = useMemo(() => {
    const byDay: Record<string, number> = {};
    for (const s of sets) {
      const day = s.started_at?.split('T')[0];
      if (!day) continue;
      byDay[day] = (byDay[day] ?? 0) + (s.reps ?? 0) * (s.weight_kg ?? 1);
    }
    return Object.entries(byDay)
      .map(([d, y]) => ({ x: new Date(d).getTime(), y }))
      .sort((a, b) => a.x - b.x);
  }, [sets]);

  // ── Muscle groups: weekly set counts ─────────────────────────────────────
  const muscleTimeSeries = useMemo(() => {
    const byWeekMuscle: Record<string, Record<string, number>> = {};
    for (const s of sets) {
      if (!s.muscle_group || !s.started_at) continue;
      const d = new Date(s.started_at);
      if (isNaN(d.getTime())) continue;
      const dow = d.getDay();
      const mon = new Date(d);
      mon.setDate(d.getDate() - ((dow + 6) % 7));
      const wk = mon.toISOString().split('T')[0];
      if (!byWeekMuscle[wk]) byWeekMuscle[wk] = {};
      byWeekMuscle[wk][s.muscle_group] = (byWeekMuscle[wk][s.muscle_group] ?? 0) + 1;
    }
    const muscles = [...new Set(sets.map((s) => s.muscle_group).filter(Boolean) as string[])];
    const weeks = Object.keys(byWeekMuscle).sort();
    return muscles
      .map((mg) => ({
        label: mg,
        color: MUSCLE_COLORS[mg] ?? colors.textFaint,
        data: weeks.map((w) => ({ x: new Date(w).getTime(), y: byWeekMuscle[w][mg] ?? 0 })),
      }))
      .filter((s) => s.data.some((p) => p.y > 0));
  }, [sets]);

  // ── Checkins grouped by parameter ────────────────────────────────────────
  const checkinByParam = useMemo(() => {
    const grouped: Record<string, { x: number; y: number }[]> = {};
    for (const c of checkins as any[]) {
      const name = c.parameter?.name ?? 'Unknown';
      const pt = { x: new Date(c.recorded_at).getTime(), y: c.value ?? 0 };
      if (!grouped[name]) grouped[name] = [];
      grouped[name].push(pt);
    }
    for (const k of Object.keys(grouped)) grouped[k].sort((a, b) => a.x - b.x);
    return grouped;
  }, [checkins]);

  // ── Summary stats ────────────────────────────────────────────────────────
  const totalSets = sets.length;
  const totalVolume = sets.reduce((s, r) => s + (r.reps ?? 0) * (r.weight_kg ?? 1), 0);
  const uniqueExercises = new Set(sets.map((s) => s.exercise_id)).size;
  const isLoading = setsLoading || checkinsLoading;

  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={s.backBtn}>
        <Text style={s.backText}>← BACK</Text>
      </Pressable>
      <Kicker>Analytics</Kicker>
      <Text variant="h1" style={s.title}>DATA</Text>

      {/* Range picker */}
      <View style={s.rangePicker}>
        {(['30d', '90d', 'all'] as Range[]).map((r) => (
          <Pressable key={r} onPress={() => setRange(r)} style={[s.rangeBtn, range === r && s.rangeBtnActive]}>
            <Text variant="label" color={range === r ? colors.accentText : colors.textFaint}>
              {r === 'all' ? 'ALL TIME' : r.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={s.loader} />
      ) : (
        <>
          {/* Summary */}
          <View style={s.statsRow}>
            <StatBlock label="SETS" value={totalSets} accent />
            <View style={s.vline} />
            <StatBlock
              label="VOLUME"
              value={totalVolume >= 1000 ? `${(totalVolume / 1000).toFixed(1)}t` : `${Math.round(totalVolume)}kg`}
            />
            <View style={s.vline} />
            <StatBlock label="EXERCISES" value={uniqueExercises} />
          </View>

          {/* Tab bar */}
          <View style={s.tabRow}>
            {([['strength', 'STRENGTH'], ['volume', 'VOLUME'], ['params', 'PARAMS']] as [Tab, string][]).map(([t, label], i) => (
              <Pressable
                key={t}
                onPress={() => setTab(t)}
                style={[s.tabBtn, tab === t && s.tabBtnActive, i < 2 && s.tabBtnBorder]}
              >
                <Text variant="label" color={tab === t ? colors.accent : colors.textFaint}>{label}</Text>
              </Pressable>
            ))}
          </View>

          {/* ── STRENGTH ────────────────────────────────────────────── */}
          {tab === 'strength' && (
            exerciseFreq.length === 0 ? (
              <Card><Text variant="body" color={colors.textMuted}>No sets logged yet.</Text></Card>
            ) : (
              <>
                <HScroll horizontal showsHorizontalScrollIndicator={false} style={s.chipsScroll}>
                  <View style={s.chips}>
                    {exerciseFreq.map((ex) => (
                      <Pressable
                        key={ex.id}
                        onPress={() => setSelectedExercise(ex.id)}
                        style={[s.chip, activeExercise === ex.id && s.chipActive]}
                      >
                        <Text variant="label" color={activeExercise === ex.id ? colors.accentText : colors.textFaint}>
                          {ex.name.toUpperCase()}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </HScroll>

                {allTimePB !== null && (
                  <View style={s.pbRow}>
                    <View>
                      <Text variant="label" color={colors.textFaint}>PERSONAL BEST</Text>
                      <Text variant="stat" color={colors.accent}>{allTimePB.toFixed(1)}kg</Text>
                    </View>
                    <Text variant="label" color={colors.textFaint}>
                      {strengthSeries.length} SESSION{strengthSeries.length !== 1 ? 'S' : ''}
                    </Text>
                  </View>
                )}

                <Card style={s.chartCard}>
                  <Text variant="label" color={colors.textFaint} style={s.chartTitle}>
                    ESTIMATED 1RM OVER TIME
                  </Text>
                  {strengthSeries.length > 1 ? (
                    <LineChart
                      data={strengthSeries}
                      color={colors.accent}
                      width={chartW}
                      height={140}
                      showDots
                      showYLabels
                    />
                  ) : strengthSeries.length === 1 ? (
                    <View style={s.singlePoint}>
                      <Text variant="stat" color={colors.accent}>{strengthSeries[0].y.toFixed(1)}kg</Text>
                      <Text variant="label" color={colors.textFaint}>FIRST SESSION — KEEP GOING</Text>
                    </View>
                  ) : (
                    <EmptyChart label="No sets for this exercise in range" />
                  )}
                </Card>
              </>
            )
          )}

          {/* ── VOLUME ──────────────────────────────────────────────── */}
          {tab === 'volume' && (
            <>
              <Card style={s.chartCard}>
                <Text variant="label" color={colors.textFaint} style={s.chartTitle}>DAILY VOLUME (KG)</Text>
                {volumeSeries.length > 1 ? (
                  <LineChart data={volumeSeries} color={colors.accent} width={chartW} height={120} showYLabels />
                ) : (
                  <EmptyChart label="No workout data in range" />
                )}
              </Card>

              <Card style={s.chartCard}>
                <Text variant="label" color={colors.textFaint} style={s.chartTitle}>MUSCLE GROUPS · WEEKLY SETS</Text>
                {muscleTimeSeries.length > 0 && muscleTimeSeries.some((ms) => ms.data.length > 1) ? (
                  <>
                    <MultiLineChart series={muscleTimeSeries} width={chartW} height={140} />
                    <View style={s.legend}>
                      {muscleTimeSeries.map((ms) => (
                        <View key={ms.label} style={s.legendItem}>
                          <View style={[s.legendDot, { backgroundColor: ms.color }]} />
                          <Text variant="label" color={colors.textFaint} style={s.legendText}>
                            {ms.label.toUpperCase()}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <EmptyChart label="Log more sessions to see trends" />
                )}
              </Card>
            </>
          )}

          {/* ── PARAMS ──────────────────────────────────────────────── */}
          {tab === 'params' && (
            Object.keys(checkinByParam).length === 0 ? (
              <Card>
                <Text variant="body" color={colors.textMuted}>
                  No check-in data yet. Answer parameters before each workout to track trends here.
                </Text>
              </Card>
            ) : (
              Object.entries(checkinByParam).map(([name, pts]) => {
                const aligned = alignByDate(pts, volumeSeries);
                return (
                  <Card key={name} style={s.chartCard}>
                    <Text variant="label" color={colors.textFaint} style={s.chartTitle}>
                      {name.toUpperCase()}
                    </Text>
                    {pts.length > 1 ? (
                      <LineChart
                        data={pts}
                        color={colors.textMuted}
                        width={chartW}
                        height={100}
                        showYLabels
                        showDots
                      />
                    ) : (
                      <EmptyChart label="Not enough data" />
                    )}
                    {aligned.a.length > 2 && (
                      <View style={s.correlWrap}>
                        <Text variant="label" color={colors.textFaint} style={s.correlTitle}>
                          VS TRAINING VOLUME (NORMALIZED)
                        </Text>
                        <CorrelationChart
                          seriesA={aligned.a}
                          seriesB={aligned.b}
                          colorA={colors.textMuted}
                          colorB={colors.accent}
                          width={chartW}
                          height={64}
                        />
                        <View style={s.legend}>
                          <View style={s.legendItem}>
                            <View style={[s.legendDot, { backgroundColor: colors.textMuted }]} />
                            <Text variant="label" color={colors.textFaint} style={s.legendText}>{name.toUpperCase()}</Text>
                          </View>
                          <View style={s.legendItem}>
                            <View style={[s.legendDot, { backgroundColor: colors.accent }]} />
                            <Text variant="label" color={colors.textFaint} style={s.legendText}>VOLUME ···</Text>
                          </View>
                        </View>
                      </View>
                    )}
                  </Card>
                );
              })
            )
          )}
        </>
      )}
    </Screen>
  );
}

// ─── Chart components ─────────────────────────────────────────────────────────

function LineChart({
  data,
  color,
  width,
  height = 100,
  showDots = false,
  showYLabels = false,
}: {
  data: { x: number; y: number }[];
  color: string;
  width: number;
  height?: number;
  showDots?: boolean;
  showYLabels?: boolean;
}) {
  if (data.length < 2) return <EmptyChart label="Not enough data" />;
  const PL = showYLabels ? 38 : 4;
  const PR = 4;
  const PT = 6;
  const PB = 18;
  const W = Math.max(width, 100);
  const H = height;

  const xs = data.map((d) => d.x);
  const ys = data.map((d) => d.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;

  const sx = (x: number) => PL + ((x - minX) / rangeX) * (W - PL - PR);
  const sy = (y: number) => H - PB - ((y - minY) / rangeY) * (H - PT - PB);

  const pts = data.map((d) => `${sx(d.x)},${sy(d.y)}`).join(' ');
  const lastX = sx(xs[xs.length - 1]);
  const lastY = sy(ys[ys.length - 1]);

  const fmtY = (v: number) => v >= 10000 ? `${(v / 1000).toFixed(0)}k` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`;
  const fmtDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  return (
    <Svg width={W} height={H}>
      {/* Dashed midline */}
      <Line
        x1={PL} y1={PT + (H - PT - PB) / 2}
        x2={W - PR} y2={PT + (H - PT - PB) / 2}
        stroke={colors.border} strokeWidth={1} strokeDasharray="3,4"
      />
      {/* Baseline */}
      <Line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke={colors.border} strokeWidth={1} />
      {/* Y labels */}
      {showYLabels && (
        <>
          <SvgText x={PL - 4} y={H - PB} fill={colors.textFaint} fontSize={9} fontFamily={fonts.mono} textAnchor="end" dy="3">
            {fmtY(minY)}
          </SvgText>
          <SvgText x={PL - 4} y={PT} fill={colors.textFaint} fontSize={9} fontFamily={fonts.mono} textAnchor="end" dy="3">
            {fmtY(maxY)}
          </SvgText>
        </>
      )}
      {/* X date labels */}
      <SvgText x={PL} y={H - 2} fill={colors.textFaint} fontSize={8} fontFamily={fonts.mono} textAnchor="middle">
        {fmtDate(xs[0])}
      </SvgText>
      <SvgText x={W - PR} y={H - 2} fill={colors.textFaint} fontSize={8} fontFamily={fonts.mono} textAnchor="middle">
        {fmtDate(xs[xs.length - 1])}
      </SvgText>
      {/* Line */}
      <Polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {/* Dots */}
      {showDots
        ? data.map((d, i) => <Circle key={i} cx={sx(d.x)} cy={sy(d.y)} r={3} fill={color} />)
        : <Circle cx={lastX} cy={lastY} r={3} fill={color} />
      }
    </Svg>
  );
}

function MultiLineChart({
  series,
  width,
  height = 120,
}: {
  series: { label: string; color: string; data: { x: number; y: number }[] }[];
  width: number;
  height?: number;
}) {
  const PL = 4, PR = 4, PT = 6, PB = 18;
  const W = Math.max(width, 100);
  const H = height;

  const allPts = series.flatMap((s) => s.data);
  if (!allPts.length) return <EmptyChart label="No data" />;

  const allX = allPts.map((p) => p.x);
  const allY = allPts.map((p) => p.y);
  const minX = Math.min(...allX), maxX = Math.max(...allX);
  const maxY = Math.max(...allY) || 1;
  const rangeX = maxX - minX || 1;

  const sx = (x: number) => PL + ((x - minX) / rangeX) * (W - PL - PR);
  const sy = (y: number) => H - PB - (y / maxY) * (H - PT - PB);

  const fmtDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  return (
    <Svg width={W} height={H}>
      <Line x1={PL} y1={H - PB} x2={W - PR} y2={H - PB} stroke={colors.border} strokeWidth={1} />
      <SvgText x={PL} y={H - 2} fill={colors.textFaint} fontSize={8} fontFamily={fonts.mono} textAnchor="middle">
        {fmtDate(minX)}
      </SvgText>
      <SvgText x={W - PR} y={H - 2} fill={colors.textFaint} fontSize={8} fontFamily={fonts.mono} textAnchor="middle">
        {fmtDate(maxX)}
      </SvgText>
      {series.map((ms) => {
        if (ms.data.length < 2) return null;
        const pts = ms.data.map((d) => `${sx(d.x)},${sy(d.y)}`).join(' ');
        const last = ms.data[ms.data.length - 1];
        return (
          <React.Fragment key={ms.label}>
            <Polyline points={pts} fill="none" stroke={ms.color} strokeWidth={1.5} strokeLinejoin="round" />
            <Circle cx={sx(last.x)} cy={sy(last.y)} r={2.5} fill={ms.color} />
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

function CorrelationChart({
  seriesA,
  seriesB,
  colorA,
  colorB,
  width,
  height = 64,
}: {
  seriesA: { x: number; y: number }[];
  seriesB: { x: number; y: number }[];
  colorA: string;
  colorB: string;
  width: number;
  height?: number;
}) {
  const PAD = 6;
  const W = Math.max(width, 100);
  const H = height;

  const norm = (pts: { x: number; y: number }[]) => {
    const ys = pts.map((p) => p.y);
    const min = Math.min(...ys), max = Math.max(...ys);
    const range = max - min || 1;
    return pts.map((p) => ({ x: p.x, y: (p.y - min) / range }));
  };

  const allX = [...seriesA, ...seriesB].map((p) => p.x);
  const minX = Math.min(...allX), maxX = Math.max(...allX);
  const rangeX = maxX - minX || 1;

  const sx = (x: number) => PAD + ((x - minX) / rangeX) * (W - PAD * 2);
  const sy = (y: number) => PAD + (1 - y) * (H - PAD * 2);

  const nA = norm(seriesA);
  const nB = norm(seriesB);
  const ptsA = nA.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ');
  const ptsB = nB.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ');

  return (
    <Svg width={W} height={H}>
      <Line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke={colors.border} strokeWidth={1} />
      {nA.length > 1 && (
        <Polyline points={ptsA} fill="none" stroke={colorA} strokeWidth={1.5} strokeOpacity={0.8} />
      )}
      {nB.length > 1 && (
        <Polyline points={ptsB} fill="none" stroke={colorB} strokeWidth={1.5} strokeOpacity={0.8} strokeDasharray="5,3" />
      )}
    </Svg>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <View style={ec.wrap}>
      <Text variant="label" color={colors.textFaint}>{label}</Text>
    </View>
  );
}

// ─── Data helpers ─────────────────────────────────────────────────────────────

function alignByDate(
  paramPts: { x: number; y: number }[],
  volumePts: { x: number; y: number }[],
): { a: { x: number; y: number }[]; b: { x: number; y: number }[] } {
  const volByDay: Record<string, number> = {};
  for (const p of volumePts) {
    const day = new Date(p.x).toISOString().split('T')[0];
    volByDay[day] = (volByDay[day] ?? 0) + p.y;
  }

  const aligned: { x: number; pA: number; pB: number }[] = [];
  for (const p of paramPts) {
    const day = new Date(p.x).toISOString().split('T')[0];
    const prev = offsetDay(day, -1);
    const next = offsetDay(day, +1);
    const vol = volByDay[day] ?? volByDay[prev] ?? volByDay[next] ?? null;
    if (vol !== null) aligned.push({ x: p.x, pA: p.y, pB: vol });
  }

  return {
    a: aligned.map(({ x, pA }) => ({ x, y: pA })),
    b: aligned.map(({ x, pB }) => ({ x, y: pB })),
  };
}

function offsetDay(dateStr: string, offset: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + offset);
  return d.toISOString().split('T')[0];
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  backBtn: { marginBottom: space.lg },
  backText: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  title: { marginBottom: space.xl },
  rangePicker: { flexDirection: 'row', gap: space.sm, marginBottom: space.xl },
  rangeBtn: {
    flex: 1,
    paddingVertical: space.sm,
    borderWidth: border.hair,
    borderColor: colors.border,
    alignItems: 'center',
  },
  rangeBtnActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: space.xl, marginBottom: space.xl },
  vline: { width: 1, height: 40, backgroundColor: colors.border },
  loader: { marginTop: space.xxxl },
  tabRow: {
    flexDirection: 'row',
    borderWidth: border.hair,
    borderColor: colors.border,
    marginBottom: space.xl,
  },
  tabBtn: { flex: 1, paddingVertical: space.sm, alignItems: 'center' },
  tabBtnBorder: { borderRightWidth: border.hair, borderRightColor: colors.border },
  tabBtnActive: { backgroundColor: colors.accentDim },
  chipsScroll: { marginBottom: space.lg },
  chips: { flexDirection: 'row', gap: space.sm, paddingVertical: space.xs },
  chip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderWidth: border.hair,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  pbRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: space.lg,
  },
  chartCard: { gap: space.md, marginBottom: space.lg },
  chartTitle: { marginBottom: space.xs },
  singlePoint: { alignItems: 'center', paddingVertical: space.xl, gap: space.sm },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 9 },
  correlWrap: {
    marginTop: space.md,
    borderTopWidth: border.hair,
    borderTopColor: colors.border,
    paddingTop: space.md,
    gap: space.sm,
  },
  correlTitle: { fontSize: 9 },
});

const ec = StyleSheet.create({
  wrap: {
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: border.hair,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
});
