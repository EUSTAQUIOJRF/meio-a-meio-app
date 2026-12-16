import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { ui } from '@/lib/ui';

type Props = TextInputProps & { label: string; hint?: string; prefix?: string };

/** Campo com rótulo sempre visível acima (placeholder some ao digitar e, no celular, pode nem aparecer). */
export function Field({ label, hint, prefix, style, ...rest }: Props) {
  return (
    <View style={ui.field}>
      <Text style={ui.label}>{label}</Text>
      <View style={ui.inputRow}>
        {!!prefix && <Text style={ui.prefix}>{prefix}</Text>}
        <TextInput style={[ui.inputBare, style]} placeholderTextColor="#94A3B8" {...rest} />
      </View>
      {!!hint && <Text style={ui.hint}>{hint}</Text>}
    </View>
  );
}
