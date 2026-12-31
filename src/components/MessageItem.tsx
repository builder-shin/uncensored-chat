import { memo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import type { Message } from '@/lib/types';
import type { Theme } from '@/theme';
import { Markdown } from './Markdown';

type Props = { message: Message; theme: Theme; /** 마지막 메시지이고 답변 중이 아닐 때만 준다 */ onRegenerate?: () => void };

export const MessageItem = memo(function MessageItem({ message: m, theme, onRegenerate }: Props) {
  const [open, setOpen] = useState(false);
  const live = m.status === 'streaming';
  const small = { color: theme.sub, fontSize: 14, lineHeight: 20 };
  const action = onRegenerate && (
    <Pressable accessibilityRole="button" onPress={onRegenerate} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', minHeight: 48, justifyContent: 'center' }}>
      <Text style={{ ...small, textDecorationLine: 'underline' }}>{m.role === 'assistant' && m.content ? '다시 받기' : '다시 시도'}</Text>
    </Pressable>
  );

  if (m.role === 'user') {
    return (
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: theme.panel, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}>
          {m.images.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {m.images.map((uri, i) => (
                <Image key={i} source={{ uri }} accessibilityLabel={`보낸 사진 ${i + 1}`} style={{ width: 120, height: 120, borderRadius: 10 }} />
              ))}
            </View>
          )}
          {!!m.content && <Text selectable style={{ color: theme.text, fontSize: 16, lineHeight: 24 }}>{m.content}</Text>}
        </View>
        {action}
      </View>
    );
  }

  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
      {!!m.reasoning && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen(!open)}
            style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <Text style={small}>{`${open ? '▾' : '▸'} ${live && !m.content ? '생각 중' : '생각 과정'}`}</Text>
            {live && !m.content && <ActivityIndicator size="small" color={theme.sub} />}
          </Pressable>
          {open && <Text selectable style={{ ...small, borderLeftWidth: 2, borderLeftColor: theme.border, paddingLeft: 12, marginBottom: 8 }}>{m.reasoning}</Text>}
        </>
      )}
      {live && !m.content && !m.reasoning && <ActivityIndicator accessibilityLabel="답변 기다리는 중" color={theme.sub} style={{ alignSelf: 'flex-start', marginVertical: 12 }} />}
      {!!m.content && <Markdown value={m.content} theme={theme} />}
      {m.status === 'stopped' && <Text style={{ ...small, marginTop: 4 }}>중단됨</Text>}
      {!!m.error && (m.status === 'error' || onRegenerate) && <Text accessibilityLiveRegion="polite" style={{ ...small, color: theme.danger, marginTop: 4 }}>{m.error}</Text>}
      {action}
    </View>
  );
});
