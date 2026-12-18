import { Pressable, Text, View } from 'react-native';
import { EMOJI_CHOICES } from '@/lib/categories';
import { useTheme, useUi } from '@/lib/theme';

/** Linha de emojis para escolher o ícone de uma categoria. */
export function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  const s = useUi();
  const { c } = useTheme();
  return (
    <View style={s.wrap}>
      {EMOJI_CHOICES.map((e) => (
        <Pressable key={e} onPress={() => onChange(e)}
          style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: value === e ? c.accent : c.border }}>
          <Text style={{ fontSize: 22 }}>{e}</Text>
        </Pressable>
      ))}
    </View>
  );
}
