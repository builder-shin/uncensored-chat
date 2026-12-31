import { useColorScheme } from 'react-native';

const light = {
  bg: '#ffffff', fade: '#ffffff00', surface: '#ffffff', panel: '#f3f3f3', border: '#e8e8e8', settings: '#f4f4f4',
  text: '#0d0d0d', sub: '#6b6b6b', bubble: '#e5f3ff', onBubble: '#0b5cad',
  accent: '#0b74ee', onAccent: '#ffffff', off: '#8f8f8f', danger: '#d1242f', shadow: '0 2px 16px rgba(0,0,0,0.10)',
};
const dark: typeof light = {
  bg: '#000000', fade: '#00000000', surface: '#212121', panel: '#2b2b2b', border: '#383838', settings: '#000000',
  text: '#f5f5f5', sub: '#a6a6a6', bubble: '#0c2f52', onBubble: '#cfe6ff',
  accent: '#0b74ee', onAccent: '#ffffff', off: '#4d4d4d', danger: '#ff7b72', shadow: '0 0 0 1px #383838',
};

export type Theme = typeof light;
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);
