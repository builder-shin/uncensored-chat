import { Text, View } from 'react-native';
import { useTheme } from '@/theme';
import { Button } from './Button';
import { Overlay } from './Overlay';

type Props = { visible: boolean; title: string; message: string; onConfirm: () => void; onCancel: () => void };

/** 되돌릴 수 없는 삭제를 확인받는 창. */
export function Confirm({ visible, title, message, onConfirm, onCancel }: Props) {
  const theme = useTheme();
  return (
    <Overlay visible={visible} from="center" closeLabel="창 닫기" onClose={onCancel}>
      <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 20, fontWeight: '700' }}>{title}</Text>
      <Text style={{ color: theme.sub, fontSize: 16, lineHeight: 24, marginTop: 8, marginBottom: 24 }}>{message}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
        <Button title="취소" tone="quiet" onPress={onCancel} />
        <Button title="삭제" tone="danger" onPress={onConfirm} />
      </View>
    </Overlay>
  );
}
