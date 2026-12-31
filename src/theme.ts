import { useColorScheme } from 'react-native';

// 흰색, 검은색, 회색만 쓴다.
const light = {
  bg: '#ffffff', fade: '#ffffff00', surface: '#ffffff', panel: '#f3f3f3', border: '#e8e8e8', settings: '#f4f4f4',
  text: '#0d0d0d', sub: '#6b6b6b', bubble: '#f0f0f0',
  accent: '#0d0d0d', onAccent: '#ffffff', off: '#b3b3b3', shadow: '0 2px 16px rgba(0,0,0,0.10)',
};
const dark: typeof light = {
  bg: '#000000', fade: '#00000000', surface: '#212121', panel: '#2b2b2b', border: '#383838', settings: '#000000',
  text: '#f5f5f5', sub: '#a6a6a6', bubble: '#2b2b2b',
  accent: '#f5f5f5', onAccent: '#0d0d0d', off: '#6b6b6b', shadow: '0 0 0 1px #383838',
};

export type Theme = typeof light;
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);
