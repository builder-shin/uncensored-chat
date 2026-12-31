import { useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { removeConversation } from '@/lib/chat';
import { listConversations } from '@/lib/db';
import type { Conversation } from '@/lib/types';
import { useTheme } from '@/theme';
import { Button } from './Button';
import { Confirm } from './Confirm';
import { IconButton } from './IconButton';
import { Overlay } from './Overlay';
import { useBalance } from './useBalance';

type Props = { visible: boolean; currentId: number | null; onClose: () => void; onOpen: (id: number | null) => void; onDeleted: (id: number) => void; onSettings: () => void };

export function Drawer({ visible, currentId, onClose, onOpen, onDeleted, onSettings }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Conversation[]>([]);
  const [deleting, setDeleting] = useState<Conversation | null>(null);
  const balance = useBalance(visible);

  useEffect(() => {
    if (visible) setItems(listConversations());
  }, [visible]);

  const remove = () => {
    if (!deleting) return;
    removeConversation(deleting.id);
    setItems(listConversations());
    onDeleted(deleting.id);
    setDeleting(null);
  };

  return (
    <Overlay visible={visible} from="left" closeLabel="메뉴 닫기" onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 12, paddingTop: 8, paddingBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.text, fontSize: 21, fontWeight: '700' }}>Uncensored Chat</Text>
          <Text style={{ color: theme.sub, fontSize: 14, marginTop: 2 }}>{balance}</Text>
        </View>
        <IconButton tone="floating" icon="settings" label="설정" onPress={onSettings} />
      </View>
      <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 16, fontWeight: '700', paddingHorizontal: 20, paddingVertical: 10 }}>이전 대화</Text>
      <FlatList
        data={items}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: insets.bottom + 88 }}
        ListEmptyComponent={<Text style={{ color: theme.sub, fontSize: 16, padding: 12 }}>아직 대화가 없습니다.</Text>}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="길게 누르면 삭제합니다"
            accessibilityState={{ selected: item.id === currentId }}
            accessibilityActions={[{ name: 'longpress', label: '삭제' }]}
            onAccessibilityAction={() => setDeleting(item)}
            onPress={() => onOpen(item.id)}
            onLongPress={() => setDeleting(item)}
            style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, backgroundColor: pressed || item.id === currentId ? theme.panel : undefined })}
          >
            <Text numberOfLines={1} style={{ color: theme.text, fontSize: 17 }}>{item.title}</Text>
          </Pressable>
        )}
      />
      <View style={{ position: 'absolute', right: 16, bottom: insets.bottom + 16, borderRadius: 24, boxShadow: theme.shadow }}>
        <Button icon="compose" title="새 대화" onPress={() => onOpen(null)} />
      </View>
      <Confirm visible={!!deleting} title="대화 삭제" message={`"${deleting?.title}" 대화를 삭제할까요?\n되돌릴 수 없습니다.`} onConfirm={remove} onCancel={() => setDeleting(null)} />
    </Overlay>
  );
}
