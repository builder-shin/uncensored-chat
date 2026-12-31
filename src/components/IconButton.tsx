import { Pressable, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';

/** plain 배경 없음, floating 떠 있는 흰 원, accent 보내기·중지, action 답변 아래 작은 아이콘, badge 사진 위의 작은 원 */
type Tone = 'plain' | 'floating' | 'accent' | 'action' | 'badge';
type Props = { icon: IconName; label: string; onPress: () => void; tone?: Tone; disabled?: boolean; style?: ViewStyle };

const sizes: Record<Tone, [circle: number, icon: number]> = { plain: [48, 24], floating: [48, 24], accent: [36, 22], action: [40, 19], badge: [24, 15] };

/** 보이는 원의 크기와 관계없이 누르는 영역은 48px(action만 폭 40px)이다. */
export function IconButton({ icon, label, onPress, tone = 'plain', disabled, style }: Props) {
  const theme = useTheme();
  const [circle, size] = sizes[tone];
  const color = { plain: theme.text, floating: theme.text, accent: theme.onAccent, action: theme.sub, badge: '#ffffff' }[tone];
  const fill: ViewStyle = {
    plain: {},
    action: {},
    floating: { backgroundColor: theme.surface, boxShadow: theme.shadow },
    accent: { backgroundColor: disabled ? theme.off : theme.accent },
    badge: { backgroundColor: 'rgba(0,0,0,0.6)' },
  }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { width: tone === 'action' ? 40 : 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : disabled && tone !== 'accent' ? 0.35 : 1 },
        style,
      ]}
    >
      <View style={[{ width: circle, height: circle, borderRadius: circle / 2, alignItems: 'center', justifyContent: 'center' }, fill]}>
        <Icon name={icon} color={color} size={size} />
      </View>
    </Pressable>
  );
}
