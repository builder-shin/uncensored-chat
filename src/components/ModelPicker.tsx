import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cachedModels, refreshModels } from '@/lib/chat';
import { useTheme } from '@/theme';
import { IconButton } from './IconButton';

type Props = { visible: boolean; selected: string; onPick: (id: string) => void; onClose: () => void };

const price = (n: number) => `$${+n.toFixed(3)}`;

export function ModelPicker({ visible, selected, onPick, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [models, setModels] = useState(cachedModels);
  const [state, setState] = useState<'loading' | 'done' | 'failed'>('loading');

  const load = () => {
    setState('loading');
    refreshModels().then(
      () => {
        setModels(cachedModels());
        setState('done');
      },
      () => setState('failed'),
    );
  };
  useEffect(() => {
    if (!visible) return;
    setQuery('');
    load();
  }, [visible]);

  const found = models.filter((m) => m.id.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton icon="close" label="닫기" color={theme.text} onPress={onClose} />
          <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>모델 선택</Text>
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="모델 이름 검색"
          placeholderTextColor={theme.sub}
          accessibilityLabel="모델 이름 검색"
          autoCapitalize="none"
          autoCorrect={false}
          style={{ margin: 16, marginTop: 4, backgroundColor: theme.panel, color: theme.text, borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 16 }}
        />
        {state === 'failed' && (
          <Pressable accessibilityRole="button" onPress={load} style={{ paddingHorizontal: 16, minHeight: 48, justifyContent: 'center' }}>
            <Text style={{ color: theme.danger }}>모델 목록을 새로 읽지 못했습니다. 눌러서 다시 시도하세요.</Text>
          </Pressable>
        )}
        {state === 'loading' && !models.length && <ActivityIndicator color={theme.sub} style={{ margin: 24 }} />}
        <FlatList
          data={found}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          ListEmptyComponent={state === 'done' ? <Text style={{ color: theme.sub, padding: 16 }}>맞는 모델이 없습니다.</Text> : undefined}
          renderItem={({ item: m }) => (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: m.id === selected }}
              onPress={() => onPick(m.id)}
              style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: m.id === selected ? theme.panel : undefined }}
            >
              <Text style={{ color: theme.text, fontSize: 16 }}>{m.id}</Text>
              <Text style={{ color: theme.sub, fontSize: 13, marginTop: 3 }}>
                {`입력 ${price(m.promptPerMillion)} · 출력 ${price(m.completionPerMillion)} / 100만 토큰${m.image ? ' · 사진 가능' : ''}`}
              </Text>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}
