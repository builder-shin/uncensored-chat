import { setStringAsync } from 'expo-clipboard';
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, Text, View } from 'react-native';
import type { Message } from '@/lib/types';
import type { Theme } from '@/theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Markdown } from './Markdown';

type Props = { message: Message; theme: Theme; /** 생각 과정을 펴거나 접을 때 */ onToggle: () => void; /** 마지막 메시지이고 답변 중이 아닐 때만 준다 */ onRegenerate?: () => void };

function Waiting({ color }: { color: string }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([0.6, 1].map((toValue) => Animated.timing(pulse, { toValue, duration: 550, useNativeDriver: true }))),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View accessible accessibilityLabel="답변 기다리는 중" style={{ width: 16, height: 16, borderRadius: 8, marginVertical: 12, backgroundColor: color, transform: [{ scale: pulse }] }} />;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  return <IconButton tone="action" icon={copied ? 'check' : 'copy'} label={copied ? '복사함' : '답변 복사'} onPress={() => setStringAsync(text).then(() => setCopied(true), () => {})} />;
}

export const MessageItem = memo(function MessageItem({ message: m, theme, onToggle, onRegenerate }: Props) {
  const [open, setOpen] = useState(false);
  const live = m.status === 'streaming';
  const small = { color: theme.sub, fontSize: 15, lineHeight: 22 };

  if (m.role === 'user') {
    const size = m.images.length > 1 ? 128 : 208;
    return (
      <View style={{ paddingHorizontal: 16, paddingVertical: 10, alignItems: 'flex-end', gap: 6 }}>
        {m.images.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6, maxWidth: 270 }}>
            {m.images.map((uri, i) => (
              <Image key={i} source={{ uri }} accessibilityLabel={`보낸 사진 ${i + 1}`} style={{ width: size, height: size, borderRadius: 22 }} />
            ))}
          </View>
        )}
        {!!m.content && (
          <View style={{ maxWidth: '80%', backgroundColor: theme.bubble, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text selectable style={{ color: theme.onBubble, fontSize: 17, lineHeight: 25 }}>{m.content}</Text>
          </View>
        )}
        {onRegenerate && <IconButton tone="action" icon="refresh" label="다시 시도" onPress={onRegenerate} />}
      </View>
    );
  }

  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
      {!!m.reasoning && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => {
              onToggle();
              setOpen(!open);
            }}
            style={{ minHeight: 48, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 2 }}
          >
            <Text style={{ color: theme.sub, fontSize: 17 }}>{live && !m.content ? '생각 중' : '생각 과정'}</Text>
            <Icon name={open ? 'down' : 'right'} color={theme.sub} size={20} />
          </Pressable>
          {open && <Text selectable style={{ ...small, borderLeftWidth: 2, borderLeftColor: theme.border, paddingLeft: 14, marginBottom: 10 }}>{m.reasoning}</Text>}
        </>
      )}
      {live && !m.content && <Waiting color={theme.text} />}
      {!!m.content && <Markdown value={m.content} theme={theme} />}
      {m.status === 'stopped' && <Text style={{ ...small, marginTop: 4 }}>중단됨</Text>}
      {!!m.error && (m.status === 'error' || onRegenerate) && (
        <Text accessibilityLiveRegion="polite" style={{ ...small, color: theme.danger, borderWidth: 1, borderColor: theme.border, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, marginTop: 6 }}>{m.error}</Text>
      )}
      {!live && (!!m.content || onRegenerate) && (
        <View style={{ flexDirection: 'row', marginLeft: -10 }}>
          {!!m.content && <CopyButton text={m.content} />}
          {onRegenerate && <IconButton tone="action" icon="refresh" label={m.content ? '다시 받기' : '다시 시도'} onPress={onRegenerate} />}
        </View>
      )}
    </View>
  );
});
