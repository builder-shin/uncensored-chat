import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/IconButton';
import { ModelPicker } from '@/components/ModelPicker';
import { useBalance } from '@/components/useBalance';
import { defaultModel } from '@/lib/chat';
import { getSetting, setSetting } from '@/lib/db';
import { deleteKey, loadKey, saveKey } from '@/lib/key';
import { useTheme } from '@/theme';

export default function Settings() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [hasKey, setHasKey] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [model, setModel] = useState(defaultModel);
  const [picker, setPicker] = useState(false);
  const [system, setSystem] = useState(() => getSetting('system'));
  const [checked, setChecked] = useState(1);
  const balance = useBalance(checked);

  useEffect(() => {
    loadKey().then((k) => setHasKey(!!k), () => setError('저장된 키를 읽지 못했습니다. 키를 다시 넣어 주세요.'));
  }, [checked]);

  const save = async () => {
    try {
      await saveKey(input);
      setInput('');
      setError('');
      setChecked((n) => n + 1);
    } catch (e) {
      setError((e as Error).message.startsWith('ou-') ? (e as Error).message : '키를 저장하지 못했습니다.');
    }
  };

  const remove = () =>
    Alert.alert('API 키 삭제', '이 휴대폰에 저장된 키를 지울까요? 대화 기록은 남습니다.', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteKey().then(() => setChecked((n) => n + 1), () => setError('키를 지우지 못했습니다.')) },
    ]);

  const label = { color: theme.text, fontSize: 16, fontWeight: '600' as const, marginBottom: 8 };
  const field = { backgroundColor: theme.panel, color: theme.text, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, fontSize: 16 };
  const button = { minHeight: 48, justifyContent: 'center' as const, paddingHorizontal: 16 };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
        <IconButton icon="back" label="뒤로" color={theme.text} onPress={() => router.back()} />
        <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>설정</Text>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 28 }}>
        <View>
          <Text style={label}>API 키</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <TextInput
              value={input}
              onChangeText={setInput}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              importantForAutofill="no"
              placeholder={hasKey ? '저장됨 (바꾸려면 새 키 입력)' : 'ou-로 시작하는 키'}
              placeholderTextColor={theme.sub}
              accessibilityLabel="API 키"
              style={{ ...field, flex: 1 }}
            />
            <Pressable accessibilityRole="button" disabled={!input.trim()} onPress={save} style={{ ...button, opacity: input.trim() ? 1 : 0.4 }}>
              <Text style={{ color: theme.text, fontSize: 16, fontWeight: '600' }}>저장</Text>
            </Pressable>
          </View>
          {!!error && <Text accessibilityLiveRegion="polite" style={{ color: theme.danger, marginTop: 6 }}>{error}</Text>}
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
            <Text style={{ flex: 1, color: theme.sub, fontSize: 15 }}>{balance}</Text>
            {hasKey && (
              <Pressable accessibilityRole="button" onPress={remove} style={button}>
                <Text style={{ color: theme.danger, fontSize: 15 }}>키 삭제</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View>
          <Text style={label}>기본 모델</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`기본 모델 ${model}, 바꾸기`} onPress={() => setPicker(true)} style={{ ...field, justifyContent: 'center' }}>
            <Text style={{ color: theme.text, fontSize: 16 }}>{model}</Text>
          </Pressable>
          <Text style={{ color: theme.sub, fontSize: 13, marginTop: 6 }}>새 대화에 적용됩니다.</Text>
        </View>

        <View>
          <Text style={label}>시스템 프롬프트</Text>
          <TextInput
            value={system}
            onChangeText={(v) => {
              setSystem(v);
              setSetting('system', v);
            }}
            multiline
            textAlignVertical="top"
            placeholder="예: 항상 한국어로 답해 주세요."
            placeholderTextColor={theme.sub}
            accessibilityLabel="시스템 프롬프트"
            style={{ ...field, minHeight: 120, paddingVertical: 12, lineHeight: 23 }}
          />
          <Text style={{ color: theme.sub, fontSize: 13, marginTop: 6 }}>쓰는 대로 저장되고, 모든 대화의 다음 메시지부터 적용됩니다.</Text>
        </View>
      </ScrollView>
      <ModelPicker
        visible={picker}
        selected={model}
        onClose={() => setPicker(false)}
        onPick={(id) => {
          setSetting('model', id);
          setModel(id);
          setPicker(false);
        }}
      />
    </KeyboardAvoidingView>
  );
}
