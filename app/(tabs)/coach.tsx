import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Text, Kicker } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { fetchRecentSets } from '@/api/sessions';
import { fetchUserSkills } from '@/api/skills';
import { sendToGemini, type ChatMessage } from '@/api/gemini';
import { colors, space, border, radius, fonts } from '@/theme';

const SYSTEM_PROMPT = `You are a knowledgeable, direct strength & calisthenics coach inside the Level Up app.
You help athletes improve their workouts, technique, and programming.
Keep responses concise and actionable. Use a direct, no-fluff tone — this is a serious training app.
When the user provides context about their recent workouts or skill tree, use that to give personalized advice.
Format longer responses with clear structure but avoid excessive bullet points.`;

const WELCOME: ChatMessage = {
  role: 'model',
  text: "Ready to train. What do you need?\n\nI have access to your recent session data and skill tree — ask me anything about your programming, technique, or progression.",
};

// Screen 14 — Coach · AI training assistant.
export default function Coach() {
  const { session, profile } = useAuth();
  const userId = session?.user?.id ?? '';

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList>(null);

  const { data: recentSets = [] } = useQuery({
    queryKey: ['sets', userId, 7],
    queryFn: () => fetchRecentSets(userId, 7),
    enabled: !!userId,
  });

  const { data: userSkills = [] } = useQuery({
    queryKey: ['user_skills', userId],
    queryFn: () => fetchUserSkills(userId),
    enabled: !!userId,
  });

  // Build context string from user data
  function buildContext(): string {
    const level = profile?.level ?? 1;
    const xp = profile?.xp ?? 0;
    const streak = profile?.streak_days ?? 0;
    const name = profile?.display_name ?? 'Athlete';

    const exerciseVolumes: Record<string, { sets: number; totalReps: number }> = {};
    recentSets.forEach((s) => {
      if (!exerciseVolumes[s.exercise_name]) exerciseVolumes[s.exercise_name] = { sets: 0, totalReps: 0 };
      exerciseVolumes[s.exercise_name].sets += 1;
      exerciseVolumes[s.exercise_name].totalReps += s.reps ?? 0;
    });

    const exerciseSummary = Object.entries(exerciseVolumes)
      .map(([name, v]) => `${name}: ${v.sets} sets, ${v.totalReps} total reps`)
      .join('; ');

    const skillCount = userSkills.length;

    return `
[USER CONTEXT]
Name: ${name}
Level: ${level} | XP: ${xp} | Streak: ${streak} days
Last 7 days: ${recentSets.length} sets logged
Exercises this week: ${exerciseSummary || 'None yet'}
Unlocked skills: ${skillCount}
    `.trim();
  }

  async function handleSend() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { role: 'user', text };
    const contextMsg: ChatMessage = { role: 'user', text: buildContext() };

    // Inject context only on first user message
    const isFirst = messages.filter((m) => m.role === 'user').length === 0;
    const history: ChatMessage[] = isFirst
      ? [...messages, contextMsg, userMsg]
      : [...messages, userMsg];

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await sendToGemini(
        history.filter((m) => m.role !== 'model' || m !== WELCOME),
        SYSTEM_PROMPT,
      );
      const assistantMsg: ChatMessage = { role: 'model', text: reply };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (e) {
      const errMsg: ChatMessage = {
        role: 'model',
        text: `Error: ${e instanceof Error ? e.message : 'Could not reach Gemini. Check your API key.'}`,
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages, loading]);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={styles.header}>
          <Kicker>Coach</Kicker>
          <Text variant="h1">COACH</Text>
        </View>

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <Bubble msg={item} />}
          ListFooterComponent={loading ? <ThinkingBubble /> : null}
        />

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask your coach..."
            placeholderTextColor={colors.textDisabled}
            style={styles.input}
            multiline
            maxLength={500}
            onSubmitEditing={handleSend}
            returnKeyType="send"
            blurOnSubmit={false}
          />
          <Pressable
            onPress={handleSend}
            disabled={!input.trim() || loading}
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          >
            <Text variant="label" color={colors.accentText}>→</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';
  return (
    <View style={[bubble.wrap, isUser && bubble.wrapUser]}>
      {!isUser && (
        <View style={bubble.coachTag}>
          <Text variant="label" color={colors.accent} style={bubble.tagText}>COACH</Text>
        </View>
      )}
      <View style={[bubble.body, isUser && bubble.bodyUser]}>
        <Text
          variant="body"
          color={isUser ? colors.accentText : colors.text}
          style={bubble.text}
        >
          {msg.text}
        </Text>
      </View>
    </View>
  );
}

function ThinkingBubble() {
  return (
    <View style={bubble.wrap}>
      <View style={bubble.coachTag}>
        <Text variant="label" color={colors.accent} style={bubble.tagText}>COACH</Text>
      </View>
      <View style={bubble.body}>
        <ActivityIndicator color={colors.accent} size="small" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  kav: { flex: 1 },
  header: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.md, borderBottomWidth: border.hair, borderBottomColor: colors.border },
  list: { padding: space.xl, gap: space.lg, paddingBottom: space.md },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.md,
    padding: space.lg,
    borderTopWidth: border.thick,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
    minHeight: 44,
    maxHeight: 120,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  sendBtn: {
    width: 44,
    height: 44,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  sendBtnDisabled: { opacity: 0.4 },
});

const bubble = StyleSheet.create({
  wrap: { gap: space.xs },
  wrapUser: { alignItems: 'flex-end' },
  coachTag: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  tagText: { fontSize: 9 },
  body: {
    maxWidth: '85%',
    backgroundColor: colors.surface,
    borderWidth: border.hair,
    borderColor: colors.border,
    padding: space.md,
    borderRadius: radius.sm,
  },
  bodyUser: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  text: { lineHeight: 22 },
});
