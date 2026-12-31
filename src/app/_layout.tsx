import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { refreshModels } from '@/lib/chat';
import { recover } from '@/lib/db';
import { useTheme } from '@/theme';

recover();
// 어떤 모델이 사진을 읽는지 미리 알아 둔다. 실패하면 저장해 둔 목록을 쓴다.
refreshModels().catch(() => {});

export default function Layout() {
  const theme = useTheme();
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />
    </>
  );
}
