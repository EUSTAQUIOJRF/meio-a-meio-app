import Svg, { Ellipse, Line } from 'react-native-svg';
import { useTheme } from '@/lib/theme';

/** Os dois zeros e a barra do logo, para o estado "zero a zero". */
export function ZeroLogo({ width = 180 }: { width?: number }) {
  const { c } = useTheme();
  return (
    <Svg width={width} height={(width * 128) / 220} viewBox="0 -4 220 128">
      <Ellipse cx="58" cy="62" rx="36" ry="52" fill="none" stroke={c.text} strokeWidth="14" />
      <Ellipse cx="162" cy="62" rx="36" ry="52" fill="none" stroke={c.amber} strokeWidth="14" />
      <Line x1="128" y1="8" x2="92" y2="116" stroke={c.accent} strokeWidth="9" strokeLinecap="round" />
    </Svg>
  );
}
