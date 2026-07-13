import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Svg, { Line, Ellipse, Circle, Defs, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { Text, Kicker, showAlert } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { fetchUserSkills, unlockSkill } from '@/api/skills';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';

// ─── Skill definitions ────────────────────────────────────────────────────────

type SkillStatus = 'mastered' | 'training' | 'unlocked' | 'locked';
type SkillDef = {
  id: string; label: string; abbr: string;
  cat: 'center' | 'push' | 'pull' | 'legs' | 'core';
  t: number; r: number; deg: number;
  defaultStatus: SkillStatus;
  reps: number; target: number; parent: string | null;
  req: string; desc: string; muscle: string;
};

const CW = 530; const CH = 520; const CX = 265; const CY = 260;
const R0 = 90; const R1 = 170; const R2 = 250;
const ACCENT = '#D6FF00'; const PINK = '#FF2D6B';
const MIN_SC = 0.3; const MAX_SC = 3.5;

const SKILLS: SkillDef[] = [
  { id:'center',   label:'Skill Progression', abbr:'◆', cat:'center', t:-1, r:0,   deg:0,   defaultStatus:'mastered', reps:1,  target:1,  parent:null,      req:'Your starting point',     desc:'The root of all movement. Every skill branches from here — pick a category to begin.', muscle:'ALL CATEGORIES' },
  { id:'pushup',   label:'Push-up',           abbr:'PU', cat:'push',   t:0,  r:R0,  deg:270, defaultStatus:'mastered', reps:20, target:20, parent:'center',  req:'Starting skill',           desc:'Foundation of upper body calisthenics. Every push variation starts here.',              muscle:'CHEST · TRICEPS · FRONT DELTS' },
  { id:'wide',     label:'Wide Push-up',      abbr:'WD', cat:'push',   t:1,  r:R1,  deg:249, defaultStatus:'mastered', reps:15, target:15, parent:'pushup',  req:'5 push-ups',               desc:'Wide placement loads outer chest more per rep. Builds width over thickness.',           muscle:'OUTER CHEST · SHOULDERS' },
  { id:'diamond',  label:'Diamond Push-up',   abbr:'DM', cat:'push',   t:1,  r:R1,  deg:270, defaultStatus:'training', reps:8,  target:15, parent:'pushup',  req:'10 push-ups',              desc:'Close-grip targets inner chest and triceps. Essential for overhead pressing.',          muscle:'TRICEPS · INNER CHEST' },
  { id:'archer',   label:'Archer Push-up',    abbr:'AR', cat:'push',   t:1,  r:R1,  deg:291, defaultStatus:'unlocked', reps:0,  target:10, parent:'pushup',  req:'15 push-ups',              desc:'One arm bears the load while the other extends. Direct bridge to one-arm work.',       muscle:'CHEST · ANTERIOR DELT' },
  { id:'dip',      label:'Dip',               abbr:'DP', cat:'push',   t:2,  r:R2,  deg:243, defaultStatus:'unlocked', reps:8,  target:15, parent:'wide',    req:'10 wide push-ups',         desc:'Vertical push with deep tricep stretch. Serious size and strength builder.',           muscle:'TRICEPS · CHEST · SHOULDERS' },
  { id:'pike',     label:'Pike Push-up',      abbr:'PK', cat:'push',   t:2,  r:R2,  deg:267, defaultStatus:'locked',   reps:0,  target:10, parent:'diamond', req:'10 diamond push-ups',      desc:'Hips high, shoulders forward. Prerequisite for handstand pressing.',                  muscle:'SHOULDERS · TRICEPS' },
  { id:'onearm',   label:'One-arm Push-up',   abbr:'1A', cat:'push',   t:2,  r:R2,  deg:293, defaultStatus:'locked',   reps:0,  target:5,  parent:'archer',  req:'10 archer push-ups',       desc:'Full-body tension, one arm. One of the highest milestones in push work.',              muscle:'CHEST · TRICEPS · CORE' },
  { id:'hang',     label:'Dead Hang',         abbr:'HG', cat:'pull',   t:0,  r:R0,  deg:0,   defaultStatus:'mastered', reps:30, target:30, parent:'center',  req:'Starting skill',           desc:'Passive hang builds grip endurance and decompresses the spine after training.',        muscle:'LATS · GRIP · BICEPS' },
  { id:'pullup',   label:'Pull-up',           abbr:'PL', cat:'pull',   t:1,  r:R1,  deg:0,   defaultStatus:'mastered', reps:10, target:10, parent:'hang',    req:'30s dead hang',            desc:'Overhand full range pull. King of back development and relative strength.',            muscle:'LATS · BICEPS · RHOMBOIDS' },
  { id:'chinup',   label:'Chin-up',           abbr:'CH', cat:'pull',   t:1,  r:R1,  deg:341, defaultStatus:'training', reps:6,  target:10, parent:'pullup',  req:'5 pull-ups',               desc:'Supinated grip shifts load to the biceps. Often easier to progress early on.',        muscle:'BICEPS · LATS' },
  { id:'widepull', label:'Wide Pull-up',      abbr:'WP', cat:'pull',   t:1,  r:R1,  deg:19,  defaultStatus:'unlocked', reps:0,  target:10, parent:'pullup',  req:'5 pull-ups',               desc:'Wide grip maximises lat spread. Trains width over thickness.',                         muscle:'LATS · RHOMBOIDS' },
  { id:'muscleup', label:'Muscle-up',         abbr:'MU', cat:'pull',   t:2,  r:R2,  deg:11,  defaultStatus:'locked',   reps:0,  target:3,  parent:'widepull',req:'10 pull-ups',              desc:'Pull transitions to dip above the bar. The pinnacle of pulling calisthenics.',        muscle:'LATS · TRICEPS · FULL BODY' },
  { id:'squat',    label:'Squat',             abbr:'SQ', cat:'legs',   t:0,  r:R0,  deg:90,  defaultStatus:'mastered', reps:30, target:30, parent:'center',  req:'Starting skill',           desc:'Full-depth bodyweight squat. Foundation for all leg strength and single-leg work.',   muscle:'QUADS · GLUTES · HAMSTRINGS' },
  { id:'lunge',    label:'Lunge',             abbr:'LG', cat:'legs',   t:1,  r:R1,  deg:71,  defaultStatus:'mastered', reps:20, target:20, parent:'squat',   req:'20 squats',                desc:'Single-leg step pattern. Exposes imbalances and builds coordination.',                muscle:'QUADS · GLUTES' },
  { id:'bsqt',     label:'Bulgarian Split',   abbr:'BS', cat:'legs',   t:1,  r:R1,  deg:109, defaultStatus:'training', reps:8,  target:15, parent:'lunge',   req:'20 lunges',                desc:'Rear foot elevated. Long range quad and glute load — harder than it looks.',          muscle:'QUADS · GLUTES · STABILIZERS' },
  { id:'pistol',   label:'Pistol Squat',      abbr:'PT', cat:'legs',   t:2,  r:R2,  deg:90,  defaultStatus:'locked',   reps:0,  target:5,  parent:'bsqt',    req:'15 bulgarian splits',      desc:'Single-leg squat to full depth. Elite test of leg control and strength.',             muscle:'QUADS · BALANCE · GLUTES' },
  { id:'plank',    label:'Plank',             abbr:'NK', cat:'core',   t:0,  r:R0,  deg:180, defaultStatus:'mastered', reps:60, target:60, parent:'center',  req:'Starting skill',           desc:'Isometric core contraction. The base every advanced core movement builds on.',        muscle:'CORE · SHOULDERS · GLUTES' },
  { id:'hollow',   label:'Hollow Body Hold',  abbr:'HB', cat:'core',   t:1,  r:R1,  deg:161, defaultStatus:'unlocked', reps:0,  target:30, parent:'plank',   req:'60s plank',                desc:'Posterior pelvic tilt under load. The gymnastic core foundation.',                    muscle:'CORE · HIP FLEXORS' },
  { id:'lsit',     label:'L-sit',             abbr:'LS', cat:'core',   t:1,  r:R1,  deg:199, defaultStatus:'locked',   reps:0,  target:10, parent:'plank',   req:'30s hollow body hold',     desc:'Legs parallel while suspended. Extreme hip flexor and core compression.',             muscle:'HIP FLEXORS · CORE · TRICEPS' },
  { id:'dragon',   label:'Dragon Flag',       abbr:'DR', cat:'core',   t:2,  r:R2,  deg:180, defaultStatus:'locked',   reps:0,  target:5,  parent:'lsit',    req:'10s L-sit',                desc:'Full-body lever. One of the hardest core movements in existence.',                    muscle:'CORE · LATS · HIP FLEXORS' },
];

const SKILL_MAP: Record<string, SkillDef> = {};
SKILLS.forEach(s => { SKILL_MAP[s.id] = s; });

function radialPos(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.round(CX + r * Math.cos(a)), Math.round(CY + r * Math.sin(a))];
}

const NODE_SZ: Record<number, number> = { [-1]: 28, 0: 46, 1: 38, 2: 32 };

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function Skills() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id ?? '';
  const qc = useQueryClient();
  const [selId, setSelId] = useState('center');

  const { data: userSkills = [], isLoading } = useQuery({
    queryKey: ['user_skills', userId],
    queryFn: () => fetchUserSkills(userId),
    enabled: !!userId,
  });

  const unlockMutation = useMutation({
    mutationFn: (skillId: string) => unlockSkill(userId, skillId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['user_skills'] }),
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  const unlockedIds = new Set(userSkills.map(us => us.skill_id));
  const statusOf = (s: SkillDef): SkillStatus =>
    unlockedIds.has(s.id) ? 'mastered' : s.defaultStatus;

  const realSkills  = SKILLS.filter(s => s.id !== 'center');
  const masteredCnt = realSkills.filter(s => statusOf(s) === 'mastered').length;
  const totalPct    = Math.round((masteredCnt / realSkills.length) * 100);

  const sel       = SKILL_MAP[selId] ?? SKILL_MAP['center'];
  const selStatus = statusOf(sel);

  const chain = new Set<string>();
  let c: SkillDef | null = sel;
  while (c) { chain.add(c.id); c = c.parent ? (SKILL_MAP[c.parent] ?? null) : null; }
  const children = new Set(SKILLS.filter(s => s.parent === selId).map(s => s.id));

  const breadcrumb: SkillDef[] = [];
  let b: SkillDef | null = sel;
  while (b) { breadcrumb.unshift(b); b = b.parent ? (SKILL_MAP[b.parent] ?? null) : null; }

  const dSc = selStatus === 'mastered' || selStatus === 'training' ? ACCENT
    : selStatus === 'unlocked' ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.18)';
  const dBc         = selStatus === 'locked' ? 'rgba(255,255,255,0.07)' : dSc;
  const dStatus     = sel.id === 'center' ? 'HUB' : selStatus.toUpperCase();
  const dTier       = sel.t >= 0 ? (['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'][sel.t] ?? '') : '';
  const dIsLocked   = selStatus === 'locked';
  const dHasCta     = selStatus === 'training' || selStatus === 'unlocked';
  const dIsMastered = selStatus === 'mastered' && sel.id !== 'center';
  const canUnlock   = dHasCta && !unlockedIds.has(sel.id);

  if (isLoading) {
    return <View style={s.loadWrap}><ActivityIndicator color={ACCENT} /></View>;
  }

  return (
    <View style={s.root}>
      <View style={[s.navRow, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={s.backText}>← BACK</Text>
        </Pressable>
      </View>
      <View style={s.header}>
        <View>
          <Kicker>TRAINING</Kicker>
          <Text style={s.titleBig}>Skill{'\n'}Tree</Text>
          <Text style={s.headerSub}>{masteredCnt} MASTERED · {realSkills.length} SKILLS</Text>
        </View>
        <View style={s.headerRight}>
          <Text style={s.countBig}>{masteredCnt}</Text>
          <Text style={s.countSub}>/ {realSkills.length}</Text>
        </View>
      </View>

      <View style={s.progressTrack}>
        <View style={[s.progressFill, { width: `${totalPct}%` as any }]} />
      </View>

      {/* MAP — pan + pinch */}
      <PanZoomGraph
        skills={SKILLS}
        statusOf={statusOf}
        selId={selId}
        chain={chain}
        children={children}
        onSelect={setSelId}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={s.breadcrumb} contentContainerStyle={s.breadcrumbInner}>
        {breadcrumb.map((item, i) => (
          <React.Fragment key={item.id}>
            <Text style={[s.bcItem, { color: item.id === selId ? ACCENT : 'rgba(255,255,255,0.2)' }]}>
              {item.label.toUpperCase()}
            </Text>
            {i < breadcrumb.length - 1 && <Text style={s.bcArrow}>›</Text>}
          </React.Fragment>
        ))}
      </ScrollView>

      <View style={[s.detail, { borderTopColor: dBc, paddingBottom: 22 + insets.bottom }]}>
        <View style={s.detailRow}>
          <View style={s.detailLeft}>
            <Text style={s.detailName}>{sel.label.toUpperCase()}</Text>
            <Text style={s.detailMuscle}>{sel.muscle}</Text>
          </View>
          <View style={s.detailRight}>
            <View style={[s.statusBadge, { borderColor: dSc }]}>
              <Text style={[s.statusText, { color: dSc }]}>{dStatus}</Text>
            </View>
            {!!dTier && <Text style={s.tierText}>{dTier}</Text>}
          </View>
        </View>

        <Text style={s.detailDesc}>{sel.desc}</Text>

        {dIsLocked && (
          <Text style={s.reqText}>REQUIRES — <Text style={s.reqVal}>{sel.req}</Text></Text>
        )}

        {dHasCta && (
          <Pressable
            style={s.ctaBtn}
            onPress={() => { if (canUnlock) unlockMutation.mutate(sel.id); }}
          >
            {unlockMutation.isPending
              ? <ActivityIndicator color="#03040A" />
              : <Text style={s.ctaBtnText}>{canUnlock ? 'MARK ACHIEVED ▸' : 'ACHIEVED ▸'}</Text>
            }
          </Pressable>
        )}

        {dIsMastered && (
          <View style={s.masteredBadge}>
            <Text style={s.masteredText}>✓ MASTERED</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Pan + Zoom map ───────────────────────────────────────────────────────────

function PanZoomGraph({
  skills, statusOf, selId, chain, children, onSelect,
}: {
  skills: SkillDef[];
  statusOf: (s: SkillDef) => SkillStatus;
  selId: string;
  chain: Set<string>;
  children: Set<string>;
  onSelect: (id: string) => void;
}) {
  // Transform state
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sc = useSharedValue(1);

  // Saved at gesture start
  const baseTx = useSharedValue(0);
  const baseTy = useSharedValue(0);
  const baseSc = useSharedValue(1);
  const pinchFX = useSharedValue(0);
  const pinchFY = useSharedValue(0);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (tx.value === 0 && ty.value === 0) {
      tx.value = width / 2 - CX;
      ty.value = height / 2 - CY;
      baseTx.value = tx.value;
      baseTy.value = ty.value;
    }
  }, []);

  // ── Gestures ──────────────────────────────────────────────────────────────
  // minDistance(8): taps shorter than 8 px never activate the pan, so
  // Pressable nodes underneath still receive the touch normally.

  const pan = Gesture.Pan()
    .minDistance(8)
    .onBegin(() => {
      baseTx.value = tx.value;
      baseTy.value = ty.value;
    })
    .onUpdate((e) => {
      tx.value = baseTx.value + e.translationX;
      ty.value = baseTy.value + e.translationY;
    });

  const pinch = Gesture.Pinch()
    .onBegin((e) => {
      baseSc.value = sc.value;
      baseTx.value = tx.value;
      baseTy.value = ty.value;
      pinchFX.value = e.focalX;
      pinchFY.value = e.focalY;
    })
    .onUpdate((e) => {
      const ns = Math.max(MIN_SC, Math.min(MAX_SC, baseSc.value * e.scale));
      const ratio = ns / baseSc.value;
      sc.value = ns;
      tx.value = pinchFX.value - (pinchFX.value - CW / 2 - baseTx.value) * ratio - CW / 2;
      ty.value = pinchFY.value - (pinchFY.value - CH / 2 - baseTy.value) * ratio - CH / 2;
    });

  const composed = Gesture.Simultaneous(pan, pinch);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: sc.value },
    ],
  }));

  // ── SVG edges ─────────────────────────────────────────────────────────────

  const edges = useMemo(() =>
    skills.filter(s => s.parent).map(s => {
      const p = SKILL_MAP[s.parent!];
      if (!p) return null;
      const [x1, y1] = radialPos(p.r, p.deg);
      const [x2, y2] = radialPos(s.r, s.deg);
      const onC    = chain.has(s.id) && chain.has(p.id);
      const pM     = statusOf(p) === 'mastered';
      const toNext = p.id === selId;
      return {
        key: `e-${s.id}`, x1, y1, x2, y2,
        color: toNext ? ACCENT : onC ? PINK : pM ? 'rgba(214,255,0,0.38)' : 'rgba(255,255,255,0.06)',
        w: toNext ? 2.5 : onC ? 2 : pM ? 1.5 : 1,
        op: statusOf(s) === 'locked' && !onC && !toNext ? 0.35 : 1,
      };
    }).filter(Boolean),
  [skills, selId, chain, statusOf]);

  // ── Node render data ──────────────────────────────────────────────────────

  const nodes = useMemo(() =>
    skills.map(s => {
      const [cx, cy] = radialPos(s.r, s.deg);
      const isSel  = s.id === selId;
      const isNext = children.has(s.id);
      const onC    = chain.has(s.id);
      const sz     = NODE_SZ[s.t] ?? 32;
      const st     = statusOf(s);
      const m = st === 'mastered', tr = st === 'training', ul = st === 'unlocked';
      const bg          = isSel && m ? '#04050A' : m ? ACCENT : 'rgba(4,5,10,0.96)';
      const borderColor = isSel ? '#FFFFFF' : m ? 'transparent' : isNext ? 'rgba(214,255,0,0.65)' : tr ? ACCENT : ul ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.08)';
      const borderW     = isSel ? 2.5 : m ? 0 : (isNext || tr) ? 2 : ul ? 1.5 : 1;
      const fg          = isSel && m ? ACCENT : m ? '#03040A' : (isNext || tr) ? ACCENT : isSel ? 'rgba(255,255,255,0.75)' : ul ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.18)';
      const fs          = m ? (sz >= 46 ? 14 : sz >= 38 ? 12 : 10) : isNext ? 10 : 8;
      const opacity     = isSel ? 1 : st === 'locked' && !onC && !isNext ? 0.25 : 1;
      return { s, cx, cy, sz, isSel, bg, borderColor, borderW, fg, fs, opacity };
    }),
  [skills, selId, chain, children, statusOf]);

  return (
    <GestureDetector gesture={composed}>
      <View style={nd.viewport} onLayout={onLayout}>
        <Animated.View style={[{ width: CW, height: CH }, animStyle]}>
          <Svg style={StyleSheet.absoluteFill} width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`}>
            <Defs>
              <RadialGradient id="atmo" cx="50%" cy="50%" r="50%">
                <Stop offset="0%"   stopColor="#0D1E04" stopOpacity="0.55" />
                <Stop offset="55%"  stopColor="#060A0B" stopOpacity="0.18" />
                <Stop offset="100%" stopColor="#04050A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Ellipse cx={CX} cy={CY} rx={260} ry={250} fill="url(#atmo)" />
            <Line x1={CX} y1={0}  x2={CX} y2={CH} stroke="rgba(255,255,255,0.022)" strokeWidth={1} />
            <Line x1={0}  y1={CY} x2={CW} y2={CY} stroke="rgba(255,255,255,0.022)" strokeWidth={1} />
            <Circle cx={CX} cy={CY} r={R0} fill="none" stroke="rgba(255,255,255,0.05)"  strokeWidth={1} strokeDasharray="3,18" />
            <Circle cx={CX} cy={CY} r={R1} fill="none" stroke="rgba(255,255,255,0.034)" strokeWidth={1} strokeDasharray="3,18" />
            <Circle cx={CX} cy={CY} r={R2} fill="none" stroke="rgba(255,255,255,0.02)"  strokeWidth={1} strokeDasharray="3,18" />
            <SvgText x={CX}    y={14}    textAnchor="middle" fontSize={9} fill="rgba(214,255,0,0.3)"    fontFamily="SpaceMono_400Regular" fontWeight="700" letterSpacing={5}>PUSH</SvgText>
            <SvgText x={CW-6}  y={CY+4}  textAnchor="end"    fontSize={9} fill="rgba(255,255,255,0.14)" fontFamily="SpaceMono_400Regular" fontWeight="700" letterSpacing={4}>PULL</SvgText>
            <SvgText x={CX}    y={CH-4}  textAnchor="middle" fontSize={9} fill="rgba(255,155,50,0.26)"  fontFamily="SpaceMono_400Regular" fontWeight="700" letterSpacing={5}>LEGS</SvgText>
            <SvgText x={6}     y={CY+4}  textAnchor="start"  fontSize={9} fill="rgba(175,130,255,0.22)" fontFamily="SpaceMono_400Regular" fontWeight="700" letterSpacing={4}>CORE</SvgText>
            {edges.map(e => e && (
              <Line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
                stroke={e.color} strokeWidth={e.w} strokeLinecap="round" opacity={e.op} />
            ))}
          </Svg>

          {nodes.map(({ s, cx, cy, sz, isSel, bg, borderColor, borderW, fg, fs, opacity }) => (
            <Pressable
              key={s.id}
              onPress={() => onSelect(s.id)}
              hitSlop={12}
              style={[
                nd.diamond,
                {
                  left: cx - sz / 2,
                  top:  cy - sz / 2,
                  width: sz, height: sz,
                  opacity,
                },
              ]}
            >
              <View style={[
                nd.inner,
                {
                  backgroundColor: bg,
                  borderColor, borderWidth: borderW,
                  shadowColor:   isSel ? '#FFFFFF' : ACCENT,
                  shadowOpacity: isSel ? 0.9 : bg === ACCENT ? 0.65 : 0,
                  shadowRadius:  isSel ? 16 : 6,
                  elevation:     isSel ? 12 : bg === ACCENT ? 4 : 0,
                },
              ]}>
                <View style={nd.labelWrap}>
                  <Text style={[nd.label, { color: fg, fontSize: fs }]}>{s.abbr}</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:     { flex: 1, backgroundColor: '#04050A' },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#04050A' },

  navRow:   { paddingHorizontal: 24, paddingBottom: 8 },
  backText: { fontFamily: 'SpaceMono_400Regular', fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.25)' },

  header:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 24 },
  titleBig:   { fontWeight: '700', fontSize: 30, textTransform: 'uppercase', letterSpacing: -1.5, lineHeight: 32, color: '#F4F4F4' },
  headerSub:  { fontFamily: 'SpaceMono_400Regular', fontSize: 9, color: 'rgba(255,255,255,0.16)', marginTop: 8, letterSpacing: 1 },
  headerRight:{ alignItems: 'flex-end', paddingBottom: 2 },
  countBig:   { fontFamily: 'SpaceMono_400Regular', fontSize: 34, fontWeight: '700', color: ACCENT, lineHeight: 36 },
  countSub:   { fontFamily: 'SpaceMono_400Regular', fontSize: 8, color: 'rgba(255,255,255,0.16)', letterSpacing: 1 },

  progressTrack: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginHorizontal: 24, marginTop: 12 },
  progressFill:  { position: 'absolute', left: 0, top: -1, height: 3, backgroundColor: ACCENT },

  breadcrumb:      { flexGrow: 0, paddingHorizontal: 24, paddingVertical: 10 },
  breadcrumbInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bcItem:  { fontFamily: 'SpaceMono_400Regular', fontSize: 9, letterSpacing: 0.5, textTransform: 'uppercase' },
  bcArrow: { fontFamily: 'SpaceMono_400Regular', fontSize: 9, color: 'rgba(255,255,255,0.1)' },

  detail:      { paddingHorizontal: 24, paddingTop: 14, borderTopWidth: 2 },
  detailRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  detailLeft:  { flex: 1, minWidth: 0 },
  detailName:  { fontWeight: '700', fontSize: 22, textTransform: 'uppercase', letterSpacing: -1, lineHeight: 24, color: '#F4F4F4' },
  detailMuscle:{ fontFamily: 'SpaceMono_400Regular', fontSize: 9, color: 'rgba(255,255,255,0.2)', marginTop: 7, letterSpacing: 1.2 },
  detailRight: { alignItems: 'flex-end', gap: 5, marginLeft: 14, paddingTop: 2 },
  statusBadge: { borderWidth: 1, paddingHorizontal: 9, paddingVertical: 4 },
  statusText:  { fontFamily: 'SpaceMono_400Regular', fontSize: 9, letterSpacing: 1 },
  tierText:    { fontFamily: 'SpaceMono_400Regular', fontSize: 7, color: 'rgba(255,255,255,0.14)', letterSpacing: 2 },
  detailDesc:  { fontSize: 13, color: 'rgba(255,255,255,0.32)', lineHeight: 21, marginBottom: 11 },

  reqText: { fontFamily: 'SpaceMono_400Regular', fontSize: 9, color: 'rgba(255,255,255,0.18)', paddingVertical: 7, letterSpacing: 0.3 },
  reqVal:  { color: 'rgba(255,255,255,0.32)' },

  ctaBtn:     { marginTop: 12, backgroundColor: ACCENT, paddingVertical: 14, alignItems: 'center' },
  ctaBtnText: { fontWeight: '700', fontSize: 12, textTransform: 'uppercase', color: '#03040A', letterSpacing: 2.5 },

  masteredBadge: { marginTop: 12, paddingVertical: 13, borderWidth: 1, borderColor: 'rgba(214,255,0,0.18)', backgroundColor: 'rgba(214,255,0,0.04)', alignItems: 'center' },
  masteredText:  { fontFamily: 'SpaceMono_400Regular', fontSize: 10, color: ACCENT, letterSpacing: 3 },
});

const nd = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', backgroundColor: '#04050A' },
  diamond:   { position: 'absolute', transform: [{ rotate: '45deg' }], zIndex: 2 },
  inner:     { flex: 1, alignItems: 'center', justifyContent: 'center' },
  labelWrap: { transform: [{ rotate: '-45deg' }], alignItems: 'center', justifyContent: 'center' },
  label:     {
    fontFamily: 'SpaceMono_400Regular', fontWeight: '700',
    textAlign: 'center', lineHeight: 12, letterSpacing: -0.5,
  },
});
