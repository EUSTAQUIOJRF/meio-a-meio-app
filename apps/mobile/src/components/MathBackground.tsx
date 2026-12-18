import { StyleSheet } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/lib/theme';

// [símbolo, x, y, tamanho, rotação, só contorno?]  — espaço 300 x 640
const SYMBOLS: [string, number, number, number, number, boolean][] = [
  ['%', 236, 70, 74, -12, false], ['÷', 36, 120, 58, 10, true], ['+', 262, 190, 52, 0, false],
  ['=', 28, 250, 60, -8, true], ['×', 250, 330, 62, 14, false], ['0', 52, 400, 84, -6, true],
  ['Σ', 226, 460, 66, 8, false], ['√', 118, 28, 50, 6, true], ['π', 150, 300, 56, -10, true],
  ['−', 270, 410, 48, 0, false], ['%', 70, 520, 58, 10, true], ['÷', 170, 580, 56, -6, false],
  ['a', 22, 36, 46, 0, true], ['0', 238, 580, 70, 8, true], ['+', 120, 140, 40, 0, true],
  ['×', 150, 220, 44, -14, false], ['=', 262, 270, 44, 8, true], ['π', 30, 330, 46, 12, false],
  ['−', 40, 600, 44, 0, true], ['Σ', 150, 440, 50, -8, true], ['√', 232, 150, 42, -6, false],
  ['%', 10, 190, 40, 0, true], ['÷', 280, 520, 44, 0, true], ['+', 90, 330, 38, 0, false],
];

/** Fundo de símbolos matemáticos, atrás do conteúdo. */
export function MathBackground({ dim = 1 }: { dim?: number }) {
  const { c } = useTheme();
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 300 640" preserveAspectRatio="xMidYMid slice" pointerEvents="none">
      {SYMBOLS.map(([ch, x, y, size, rot, outline], i) => (
        <SvgText key={i} x={x} y={y} fontSize={size} fontWeight="700" textAnchor="middle"
          rotation={rot} origin={`${x}, ${y}`}
          fill={outline ? 'none' : c.symbol} fillOpacity={outline ? 0 : c.symbolOpacity * dim}
          stroke={outline ? c.symbol : 'none'} strokeWidth={outline ? 2.8 : 0} strokeOpacity={(c.symbolOpacity + 0.1) * dim}>
          {ch}
        </SvgText>
      ))}
    </Svg>
  );
}
