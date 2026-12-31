import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cachedModels, refreshModels } from '@/lib/chat';
import { useTheme } from '@/theme';
import { Field } from './Field';
import { Icon } from './Icon';
import { Overlay } from './Overlay';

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
    <Overlay visible={visible} from="bottom" closeLabel="닫기" onClose={onClose}>
      <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 17, fontWeight: '700', textAlign: 'center', paddingBottom: 14 }}>모델 선택</Text>
      <View style={{ marginHorizontal: 16, marginBottom: 8, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 24, backgroundColor: theme.panel }}>
        <Icon name="search" color={theme.sub} size={20} />
        <Field
          value={query}
          onChangeText={setQuery}
          placeholder="모델 이름 검색"
          accessibilityLabel="모델 이름 검색"
          autoCapitalize="none"
          autoCorrect={false}
          style={{ flex: 1, height: 48 }}
        />
      </View>
      {state === 'failed' && (
        <Pressable accessibilityRole="button" onPress={load} style={{ paddingHorizontal: 20, minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ color: theme.danger }}>모델 목록을 새로 읽지 못했습니다. 눌러서 다시 시도하세요.</Text>
        </Pressable>
      )}
      {state === 'loading' && !models.length && <ActivityIndicator color={theme.sub} style={{ margin: 24 }} />}
      <FlatList
        data={found}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: insets.bottom + 16 }}
        ListEmptyComponent={state === 'done' ? <Text style={{ color: theme.sub, fontSize: 16, padding: 12 }}>맞는 모델이 없습니다.</Text> : undefined}
        renderItem={({ item: m }) => (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: m.id === selected }}
            onPress={() => onPick(m.id)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16, backgroundColor: pressed ? theme.panel : undefined })}
          >
            <View style={{ width: 22 }}>{m.id === selected && <Icon name="check" color={theme.text} size={22} />}</View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text, fontSize: 17 }}>{m.id}</Text>
              <Text style={{ color: theme.sub, fontSize: 14, lineHeight: 20, marginTop: 2 }}>
                {`입력 ${price(m.promptPerMillion)} · 출력 ${price(m.completionPerMillion)} / 100만 토큰${m.image ? ' · 사진 가능' : ''}`}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </Overlay>
  );
}
