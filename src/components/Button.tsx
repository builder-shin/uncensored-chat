import { Pressable, Text } from 'react-native';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

type Props = { title: string; onPress: () => void; icon?: IconName; tone?: 'accent' | 'quiet' | 'danger'; disabled?: boolean };

/** 글자가 있는 알약 모양 버튼. */
export function Button({ title, onPress, icon, tone = 'accent', disabled }: Props) {
  const theme = useTheme();
  const color = tone === 'accent' ? theme.onAccent : tone === 'danger' ? theme.danger : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48, borderRadius: 24, paddingHorizontal: 20, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
        backgroundColor: tone !== 'accent' ? theme.panel : disabled ? theme.off : theme.accent, opacity: pressed ? 0.6 : 1,
      })}
    >
      {icon && <Icon name={icon} color={color} size={20} />}
      <Text style={{ color, fontSize: 16, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
}
