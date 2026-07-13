import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, StyleSheet, ScrollView, Pressable, Animated, Easing,
  useWindowDimensions,
} from 'react-native';
import Svg, { Rect, Line } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, showAlert } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { updateProfile } from '@/api/profiles';
import { useMutation } from '@tanstack/react-query';
import { fonts } from '@/theme';

// ── Colors ────────────────────────────────────────────────────────────────────

const AC  = '#D6FF00';
const AC2 = '#FF2D6B';
const BG  = '#0A0A0A';
const SF2 = '#1C1C1C';
const LN  = '#2C2C2C';
const TX  = '#F4F4F4';
const MUT = '#7C7C7C';
const K   = '#070709';

// ── Types ─────────────────────────────────────────────────────────────────────

type AvConfig = {
  hoodie:    string;
  pants:     string;
  shoes:     string;
  headgear:  string;
  mask:      string;
  accessory: string;
  skin:      string;
  face:      string;
  title:     string;
};

type CatItem = {
  id: string; color: string; trim?: string; hi?: boolean;
  cost: number; req?: string; glyph?: string; label?: string;
};

// ── Catalog ───────────────────────────────────────────────────────────────────

const CAT: Record<string, CatItem[]> = {
  hoodie: [
    { id:'void',    color:'#6B4DE6', trim:'#D6FF00', cost:0 },
    { id:'acid',    color:'#C6F000', trim:'#101010', cost:150 },
    { id:'crimson', color:'#E4324F', trim:'#FF9DB0', cost:150 },
    { id:'ice',     color:'#4CC7E4', trim:'#EAFFFF', cost:200 },
    { id:'mono',    color:'#E8E8EC', trim:'#111111', cost:200 },
    { id:'ember',   color:'#FF6A2F', trim:'#FFD27A', cost:0, req:'Beat 25 PRs' },
  ],
  pants: [
    { id:'cargo',  color:'#3B4A3A', cost:0 },
    { id:'black',  color:'#26262B', cost:0 },
    { id:'ash',    color:'#6B6B72', cost:150 },
    { id:'toxic',  color:'#8A9E14', cost:150 },
    { id:'chrome', color:'#9AA6B2', cost:250 },
    { id:'camo',   color:'#5A6348', cost:0, req:'Reach Lv.5' },
  ],
  shoes: [
    { id:'hitop',  color:'#E8E8EC', hi:true, cost:0 },
    { id:'low',    color:'#26262B', cost:0 },
    { id:'neon',   color:'#D6FF00', hi:true, cost:150 },
    { id:'blood',  color:'#E4324F', cost:150 },
    { id:'chrome', color:'#AEB6C0', cost:250 },
    { id:'gold',   color:'#F6C63C', hi:true, cost:0, req:'Win a league' },
  ],
  headgear: [
    { id:'none',   color:'transparent', cost:0 },
    { id:'hood',   color:'#26262B', cost:0 },
    { id:'cap',    color:'#D6FF00', cost:150 },
    { id:'beanie', color:'#4C8FE4', cost:150 },
    { id:'visor',  color:'#00E0C6', cost:250 },
    { id:'crown',  color:'#F6C63C', cost:0, req:'Reach Lv.10' },
  ],
  mask: [
    { id:'none',       color:'transparent', cost:0 },
    { id:'bandana',    color:'#E4324F', cost:0 },
    { id:'respirator', color:'#3A3A40', cost:150 },
    { id:'visorband',  color:'#00E0C6', cost:150 },
    { id:'oni',        color:'#E8E8EC', cost:0, req:'30-day streak' },
    { id:'skull',      color:'#D8D8D8', cost:250 },
  ],
  accessory: [
    { id:'none',     color:'transparent', cost:0 },
    { id:'chain',    color:'#F6C63C', cost:0 },
    { id:'strap',    color:'#1C1C22', cost:150 },
    { id:'backpack', color:'#3B4A3A', cost:150 },
    { id:'wings',    color:'#9B7BEE', cost:0, req:'Beat 50 PRs' },
    { id:'drone',    color:'#00E0C6', cost:300 },
  ],
  skin: [
    { id:'tan',    color:'#E8B98A', cost:0 },
    { id:'deep',   color:'#8A5A3C', cost:0 },
    { id:'pale',   color:'#F0D2B8', cost:0 },
    { id:'olive',  color:'#C79A6B', cost:0 },
    { id:'ash',    color:'#B4A6A6', cost:150 },
    { id:'zombie', color:'#7CC46A', cost:0, req:'30-day streak' },
  ],
  face: [
    { id:'fierce', color:'#1C1C1C', cost:0, glyph:'>' },
    { id:'calm',   color:'#1C1C1C', cost:0, glyph:'·' },
    { id:'wild',   color:'#1C1C1C', cost:0, glyph:'O' },
    { id:'dead',   color:'#1C1C1C', cost:0, glyph:'x' },
  ],
  title: [
    { id:'rookie',  color:AC,  cost:0,   label:'THE ROOKIE' },
    { id:'grinder', color:AC,  cost:0,   req:'12-day streak', label:'THE GRINDER' },
    { id:'beast',   color:AC2, cost:0,   req:'Reach Lv.5',   label:'ABSOLUTE UNIT' },
    { id:'ghost',   color:TX,  cost:300, label:'IRON GHOST' },
  ],
};

const TAB_LABELS: Record<string,string> = {
  hoodie:'HOODIE', pants:'PANTS', shoes:'SHOES', headgear:'HEADGEAR',
  mask:'MASK', accessory:'GEAR', skin:'SKIN', face:'FACE', title:'TITLE',
};
const TAB_ORDER     = ['hoodie','pants','shoes','headgear','mask','accessory','skin','face','title'];
const LOADOUT_CATS  = ['hoodie','pants','shoes','headgear','mask','accessory'];

const DEFAULT_AV: AvConfig = {
  hoodie:'void', pants:'cargo', shoes:'hitop',
  headgear:'none', mask:'bandana', accessory:'none',
  skin:'tan', face:'fierce', title:'rookie',
};
const DEFAULT_OWNED: Record<string,string[]> = {
  hoodie:['void'], pants:['cargo','black'], shoes:['hitop','low'],
  headgear:['none','hood'], mask:['none','bandana'], accessory:['none','chain'],
  skin:['tan','deep','pale','olive'], face:['fierce','calm','wild','dead'], title:['rookie'],
};

// ── Color helpers ─────────────────────────────────────────────────────────────

function colorOf(cat: string, id: string): string {
  return CAT[cat]?.find(x => x.id === id)?.color ?? 'transparent';
}
function itemOf(cat: string, id: string): CatItem | undefined {
  return CAT[cat]?.find(x => x.id === id);
}
function dk(hex: string, pct: number): string {
  if (!hex || hex === 'transparent') return 'transparent';
  try {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    const f = pct/100;
    return `rgb(${Math.round(r*f)},${Math.round(g*f)},${Math.round(b*f)})`;
  } catch { return hex; }
}
function lt(hex: string, pct: number): string {
  if (!hex || hex === 'transparent') return 'transparent';
  try {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    const f = pct/100, inv = 1-f;
    return `rgb(${Math.round(r*f+255*inv)},${Math.round(g*f+255*inv)},${Math.round(b*f+255*inv)})`;
  } catch { return hex; }
}
function rarityOf(item: CatItem): { color: string; short: string } {
  if (item.req)        return { color:'#F6C63C', short:'LEG' };
  if (!item.cost)      return { color:MUT,       short:'COM' };
  if (item.cost <= 150) return { color:'#4C8FE4', short:'RAR' };
  return { color:'#9B7BEE', short:'EPC' };
}

// ── Pixel-art figure builder ──────────────────────────────────────────────────

type PR = { x:number; y:number; w:number; h:number; color:string };
const PX = 5; // 5px per cell → 32×48 grid = 160×240

function buildAvatarRects(av: AvConfig): PR[] {
  const W = 32, H = 48;
  const g: string[][] = Array.from({length:H}, () => Array(W).fill('.'));
  const fill = (x:number,y:number,w:number,h:number,ch:string) => {
    for (let j=y; j<y+h; j++) { if(j<0||j>=H) continue;
      for (let i=x; i<x+w; i++) { if(i<0||i>=W) continue; g[j][i]=ch; } }
  };
  const px = (x:number,y:number,ch:string) => fill(x,y,1,1,ch);

  // HAIR
  fill(10,3,12,5,'A'); fill(9,5,1,4,'A'); fill(22,5,1,4,'A');
  fill(10,2,2,1,'A'); fill(12,1,2,2,'A'); fill(14,0,2,3,'A');
  fill(16,1,2,2,'A'); fill(18,0,2,3,'A'); fill(20,2,2,1,'A');
  fill(12,3,1,2,'r'); fill(15,2,1,2,'r'); fill(18,3,1,2,'r');
  fill(10,7,12,1,'a');

  // HEAD
  fill(9,5,14,12,'K');
  fill(10,6,12,9,'S'); fill(20,6,2,9,'d'); fill(10,6,1,9,'e'); fill(12,6,4,1,'e');
  fill(11,15,10,1,'d'); fill(12,16,8,1,'d');
  fill(9,9,1,3,'S'); fill(22,9,1,3,'d'); px(22,10,'K');

  // NECK
  fill(13,16,6,2,'d');

  // FACE
  fill(11,9,3,1,'a'); fill(18,9,3,1,'a');
  if (av.face === 'dead') {
    px(12,9,'K'); px(13,10,'K'); px(13,9,'K'); px(12,10,'K');
    px(18,9,'K'); px(19,10,'K'); px(19,9,'K'); px(18,10,'K');
  } else {
    const eh = av.face==='wild'?3:(av.face==='fierce'?1:2);
    const ey = av.face==='wild'?9:10;
    fill(12,ey,2,eh,'V'); fill(18,ey,2,eh,'V');
    const pj = ey+(eh>1?1:0); px(13,pj,'K'); px(18,pj,'K');
  }
  px(11,12,'d'); px(20,12,'d');
  fill(15,11,1,2,'d'); px(16,11,'e');
  fill(13,14,6,1,'E');

  // MASK
  if (av.mask !== 'none') {
    fill(10,12,12,4,'M'); fill(20,12,2,4,'m'); fill(10,12,1,4,'n');
    px(9,13,'M'); px(22,13,'M');
    if (av.mask==='respirator')      { fill(13,13,2,2,'K'); fill(17,13,2,2,'K'); fill(15,15,2,1,'K'); }
    else if (av.mask==='skull'||av.mask==='oni') { px(12,14,'K'); px(14,14,'K'); px(16,14,'K'); px(18,14,'K'); px(20,14,'K'); }
    else if (av.mask==='visorband')  { fill(10,11,12,1,'M'); fill(11,11,10,1,'N'); }
  }

  // TORSO
  fill(7,17,18,3,'K');
  fill(8,18,16,14,'H'); fill(20,18,4,14,'h'); fill(8,18,2,14,'j');
  fill(11,17,10,2,'h'); fill(9,18,1,4,'h'); fill(22,18,1,4,'h');
  fill(15,18,2,13,'T'); fill(13,18,1,5,'T'); fill(18,18,1,5,'T');
  fill(10,26,12,5,'Q'); fill(10,26,12,1,'h');
  fill(11,29,2,1,'h'); fill(18,29,2,1,'h');
  fill(8,31,16,1,'h');

  // ARMS
  fill(4,18,4,13,'K'); fill(24,18,4,13,'K');
  fill(5,18,3,12,'H'); fill(24,18,3,12,'H');
  fill(5,18,1,12,'j'); fill(26,18,1,12,'h');
  fill(5,29,3,1,'T'); fill(24,29,3,1,'T');
  fill(5,30,3,3,'S'); fill(24,30,3,3,'S');
  fill(7,30,1,3,'d'); fill(26,30,1,3,'d');
  px(6,31,'d'); px(25,31,'d');

  // PANTS
  fill(7,31,18,2,'K');
  fill(8,32,7,11,'P'); fill(17,32,7,11,'P'); fill(15,33,2,9,'K');
  fill(13,32,2,11,'p'); fill(22,32,2,11,'p'); fill(8,32,1,11,'q');
  fill(9,37,5,1,'q'); fill(18,37,5,1,'q');
  fill(9,35,3,2,'p'); fill(19,35,3,2,'p');

  // SHOES
  const hiTop = !!itemOf('shoes', av.shoes)?.hi;
  if (hiTop) { fill(8,41,6,2,'B'); fill(17,41,6,2,'B'); px(9,42,'bx'); px(18,42,'bx'); }
  fill(7,43,8,4,'K'); fill(17,43,8,4,'K');
  fill(7,43,8,2,'B'); fill(17,43,8,2,'B');
  fill(7,45,9,1,'W'); fill(17,45,9,1,'W');
  px(9,43,'K'); px(11,43,'K'); px(19,43,'K'); px(21,43,'K');

  // ACCESSORY
  if      (av.accessory==='chain')   { fill(12,17,8,1,'C'); fill(15,19,2,2,'C'); }
  else if (av.accessory==='strap')   { for(let k=0;k<7;k++){ px(9+k,18+k,'C'); px(10+k,18+k,'C'); } }
  else if (av.accessory==='backpack'){ fill(10,18,1,12,'C'); fill(21,18,1,12,'C'); }
  else if (av.accessory==='wings')   { fill(1,19,3,9,'C'); fill(28,19,3,9,'C'); fill(0,22,1,4,'C'); fill(31,22,1,4,'C'); }
  else if (av.accessory==='drone')   { fill(26,8,4,2,'C'); px(27,7,'N'); px(28,10,'N'); }

  // HEADGEAR
  if      (av.headgear==='hood')   { fill(7,2,18,6,'G'); fill(7,6,3,10,'G'); fill(22,6,3,10,'G'); fill(7,2,18,1,'gx'); }
  else if (av.headgear==='cap')    { fill(9,3,14,4,'G'); fill(5,6,9,1,'G'); fill(9,3,14,1,'gx'); px(6,6,'gx'); }
  else if (av.headgear==='beanie') { fill(9,2,14,5,'G'); fill(9,6,14,1,'gx'); px(15,3,'j'); }
  else if (av.headgear==='visor')  { fill(9,9,14,2,'G'); fill(8,10,1,2,'G'); fill(23,10,1,2,'G'); fill(10,9,12,1,'N'); }
  else if (av.headgear==='crown')  { fill(9,4,14,2,'G'); fill(9,2,2,2,'G'); fill(14,1,2,3,'G'); fill(21,2,2,2,'G'); px(15,0,'N'); }

  // Build palette
  const skin   = colorOf('skin', av.skin);
  const hoodie = colorOf('hoodie', av.hoodie);
  const trim   = itemOf('hoodie', av.hoodie)?.trim ?? AC;
  const pant   = colorOf('pants', av.pants);
  const shoe   = colorOf('shoes', av.shoes);
  const hat    = colorOf('headgear', av.headgear);
  const msk    = colorOf('mask', av.mask);
  const acc    = colorOf('accessory', av.accessory);

  const tok: Record<string,string> = {
    'K':K, 'S':skin, 'd':dk(skin,66), 'e':lt(skin,26), 'V':'#E8E1D2',
    'A':'#2E2E38', 'a':'#1B1B22', 'r':'#50505E',
    'H':hoodie, 'h':dk(hoodie,58), 'j':lt(hoodie,20), 'Q':dk(hoodie,44), 'T':trim,
    'P':pant, 'p':dk(pant,60), 'q':lt(pant,16),
    'B':shoe, 'W':'#EDEDF2', 'bx':dk(shoe,70),
    'G':hat, 'gx':dk(hat,58),
    'M':msk, 'm':dk(msk,60), 'n':lt(msk,18),
    'C':acc, 'N':AC, 'E':'#241016',
  };

  const rects: PR[] = [];
  for (let y=0; y<H; y++) {
    let x = 0;
    while (x < W) {
      const ch = g[y][x];
      if (ch === '.') { x++; continue; }
      const color = tok[ch];
      if (!color || color === 'transparent') { x++; continue; }
      let len = 1;
      while (x+len < W && g[y][x+len] === ch) len++;
      rects.push({ x, y, w:len, h:1, color });
      x += len;
    }
  }
  return rects;
}

// ── AvatarFigure ──────────────────────────────────────────────────────────────

function AvatarFigure({ av }: { av: AvConfig }) {
  const rects = buildAvatarRects(av);
  const figW = 32 * PX, figH = 48 * PX;
  return (
    <Svg width={figW} height={figH} viewBox={`0 0 ${figW} ${figH}`}>
      {rects.map((r, i) => (
        <Rect key={i} x={r.x*PX} y={r.y*PX} width={r.w*PX} height={r.h*PX} fill={r.color} />
      ))}
    </Svg>
  );
}

// ── Perspective floor ─────────────────────────────────────────────────────────

function FloorGrid({ width }: { width: number }) {
  const h = 110, cx = width / 2;
  const vOffsets = [-width*0.5, -width*0.3, -width*0.15, 0, width*0.15, width*0.3, width*0.5];
  const hLevels  = [1, 0.72, 0.5, 0.34, 0.22, 0.14];
  return (
    <Svg width={width} height={h} viewBox={`0 0 ${width} ${h}`}>
      {vOffsets.map((off, i) => (
        <Line key={`v${i}`} x1={cx} y1={0} x2={cx+off} y2={h}
          stroke="rgba(214,255,0,0.12)" strokeWidth="1" />
      ))}
      {hLevels.map((t, i) => {
        const y = h * t;
        const margin = (width/2) * (1-t) * 0.5;
        const op = (0.04 + t*0.1).toFixed(2);
        return (
          <Line key={`h${i}`} x1={margin} y1={y} x2={width-margin} y2={y}
            stroke={`rgba(214,255,0,${op})`} strokeWidth="1" />
        );
      })}
    </Svg>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function AvatarScreen() {
  const router   = useRouter();
  const { session, profile, refreshProfile } = useAuth();
  const userId   = session?.user?.id ?? '';
  const { width: screenW } = useWindowDimensions();

  const savedAv  = profile?.avatar_config as Partial<AvConfig> | undefined;
  const [av,     setAv]    = useState<AvConfig>({ ...DEFAULT_AV, ...(savedAv ?? {}) });
  const [owned,  setOwned] = useState<Record<string,string[]>>({ ...DEFAULT_OWNED });
  const [avTab,  setAvTab] = useState('hoodie');

  const points = profile?.total_points ?? 0;
  const level  = profile?.level ?? 1;

  const saveMutation = useMutation({
    mutationFn: () => updateProfile(userId, { avatar_config: av as Record<string,unknown> }),
    onSuccess:  async () => { await refreshProfile(); },
    onError:    (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  // Float animation
  const floatY = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, { toValue:-9, duration:1700, easing:Easing.inOut(Easing.sin), useNativeDriver:true }),
        Animated.timing(floatY, { toValue:0,  duration:1700, easing:Easing.inOut(Easing.sin), useNativeDriver:true }),
      ])
    ).start();
  }, []);

  const titleLabel = CAT.title.find(t => t.id === av.title)?.label ?? 'THE ROOKIE';
  const ownedCount = TAB_ORDER.reduce((n,cat) => n + (owned[cat]?.length ?? 0), 0);
  const totalCount = TAB_ORDER.reduce((n,cat) => n + (CAT[cat]?.length ?? 0), 0);

  const selectItem = useCallback((cat: string, item: CatItem) => {
    const isOwned = owned[cat]?.includes(item.id);
    if (item.req && !isOwned) { showAlert('Locked', `Requirement: ${item.req}`); return; }
    if (isOwned) { setAv(prev => ({ ...prev, [cat]:item.id })); return; }
    if (points >= item.cost) {
      setOwned(prev => ({ ...prev, [cat]:[...(prev[cat]??[]), item.id] }));
      setAv(prev => ({ ...prev, [cat]:item.id }));
    } else {
      showAlert('Not enough points', `Need ${item.cost - points} more pts`);
    }
  }, [owned, points]);

  const randomize = useCallback(() => {
    const next = { ...av };
    TAB_ORDER.forEach(cat => {
      const pool = owned[cat] ?? [];
      if (pool.length) next[cat as keyof AvConfig] = pool[Math.floor(Math.random() * pool.length)];
    });
    setAv(next);
  }, [av, owned]);

  // Loadout strip
  const loadout = LOADOUT_CATS.map(cat => ({
    cat: (TAB_LABELS[cat] ?? cat).slice(0,3),
    swatch: colorOf(cat, av[cat as keyof AvConfig]),
  }));

  // Current tab items with derived display state
  const currentItems = (CAT[avTab] ?? []).map(item => {
    const isOwned    = owned[avTab]?.includes(item.id) ?? false;
    const isEquipped = av[avTab as keyof AvConfig] === item.id;
    const rar        = rarityOf(item);
    const locked     = !!item.req && !isOwned;
    return {
      ...item, isOwned, isEquipped, rar,
      bc:       isEquipped ? AC : (isOwned ? '#3A3A3A' : LN),
      cardBg:   isEquipped ? 'rgba(214,255,0,0.08)' : 'transparent',
      opacity:  locked ? 0.45 : 1,
      mark:     isEquipped ? '✓' : (isOwned ? '·' : ''),
      markCol:  isEquipped ? AC : MUT,
      badge:    isEquipped ? 'EQUIPPED' : (isOwned ? 'OWNED' : (item.cost ? `${item.cost} PTS` : 'FREE')),
      badgeCol: isEquipped ? AC : (isOwned ? MUT : AC2),
    };
  });

  // Stage width (full bleed inside padding)
  const PAD      = 20;
  const stageW   = screenW - PAD * 2;
  // Card width: 3 columns with 9px gaps
  const CARD_GAP = 9;
  const cardW    = Math.floor((stageW - CARD_GAP * 2) / 3);

  // Build rows of 3 for the item grid
  const itemRows: typeof currentItems[] = [];
  for (let i = 0; i < currentItems.length; i += 3) {
    itemRows.push(currentItems.slice(i, i + 3));
  }

  return (
    <SafeAreaView style={s.safe} edges={['top','left','right']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <View style={[s.pad, { paddingHorizontal: PAD }]}>

          {/* ── Header ── */}
          <View style={s.header}>
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Text style={s.backBtn}>← BACK</Text>
            </Pressable>
            <View style={s.ptsBadge}>
              <View style={s.ptsDiamond} />
              <Text style={s.ptsText}>{points.toLocaleString()}</Text>
            </View>
          </View>

          {/* ── Title ── */}
          <Text style={s.kicker}>// LOADOUT</Text>
          <Text style={s.pageTitle}>AVATAR</Text>

          {/* ── Stage ── */}
          <View style={[s.stage, { width: stageW }]}>
            {/* Perspective floor at bottom */}
            <View style={s.floorWrap} pointerEvents="none">
              <FloorGrid width={stageW} />
            </View>

            {/* Neon ambient glow behind figure */}
            <View style={s.glow} pointerEvents="none" />

            {/* Character shadow */}
            <View style={s.shadow} pointerEvents="none" />

            {/* Floating figure */}
            <Animated.View
              style={[s.figureWrap, { transform:[{translateY: floatY}] }]}
              pointerEvents="none"
            >
              <AvatarFigure av={av} />
            </Animated.View>

            {/* Level badge — top-left */}
            <View style={s.lvBadge} pointerEvents="none">
              <Text style={s.lvBadgeText}>LV.{level}</Text>
            </View>

            {/* Owned count — top-right */}
            <View style={s.countBadge} pointerEvents="none">
              <View style={s.countDiamond} />
              <Text style={s.countText}>{ownedCount}/{totalCount}</Text>
            </View>

            {/* Nameplate */}
            <View style={s.nameplate} pointerEvents="none">
              <Text style={s.nameplateTitle}>"{titleLabel}"</Text>
              <Text style={s.nameplateSub}>LV {level} · {points.toLocaleString()} PTS</Text>
            </View>
          </View>

          {/* ── Loadout strip ── */}
          <View style={s.loadoutRow}>
            {loadout.map((l, i) => (
              <View key={i} style={s.loadoutSlot}>
                <View style={[s.loadoutSwatch, {
                  backgroundColor: l.swatch === 'transparent' ? SF2 : l.swatch,
                }]} />
                <Text style={s.loadoutCat}>{l.cat}</Text>
              </View>
            ))}
          </View>

          {/* ── Actions ── */}
          <View style={s.actionRow}>
            <Pressable style={s.btnAccent} onPress={randomize}>
              <Text style={s.btnAccentTxt}>⚄ RANDOMIZE</Text>
            </Pressable>
            <Pressable style={s.btnMut} onPress={() => setAv(DEFAULT_AV)}>
              <Text style={s.btnMutTxt}>↺ RESET</Text>
            </Pressable>
          </View>

          {/* ── Category rail ── */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.tabRail}
            style={s.tabRailScroll}
          >
            {TAB_ORDER.map(cat => {
              const sel  = avTab === cat;
              const ownC = owned[cat]?.length ?? 0;
              const totC = CAT[cat]?.length ?? 0;
              return (
                <Pressable
                  key={cat}
                  style={[s.tab, sel && s.tabSel]}
                  onPress={() => setAvTab(cat)}
                >
                  <Text style={[s.tabLabel, sel && s.tabLabelSel]}>{TAB_LABELS[cat]}</Text>
                  <Text style={[s.tabCount, sel && s.tabCountSel]}>{ownC}/{totC}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* ── Item grid ── */}
          {itemRows.map((row, ri) => (
            <View key={ri} style={[s.gridRow, ri < itemRows.length - 1 && { marginBottom: CARD_GAP }]}>
              {row.map(item => (
                <Pressable
                  key={item.id}
                  style={[s.card, {
                    width: cardW,
                    borderColor: item.bc,
                    backgroundColor: item.cardBg,
                    opacity: item.opacity,
                  }]}
                  onPress={() => selectItem(avTab, item)}
                >
                  {/* Rarity tag */}
                  <View style={[s.rarTag, { backgroundColor: item.rar.color }]}>
                    <Text style={s.rarTxt}>{item.rar.short}</Text>
                  </View>
                  {/* Equipped / owned mark */}
                  {item.mark ? (
                    <Text style={[s.markTxt, { color: item.markCol }]}>{item.mark}</Text>
                  ) : null}
                  {/* Swatch */}
                  <View style={[s.swatch, {
                    backgroundColor: item.color === 'transparent' ? SF2 : item.color,
                    marginTop: 18,
                  }]}>
                    {item.glyph ? <Text style={s.swatchGlyph}>{item.glyph}</Text> : null}
                  </View>
                  <Text style={s.cardName}>{item.id.toUpperCase()}</Text>
                  <Text style={[s.cardBadge, { color: item.badgeCol }]}>{item.badge}</Text>
                </Pressable>
              ))}
              {/* Fill last incomplete row */}
              {row.length < 3 && Array.from({ length: 3 - row.length }, (_, ei) => (
                <View key={`e${ei}`} style={{ width: cardW }} />
              ))}
            </View>
          ))}

          {/* ── Save ── */}
          <Pressable
            style={[s.saveBtn, saveMutation.isPending && { opacity: 0.55 }]}
            onPress={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            <Text style={s.saveBtnTxt}>{saveMutation.isPending ? 'SAVING…' : 'SAVE LOADOUT ▸'}</Text>
          </Pressable>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  safe:   { flex:1, backgroundColor:BG },
  scroll: { flexGrow:1, paddingBottom:40 },
  pad:    { paddingTop:14 },

  // Header
  header:     { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:10 },
  backBtn:    { fontFamily:fonts.mono, fontSize:11, color:MUT },
  kicker:     { fontFamily:fonts.mono, fontSize:11, letterSpacing:1.5, color:AC, marginBottom:4 },
  pageTitle:  { fontFamily:fonts.display, fontSize:32, color:TX, letterSpacing:-1, lineHeight:34, marginBottom:10 },
  ptsBadge:   { flexDirection:'row', alignItems:'center', gap:6, backgroundColor:AC, paddingHorizontal:9, paddingVertical:4 },
  ptsDiamond: { width:10, height:10, backgroundColor:BG, transform:[{rotate:'45deg'}] },
  ptsText:    { fontFamily:fonts.mono, fontSize:12, color:BG, fontWeight:'700' },

  // Stage
  stage:     { height:296, borderWidth:2, borderColor:TX, marginBottom:10, overflow:'hidden', backgroundColor:'#0D0D0D' },
  floorWrap: { position:'absolute', left:0, right:0, bottom:0, height:110 },
  glow:      { position:'absolute', alignSelf:'center', top:50, width:200, height:200, borderRadius:100, backgroundColor:'rgba(214,255,0,0.04)' },
  shadow:    { position:'absolute', alignSelf:'center', bottom:32, width:130, height:18, borderRadius:65, backgroundColor:'rgba(0,0,0,0.55)' },
  figureWrap:{ position:'absolute', alignSelf:'center', top:14 },

  lvBadge:    { position:'absolute', top:10, left:10, backgroundColor:AC, paddingHorizontal:9, paddingVertical:4 },
  lvBadgeText:{ fontFamily:fonts.mono, fontSize:10, color:BG, fontWeight:'700' },
  countBadge: { position:'absolute', top:10, right:10, flexDirection:'row', alignItems:'center', gap:5, borderWidth:1, borderColor:AC, paddingHorizontal:8, paddingVertical:3 },
  countDiamond:{ width:8, height:8, backgroundColor:AC, transform:[{rotate:'45deg'}] },
  countText:  { fontFamily:fonts.mono, fontSize:10, color:AC },



  nameplate:      { position:'absolute', left:0, right:0, bottom:0, backgroundColor:'rgba(0,0,0,0.85)', paddingTop:18, paddingBottom:12, paddingHorizontal:14, alignItems:'center' },
  nameplateTitle: { fontFamily:fonts.display, fontSize:20, color:TX, textTransform:'uppercase', letterSpacing:1, lineHeight:22 },
  nameplateSub:   { fontFamily:fonts.mono, fontSize:10, color:MUT, marginTop:4 },

  // Loadout
  loadoutRow:    { flexDirection:'row', gap:5, marginBottom:10 },
  loadoutSlot:   { flex:1, borderWidth:2, borderColor:LN, paddingVertical:7, paddingHorizontal:3, alignItems:'center', gap:5 },
  loadoutSwatch: { width:20, height:20, borderWidth:1.5, borderColor:BG },
  loadoutCat:    { fontFamily:fonts.mono, fontSize:7, color:MUT, letterSpacing:0.5 },

  // Actions
  actionRow:   { flexDirection:'row', gap:8, marginBottom:16 },
  btnAccent:   { flex:1, borderWidth:2, borderColor:AC, paddingVertical:10, alignItems:'center' },
  btnAccentTxt:{ fontFamily:fonts.mono, fontSize:11, fontWeight:'700', color:AC, letterSpacing:0.5 },
  btnMut:      { flex:1, borderWidth:2, borderColor:LN, paddingVertical:10, alignItems:'center' },
  btnMutTxt:   { fontFamily:fonts.mono, fontSize:11, fontWeight:'700', color:MUT, letterSpacing:0.5 },

  // Category rail
  tabRailScroll: { marginBottom:14 },
  tabRail:       { flexDirection:'row', gap:6, paddingBottom:2 },
  tab:           { flexDirection:'row', alignItems:'center', gap:7, borderWidth:2, borderColor:LN, paddingVertical:8, paddingHorizontal:11 },
  tabSel:        { borderColor:AC, backgroundColor:AC },
  tabLabel:      { fontFamily:fonts.mono, fontSize:10, color:MUT },
  tabLabelSel:   { color:BG },
  tabCount:      { fontFamily:fonts.mono, fontSize:10, fontWeight:'700', color:AC },
  tabCountSel:   { color:BG },

  // Grid
  gridRow: { flexDirection:'row', gap:9 },
  card:    { minHeight:96, borderWidth:2, borderColor:LN, alignItems:'center', paddingTop:2, paddingBottom:8, paddingHorizontal:5, overflow:'hidden', position:'relative' },

  rarTag: { position:'absolute', top:0, left:0, paddingHorizontal:5, paddingVertical:2 },
  rarTxt: { fontFamily:fonts.mono, fontSize:7, color:BG, fontWeight:'700', letterSpacing:0.5 },
  markTxt:{ position:'absolute', top:3, right:5, fontSize:10, fontWeight:'700' },

  swatch:      { width:38, height:38, borderWidth:2, borderColor:BG, alignItems:'center', justifyContent:'center' },
  swatchGlyph: { fontSize:15, fontWeight:'700', color:BG },
  cardName:    { fontFamily:fonts.mono, fontSize:8, color:TX, textTransform:'uppercase', textAlign:'center', lineHeight:11, marginTop:5 },
  cardBadge:   { fontFamily:fonts.mono, fontSize:7, textAlign:'center', lineHeight:12 },

  // Save
  saveBtn:    { backgroundColor:AC, paddingVertical:16, alignItems:'center', marginTop:8 },
  saveBtnTxt: { fontFamily:fonts.display, fontSize:16, color:BG, textTransform:'uppercase' },
});
