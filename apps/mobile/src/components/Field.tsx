import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme, useUi } from '@/lib/theme';

type Props = TextInputProps & { label: string; hint?: string; prefix?: string };

/** Campo com rótulo sempre visível acima (placeholder some ao digitar e, no celular, pode nem aparecer). */
export function Field({ label, hint, prefix, style, ...rest }: Props) {
  const s = useUi();
  const { c } = useTheme();
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View style={s.inputRow}>
        {!!prefix && <Text style={s.prefix}>{prefix}</Text>}
        <TextInput style={[s.input, style]} placeholderTextColor={c.muted} selectionColor={c.accent} {...rest} />
      </View>
      {!!hint && <Text style={s.hint}>{hint}</Text>}
    </View>
  );
}
