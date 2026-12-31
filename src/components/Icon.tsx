import Svg, { Path } from 'react-native-svg';

const paths = {
  menu: 'M4 8.5h16M4 15.5h10',
  plus: 'M12 5v14M5 12h14',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  back: 'M14.5 5.5L8 12l6.5 6.5',
  down: 'M7 10l5 5 5-5',
  right: 'M10 7l5 5-5 5',
  arrowDown: 'M12 5v14M6 13l6 6 6-6',
  send: 'M12 19V5.5M6 11.5l6-6 6 6',
  stop: 'M8.5 8h7a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5h-7a.5.5 0 0 1-.5-.5v-7a.5.5 0 0 1 .5-.5z',
  compose: 'M12 4.5H8A3.5 3.5 0 0 0 4.5 8v8A3.5 3.5 0 0 0 8 19.5h8a3.5 3.5 0 0 0 3.5-3.5v-4M17.6 3.9a1.8 1.8 0 0 1 2.5 2.5l-7.4 7.4-3.3.8.8-3.3z',
  copy: 'M10.5 8.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM5.5 15.5a1 1 0 0 1-1-1v-8a2 2 0 0 1 2-2h8a1 1 0 0 1 1 1',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  refresh: 'M19.5 5v4.5H15M4.5 19v-4.5H9M18.8 9.5A7.5 7.5 0 0 0 5.6 8.2M5.2 14.5a7.5 7.5 0 0 0 13.2 1.3',
  search: 'M10.8 17.1a6.3 6.3 0 1 0 0-12.6 6.3 6.3 0 0 0 0 12.6zM15.5 15.5l4 4',
  settings: 'M4 7.5h8M17 7.5h3M4 16.5h3M12 16.5h8M14.5 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9.5 19a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
};

export type IconName = keyof typeof paths;

export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <Path d={paths[name]} fill={name === 'stop' ? color : 'none'} />
    </Svg>
  );
}
