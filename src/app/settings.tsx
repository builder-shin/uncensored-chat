import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Card, Divider } from '@/components/Card';
import { Confirm } from '@/components/Confirm';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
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
  const [deleting, setDeleting] = useState(false);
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

  const remove = () => {
    setDeleting(false);
    deleteKey().then(() => setChecked((n) => n + 1), () => setError('키를 지우지 못했습니다.'));
  };

  const row = { minHeight: 56, paddingHorizontal: 16, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.settings, paddingTop: insets.top }}>
      <View style={{ marginHorizontal: 12, marginTop: 8, marginBottom: 12, justifyContent: 'center' }}>
        <Text accessibilityRole="header" style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', color: theme.text, fontSize: 18, fontWeight: '700' }}>설정</Text>
        <IconButton tone="floating" icon="back" label="뒤로" onPress={() => router.back()} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 12, paddingBottom: insets.bottom + 24, gap: 28 }}>
        <Card title="API 키">
          <View style={{ ...row, paddingRight: 8, paddingVertical: 8 }}>
            <Field
              value={input}
              onChangeText={setInput}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              importantForAutofill="no"
              placeholder={hasKey ? '저장됨 (바꾸려면 새 키 입력)' : 'ou-로 시작하는 키'}
              accessibilityLabel="API 키"
              style={{ flex: 1, minHeight: 48, paddingVertical: 0 }}
            />
            {!!input.trim() && <Button title="저장" onPress={save} />}
          </View>
          {!!error && <Text accessibilityLiveRegion="polite" style={{ color: theme.danger, fontSize: 15, paddingHorizontal: 16, paddingBottom: 14 }}>{error}</Text>}
          <Divider />
          <View style={row}>
            <Text style={{ color: theme.text, fontSize: 17 }}>{balance}</Text>
          </View>
          {hasKey && (
            <>
              <Divider />
              <Pressable accessibilityRole="button" onPress={() => setDeleting(true)} style={({ pressed }) => ({ ...row, backgroundColor: pressed ? theme.panel : undefined })}>
                <Text style={{ color: theme.danger, fontSize: 17 }}>키 삭제</Text>
              </Pressable>
            </>
          )}
        </Card>

        <Card title="기본 모델" note="새 대화에 적용됩니다.">
          <Pressable accessibilityRole="button" accessibilityLabel={`기본 모델 ${model}, 바꾸기`} onPress={() => setPicker(true)} style={({ pressed }) => ({ ...row, backgroundColor: pressed ? theme.panel : undefined })}>
            <Text style={{ flex: 1, color: theme.text, fontSize: 17 }}>{model}</Text>
            <Icon name="right" color={theme.sub} size={20} />
          </Pressable>
        </Card>

        <Card title="시스템 프롬프트" note="쓰는 대로 저장되고, 모든 대화의 다음 메시지부터 적용됩니다.">
          <Field
            value={system}
            onChangeText={(v) => {
              setSystem(v);
              setSetting('system', v);
            }}
            multiline
            textAlignVertical="top"
            placeholder="예: 항상 한국어로 답해 주세요."
            accessibilityLabel="시스템 프롬프트"
            style={{ minHeight: 132, paddingHorizontal: 16, paddingVertical: 16, lineHeight: 25 }}
          />
        </Card>
      </ScrollView>
      <Confirm visible={deleting} title="API 키 삭제" message={'이 휴대폰에 저장된 키를 지울까요?\n대화 기록은 남습니다.'} onConfirm={remove} onCancel={() => setDeleting(false)} />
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
