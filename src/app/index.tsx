import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { FlatList, Image, KeyboardAvoidingView, type NativeScrollEvent, type NativeSyntheticEvent, PermissionsAndroid, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Drawer } from '@/components/Drawer';
import { Fade } from '@/components/Fade';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { MessageItem } from '@/components/MessageItem';
import { ModelPicker } from '@/components/ModelPicker';
import { useKeyboard } from '@/components/useKeyboard';
import * as chat from '@/lib/chat';
import * as db from '@/lib/db';
import { MAX_IMAGES, pickImages } from '@/lib/image';
import { loadKey } from '@/lib/key';
import { useTheme } from '@/theme';

// 답변을 받는 동안의 알림용. 거절해도 채팅은 그대로 동작한다.
function askNotificationOnce() {
  if (Number(Platform.Version) < 33 || db.getSetting('askedNotification')) return;
  db.setSetting('askedNotification', '1');
  PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS').catch(() => {});
}

export default function ChatScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const keyboard = useKeyboard();
  const { live, conversationId, revision, problem } = useSyncExternalStore(chat.subscribe, chat.getSnapshot);
  // 글자 크기 변경 등으로 화면만 다시 만들어지면 받던 대화로 돌아간다.
  const [id, setId] = useState<number | null>(() => chat.getSnapshot().conversationId);
  const [draftModel, setDraftModel] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [picking, setPicking] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [models, setModels] = useState(false);
  const [hasKey, setHasKey] = useState(true);
  const [fallbackModel, setFallbackModel] = useState(chat.defaultModel);
  const [, refresh] = useState(0);
  const [away, setAway] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const list = useRef<FlatList>(null);
  const atBottom = useRef(true);
  const sentAt = useRef(0);

  useFocusEffect(
    useCallback(() => {
      setFallbackModel(chat.defaultModel());
      loadKey().then((k) => setHasKey(!!k), () => setHasKey(false));
    }, []),
  );

  const saved = useMemo(() => (id ? db.listMessages(id) : []), [id, revision]);
  const answering = !!live && conversationId === id;
  const messages = answering ? saved.map((m) => (m.id === live.id ? live : m)) : saved;
  const model = (id && db.getConversation(id)?.model) || draftModel || fallbackModel;
  const canRead = chat.readsImages(model);
  const imageWarning = canRead
    ? ''
    : images.length
      ? '이 모델은 사진을 읽지 못합니다. 사진을 빼거나 다른 모델을 골라 주세요.'
      : messages.some((m) => m.images.length)
        ? '이 모델은 사진을 읽지 못해 앞서 보낸 사진은 빼고 보냅니다.'
        : '';

  const show = (next: number | null) => {
    setDrawer(false);
    if (next === id && next !== null) return;
    chat.stop();
    atBottom.current = true;
    setAway(false);
    setId(next);
    setDraftModel(null);
    setNotice('');
  };

  const send = () => {
    let sent;
    try {
      sent = chat.send(id, model, text, images);
    } catch {
      return setNotice(chat.SAVE_FAILED);
    }
    if (sent === null) return;
    sentAt.current = Date.now();
    atBottom.current = true;
    setId(sent);
    setText('');
    setImages([]);
    setNotice('');
    askNotificationOnce();
  };

  // 보내기와 중지가 같은 자리에 있어, 보내기를 두 번 누르면 바로 중지되는 것을 막는다.
  const stop = () => {
    if (Date.now() - sentAt.current > 500) chat.stop();
  };

  const attach = async () => {
    setPicking(true);
    try {
      const { urls, failed } = await pickImages(MAX_IMAGES - images.length);
      setImages((now) => [...now, ...urls]);
      setNotice(failed ? '일부 사진을 불러오지 못했습니다.' : '');
    } catch {
      setNotice('사진을 불러오지 못했습니다.');
    }
    setPicking(false);
  };

  const pickModel = (next: string) => {
    if (id) db.setModel(id, next);
    else setDraftModel(next);
    setModels(false);
    refresh((n) => n + 1);
  };

  const isBottom = ({ contentOffset, layoutMeasurement, contentSize }: NativeScrollEvent) => contentOffset.y + layoutMeasurement.height >= contentSize.height - 40;
  const checkBottom = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    atBottom.current = isBottom(nativeEvent);
  };
  // FlatList의 scrollToEnd는 paddingBottom을 빼고 계산해 입력창 높이만큼 덜 내려간다.
  const follow = () => {
    if (atBottom.current) list.current?.getScrollResponder()?.scrollToEnd({ animated: false });
  };
  const toBottom = () => {
    atBottom.current = true;
    follow();
  };
  const holdScroll = useCallback(() => {
    atBottom.current = false;
  }, []);
  const regenerate = useCallback(() => {
    atBottom.current = true;
    if (id) chat.regenerate(id);
  }, [id]);

  // 글을 쓰는 동안에는 입력칸이 위로 올라가고 버튼이 아래 줄로 내려간다.
  const expanded = keyboard || !!text;
  const top = insets.top + 8;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ flex: 1 }}>
        {messages.length ? (
          <FlatList
            ref={list}
            key={id}
            data={messages}
            keyExtractor={(m) => String(m.id)}
            contentContainerStyle={{ paddingTop: top + 56, paddingBottom: barHeight }}
            keyboardShouldPersistTaps="handled"
            // 글이 늘며 생기는 스크롤과 섞이지 않게, 손으로 움직였을 때만 따라갈지 정한다.
            onScrollBeginDrag={holdScroll}
            onScrollEndDrag={checkBottom}
            onMomentumScrollEnd={checkBottom}
            onScroll={({ nativeEvent }) => setAway(!isBottom(nativeEvent))}
            onContentSizeChange={(_, height) => {
              follow();
              setAway(!atBottom.current && height > window.height);
            }}
            onLayout={follow}
            renderItem={({ item, index }) => (
              <MessageItem message={item} theme={theme} onToggle={holdScroll} onRegenerate={!answering && index === messages.length - 1 ? regenerate : undefined} />
            )}
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Text style={{ color: theme.text, fontSize: 24, fontWeight: '600', textAlign: 'center' }}>무엇이 궁금하신가요?</Text>
          </View>
        )}

        <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: top, paddingBottom: 16, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Fade to="top" />
          <IconButton tone="floating" icon="menu" label="이전 대화 열기" onPress={() => setDrawer(true)} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`모델 ${model}, 바꾸기`}
            onPress={() => setModels(true)}
            style={({ pressed }) => ({ flexShrink: 1, marginRight: 'auto', height: 48, borderRadius: 24, paddingLeft: 18, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.surface, boxShadow: theme.shadow, opacity: pressed ? 0.5 : 1 })}
          >
            <Text numberOfLines={1} style={{ flexShrink: 1, color: theme.text, fontSize: 16, fontWeight: '600' }}>{model}</Text>
            <Icon name="down" color={theme.sub} size={18} />
          </Pressable>
          {id !== null && <IconButton tone="floating" icon="compose" label="새 대화" onPress={() => show(null)} />}
        </View>

        <View pointerEvents="box-none" onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, paddingTop: 28, paddingBottom: keyboard ? 8 : insets.bottom + 12, paddingHorizontal: expanded || images.length ? 12 : 24, gap: 10 }}>
          <Fade to="bottom" />
          {away && messages.length > 0 && <IconButton tone="floating" icon="arrowDown" label="맨 아래로" onPress={toBottom} style={{ position: 'absolute', top: -40, alignSelf: 'center' }} />}
          {!!(notice || problem || imageWarning) && <Text accessibilityLiveRegion="polite" style={{ color: theme.sub, fontSize: 13, lineHeight: 18, textAlign: 'center', paddingHorizontal: 12 }}>{notice || problem || imageWarning}</Text>}
          {!hasKey && !answering ? (
            <Button title="설정에서 API 키 넣기" onPress={() => router.push('/settings')} />
          ) : (
            <View style={{ backgroundColor: theme.surface, borderRadius: 28, boxShadow: theme.shadow }}>
              {images.length > 0 && (
                <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: 8, paddingBottom: 0 }}>
                  {images.map((uri, i) => (
                    <View key={i}>
                      <Image source={{ uri }} style={{ width: 112, height: 112, borderRadius: 20 }} />
                      <IconButton tone="badge" icon="close" label={`사진 ${i + 1} 빼기`} onPress={() => setImages(images.filter((_, n) => n !== i))} style={{ position: 'absolute', right: -4, top: -4 }} />
                    </View>
                  ))}
                </ScrollView>
              )}
              <Field
                value={text}
                onChangeText={setText}
                multiline
                placeholder="메시지 입력"
                accessibilityLabel="메시지 입력"
                style={{ lineHeight: 24, maxHeight: 168, paddingVertical: 14, marginLeft: expanded ? 18 : 52, marginRight: expanded ? 18 : 56, marginBottom: expanded ? 40 : 0 }}
              />
              <View pointerEvents="box-none" style={{ position: 'absolute', left: 4, right: 4, bottom: 2, flexDirection: 'row', justifyContent: 'space-between' }}>
                <IconButton icon="plus" label="사진 첨부" disabled={!canRead || picking || images.length >= MAX_IMAGES} onPress={attach} />
                {answering ? (
                  <IconButton tone="accent" icon="stop" label="답변 중지" onPress={stop} />
                ) : (
                  <IconButton tone="accent" icon="send" label="보내기" disabled={(!text.trim() && !images.length) || picking || (!canRead && images.length > 0)} onPress={send} />
                )}
              </View>
            </View>
          )}
        </View>
      </View>

      <Drawer
        visible={drawer}
        currentId={id}
        onClose={() => setDrawer(false)}
        onOpen={show}
        onDeleted={(gone) => {
          if (gone !== id) return;
          setId(null);
          setDraftModel(null);
        }}
        onSettings={() => {
          setDrawer(false);
          router.push('/settings');
        }}
      />
      <ModelPicker visible={models} selected={model} onPick={pickModel} onClose={() => setModels(false)} />
    </KeyboardAvoidingView>
  );
}
