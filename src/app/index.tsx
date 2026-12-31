import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { FlatList, Image, KeyboardAvoidingView, type NativeScrollEvent, type NativeSyntheticEvent, PermissionsAndroid, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Drawer } from '@/components/Drawer';
import { IconButton } from '@/components/IconButton';
import { MessageItem } from '@/components/MessageItem';
import { ModelPicker } from '@/components/ModelPicker';
import { useBottomInset } from '@/components/useBottomInset';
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
  const bottom = useBottomInset();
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

  const checkBottom = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    atBottom.current = e.contentOffset.y + e.layoutMeasurement.height >= e.contentSize.height - 40;
  };
  const follow = () => atBottom.current && list.current?.scrollToEnd({ animated: false });
  const regenerate = useCallback(() => {
    atBottom.current = true;
    if (id) chat.regenerate(id);
  }, [id]);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: theme.border, paddingHorizontal: 4 }}>
        <IconButton icon="menu" label="이전 대화 열기" color={theme.text} onPress={() => setDrawer(true)} />
        <Pressable accessibilityRole="button" accessibilityLabel={`모델 ${model}, 바꾸기`} onPress={() => setModels(true)} style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
          <Text numberOfLines={1} style={{ color: theme.text, fontSize: 15, fontWeight: '600', textAlign: 'center' }}>{`${model} ▾`}</Text>
        </Pressable>
        <IconButton icon="plus" label="새 대화" color={theme.text} onPress={() => show(null)} />
      </View>

      {messages.length ? (
        <FlatList
          ref={list}
          key={id}
          data={messages}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ paddingVertical: 8 }}
          keyboardShouldPersistTaps="handled"
          // 글이 늘며 생기는 스크롤과 섞이지 않게, 손으로 움직였을 때만 따라갈지 정한다.
          onScrollBeginDrag={() => (atBottom.current = false)}
          onScrollEndDrag={checkBottom}
          onMomentumScrollEnd={checkBottom}
          onContentSizeChange={follow}
          onLayout={follow}
          renderItem={({ item, index }) => (
            <MessageItem message={item} theme={theme} onRegenerate={!answering && index === messages.length - 1 ? regenerate : undefined} />
          )}
        />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: theme.sub, fontSize: 18 }}>무엇이 궁금하신가요?</Text>
        </View>
      )}

      <View style={{ padding: 8, paddingBottom: bottom + 8, gap: 8 }}>
        {!!(notice || problem || imageWarning) && <Text accessibilityLiveRegion="polite" style={{ color: theme.sub, fontSize: 13, paddingHorizontal: 8 }}>{notice || problem || imageWarning}</Text>}
        {!hasKey && !answering ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} style={{ backgroundColor: theme.accent, borderRadius: 24, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: theme.onAccent, fontSize: 16, fontWeight: '600' }}>설정에서 API 키 넣기</Text>
          </Pressable>
        ) : (
          <>
            {images.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 8 }}>
                {images.map((uri, i) => (
                  <View key={i}>
                    <Image source={{ uri }} style={{ width: 72, height: 72, borderRadius: 10 }} />
                    <IconButton icon="close" label={`사진 ${i + 1} 빼기`} color="#ffffff" onPress={() => setImages(images.filter((_, n) => n !== i))} style={{ position: 'absolute', right: 0, top: 0, width: 32, height: 32, backgroundColor: 'rgba(0,0,0,0.6)' }} />
                  </View>
                ))}
              </View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: theme.panel, borderRadius: 26, padding: 2 }}>
              <IconButton icon="image" label="사진 첨부" color={theme.sub} disabled={!canRead || picking || images.length >= MAX_IMAGES} onPress={attach} />
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                placeholder="메시지 입력"
                placeholderTextColor={theme.sub}
                accessibilityLabel="메시지 입력"
                style={{ flex: 1, color: theme.text, fontSize: 16, lineHeight: 22, maxHeight: 150, paddingVertical: 12 }}
              />
              {answering ? (
                <IconButton icon="stop" label="답변 중지" color={theme.onAccent} onPress={stop} style={{ backgroundColor: theme.accent }} />
              ) : (
                <IconButton
                  icon="send"
                  label="보내기"
                  color={theme.onAccent}
                  disabled={(!text.trim() && !images.length) || picking || (!canRead && images.length > 0)}
                  onPress={send}
                  style={{ backgroundColor: theme.accent }}
                />
              )}
            </View>
          </>
        )}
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
