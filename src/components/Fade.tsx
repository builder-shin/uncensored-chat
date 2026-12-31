import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';

/** 떠 있는 버튼 뒤로 글이 서서히 사라지게 한다. */
export function Fade({ to }: { to: 'top' | 'bottom' }) {
  const theme = useTheme();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundImage: `linear-gradient(to ${to}, ${theme.fade}, ${theme.bg} 28px)` }]} />;
}
