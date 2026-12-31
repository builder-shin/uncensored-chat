import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@/theme';

/** 설정 화면의 묶음: 위에 제목, 둥근 카드, 아래에 설명. */
export function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View>
      <Text accessibilityRole="header" style={{ color: theme.sub, fontSize: 15, fontWeight: '600', marginLeft: 16, marginBottom: 8 }}>{title}</Text>
      <View style={{ backgroundColor: theme.surface, borderRadius: 24, overflow: 'hidden' }}>{children}</View>
      {!!note && <Text style={{ color: theme.sub, fontSize: 13, lineHeight: 18, marginHorizontal: 16, marginTop: 8 }}>{note}</Text>}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: 1, marginHorizontal: 16, backgroundColor: useTheme().border }} />;
}
