import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';

type Props = { visible: boolean; from: 'left' | 'bottom' | 'center'; closeLabel: string; onClose: () => void; children: ReactNode };

/** 화면 위에 뜨는 것의 공통 틀. left 메뉴, bottom 끌어내려 닫는 시트, center 확인 창. */
export function Overlay({ visible, from, closeLabel, onClose, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const shown = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  // 닫히는 동안에도 마지막 내용을 보여 준다.
  const last = useRef(children);
  if (visible) last.current = children;

  const move = (toValue: number, done?: () => void) =>
    Animated.timing(shown, { toValue, duration: toValue ? 260 : 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(({ finished }) => finished && done?.());
  useEffect(() => move(visible ? 1 : 0, () => !visible && setMounted(false)), [visible]);

  const sheet = height * 0.85;
  const drag = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderMove: (_, g) => shown.setValue(1 - Math.max(0, g.dy) / sheet),
        onPanResponderRelease: (_, g) => (g.dy > 100 || g.vy > 0.8 ? onClose() : move(1)),
        onPanResponderTerminate: () => move(1),
      }),
    [sheet, onClose],
  );

  const slide = (size: number) => shown.interpolate({ inputRange: [0, 1], outputRange: [size, 0] });
  const panel = {
    left: { width: Math.min(width * 0.86, 380), flex: 1, paddingTop: insets.top, backgroundColor: theme.bg, transform: [{ translateX: slide(-width) }] },
    bottom: { height: sheet, flexShrink: 1, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' as const, backgroundColor: theme.surface, transform: [{ translateY: slide(height) }] },
    center: { width: '100%' as const, maxWidth: 360, alignSelf: 'center' as const, borderRadius: 28, padding: 24, backgroundColor: theme.surface, opacity: shown, transform: [{ scale: shown.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] },
  }[from];

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)', opacity: shown }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={{ flex: 1, justifyContent: from === 'center' ? 'center' : 'flex-end', padding: from === 'center' ? 24 : 0, paddingTop: from === 'left' ? 0 : insets.top + 8 }}>
        <Animated.View style={panel}>
          {from === 'bottom' && (
            <View {...drag.panHandlers} style={{ height: 28, alignItems: 'center', paddingTop: 10 }}>
              <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: theme.border }} />
            </View>
          )}
          {last.current}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
