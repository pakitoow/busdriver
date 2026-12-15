import { BlurTargetView } from 'expo-blur';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatHeader } from '@/components/messages/chat-header';
import { DaySeparator, MessageBubble } from '@/components/messages/message-bubble';
import { MessageComposer } from '@/components/messages/message-composer';
import { setTabBarHidden, useTabBar } from '@/components/navigation/tab-bar-context';
import { Text } from '@/components/ui';
import { HeaderBlur } from '@/components/ui/header-blur';
import { enterFade, enterUp } from '@/components/ui/motion';
import { colors, layout, spacing } from '@/constants/theme';
import { useDriver } from '@/providers/session-provider';
import * as api from '@/services/api';
import type { Incident, Message } from '@/types/models';
import { formatLongDate } from '@/utils/format';

type ChatItem = { kind: 'day'; id: string; label: string } | { kind: 'message'; message: Message };

function dayLabel(iso: string): string {
  const isToday = new Date(iso).toDateString() === new Date().toDateString();
  return isToday ? 'Aujourd’hui' : formatLongDate(iso);
}

function buildItems(messages: Message[]): ChatItem[] {
  const items: ChatItem[] = [];
  let lastDay = '';
  for (const message of messages) {
    const day = new Date(message.sentAt).toDateString();
    if (day !== lastDay) {
      items.push({ kind: 'day', id: `day-${day}`, label: dayLabel(message.sentAt) });
      lastDay = day;
    }
    items.push({ kind: 'message', message });
  }
  return items;
}

export default function MessagesScreen() {
  const { depot } = useDriver();
  const [messages, setMessages] = useState<Message[]>();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [failed, setFailed] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const blurTarget = useRef<ComponentRef<typeof View>>(null);

  // The conversation scrolls under a frosted-glass header; the floating tab bar
  // blurs it too. The composer always stays above the bar (or the keyboard).
  const tabBar = useTabBar();
  const tabBarHidden = tabBar?.hidden;
  const tabBarHeight = tabBar?.height ?? 0;
  const spacerStyle = useAnimatedStyle(() => ({
    height: tabBarHeight * (1 - (tabBarHidden?.value ?? 0)),
  }));
  useFocusEffect(
    useCallback(() => {
      tabBar?.setBlurTarget(blurTarget);
      setTabBarHidden(tabBar, false);
    }, [tabBar])
  );

  useFocusEffect(
    useCallback(() => {
      Promise.all([api.getMessages(), api.getIncidents()])
        .then(([msgs, incs]) => {
          setMessages(msgs);
          setIncidents(incs);
          setFailed(false);
        })
        .catch(() => setFailed(true));
    }, [])
  );

  async function send(text: string) {
    try {
      const sent = await api.sendMessage(text);
      setMessages((prev) => [...(prev ?? []), sent]);
    } catch {
      Alert.alert('Envoi impossible', 'Le message n’a pas été envoyé. Réessayez.');
    }
  }

  const items = buildItems(messages ?? []).reverse();

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.flex}>
          {failed && (
            <Text color="danger" style={[styles.status, { paddingTop: headerHeight }]}>
              Impossible de charger les messages. Réessayez plus tard.
            </Text>
          )}
          {!messages && !failed && (
            <View style={[styles.status, { paddingTop: headerHeight }]}>
              <ActivityIndicator color={colors.marine} />
            </View>
          )}
          {messages && (
            <FlatList
              inverted
              data={items}
              keyExtractor={(item) => (item.kind === 'day' ? item.id : item.message.id)}
              // Inverted list: paddingBottom is the visual top (under the glass header).
              contentContainerStyle={[styles.list, { paddingBottom: headerHeight + spacing(2) }]}
              style={styles.flex}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item, index }) =>
                item.kind === 'day' ? (
                  <Animated.View entering={enterFade}>
                    <DaySeparator label={item.label} />
                  </Animated.View>
                ) : (
                  // Newest messages are at index 0 (inverted list): they rise in first.
                  <Animated.View entering={enterUp(index)}>
                    <MessageBubble
                      message={item.message}
                      incident={incidents.find((i) => i.id === item.message.incidentId)}
                      onOpenIncident={() => router.push('/profil/signalements')}
                    />
                  </Animated.View>
                )
              }
            />
          )}
          <View style={styles.composer}>
            <MessageComposer onSend={send} />
          </View>
          <Animated.View style={spacerStyle} />
        </BlurTargetView>

        <View style={styles.header} onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
          <HeaderBlur target={blurTarget} />
          <SafeAreaView edges={['top']}>
            <View style={styles.headerContent}>
              <ChatHeader name={depot.name} status="Régulation en ligne" phone={depot.phone} />
            </View>
          </SafeAreaView>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fond },
  flex: { flex: 1 },
  list: { gap: spacing(1.5), paddingHorizontal: layout.screenPadding, paddingTop: spacing(2) },
  status: { flex: 1, padding: layout.screenPadding, alignItems: 'center' },
  composer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing(1),
    paddingBottom: spacing(2),
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.bordure,
  },
  headerContent: { paddingHorizontal: layout.screenPadding, paddingVertical: spacing(1.5) },
});
