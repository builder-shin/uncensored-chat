import { useEffect, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { removeConversation } from '@/lib/chat';
import { listConversations } from '@/lib/db';
import type { Conversation } from '@/lib/types';
import { useTheme } from '@/theme';
import { useBalance } from './useBalance';
import { IconButton } from './IconButton';

type Props = { visible: boolean; currentId: number | null; onClose: () => void; onOpen: (id: number) => void; onDeleted: (id: number) => void; onSettings: () => void };

export function Drawer({ visible, currentId, onClose, onOpen, onDeleted, onSettings }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Conversation[]>([]);
  const balance = useBalance(visible);

  useEffect(() => {
    if (visible) setItems(listConversations());
  }, [visible]);

  const confirmDelete = (c: Conversation) =>
    Alert.alert('대화 삭제', `"${c.title}" 대화를 삭제할까요? 되돌릴 수 없습니다.`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () => {
          removeConversation(c.id);
          setItems(listConversations());
          onDeleted(c.id);
        },
      },
    ]);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.5)' }}>
        <View style={{ width: '82%', maxWidth: 360, backgroundColor: theme.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 18, fontWeight: '700', padding: 16 }}>이전 대화</Text>
          <FlatList
            style={{ flex: 1 }}
            data={items}
            keyExtractor={(c) => String(c.id)}
            ListEmptyComponent={<Text style={{ color: theme.sub, padding: 16 }}>아직 대화가 없습니다.</Text>}
            renderItem={({ item }) => (
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: item.id === currentId ? theme.panel : undefined }}>
                <Pressable accessibilityRole="button" onPress={() => onOpen(item.id)} style={{ flex: 1, paddingVertical: 10, paddingLeft: 16 }}>
                  <Text numberOfLines={1} style={{ color: theme.text, fontSize: 16 }}>{item.title}</Text>
                  <Text numberOfLines={1} style={{ color: theme.sub, fontSize: 13, marginTop: 2 }}>{item.model}</Text>
                </Pressable>
                <IconButton icon="trash" label={`${item.title} 삭제`} color={theme.sub} onPress={() => confirmDelete(item)} />
              </View>
            )}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: theme.border, paddingLeft: 16 }}>
            <Text style={{ flex: 1, color: theme.sub, fontSize: 15 }}>{balance}</Text>
            <Pressable accessibilityRole="button" onPress={onSettings} style={{ minHeight: 56, paddingHorizontal: 16, justifyContent: 'center' }}>
              <Text style={{ color: theme.text, fontSize: 16, fontWeight: '600' }}>설정</Text>
            </Pressable>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="메뉴 닫기" style={{ flex: 1 }} onPress={onClose} />
      </View>
    </Modal>
  );
}
