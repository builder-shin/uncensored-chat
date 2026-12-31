import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 키보드가 떠 있으면 내비게이션 막대가 가려지므로 아래 여백을 뺀다. */
export function useBottomInset() {
  const { bottom } = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', () => setKeyboard(true)), Keyboard.addListener('keyboardDidHide', () => setKeyboard(false))];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return keyboard ? 0 : bottom;
}
