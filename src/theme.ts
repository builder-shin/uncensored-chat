import { useColorScheme } from 'react-native';

const light = { bg: '#ffffff', panel: '#f4f4f5', border: '#e4e4e7', text: '#18181b', sub: '#63636b', accent: '#e11d48', onAccent: '#ffffff', danger: '#b91c1c' };
const dark: typeof light = { bg: '#18181b', panel: '#27272a', border: '#3f3f46', text: '#f4f4f5', sub: '#a1a1aa', accent: '#e11d48', onAccent: '#ffffff', danger: '#fca5a5' };

export type Theme = typeof light;
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);
