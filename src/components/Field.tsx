import { TextInput, type TextInputProps } from 'react-native';
import { useTheme } from '@/theme';

/** 모든 입력칸의 글자, 안내 문구, 커서 색을 맞춘다. */
export function Field({ style, ...props }: TextInputProps) {
  const theme = useTheme();
  return <TextInput placeholderTextColor={theme.sub} cursorColor={theme.accent} selectionColor={`${theme.accent}55`} {...props} style={[{ color: theme.text, fontSize: 17, paddingHorizontal: 0 }, style]} />;
}
