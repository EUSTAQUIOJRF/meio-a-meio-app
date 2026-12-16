import { Pressable, Text, type ViewStyle } from 'react-native';
import { useTheme, useUi } from '@/lib/theme';

export function Pill({ label, on, onPress, amber, style }: { label: string; on?: boolean; onPress?: () => void; amber?: boolean; style?: ViewStyle }) {
  const s = useUi();
  const { c } = useTheme();
  const bg = amber ? { backgroundColor: c.amber, borderColor: c.amber } : null;
  return (
    <Pressable onPress={onPress} style={[s.pill, on && s.pillOn, bg, style]}>
      <Text style={[s.pillText, on && s.pillTextOn, amber && { color: c.onAmber }]}>{label}</Text>
    </Pressable>
  );
}
