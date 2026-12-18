import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useTheme, useUi } from '@/lib/theme';

export type DropdownOption = { value: string; label: string; header?: boolean };

/** Campo de seleção compacto: mostra o valor atual e abre uma lista (menu) para escolher. */
export function Dropdown({ value, options, onChange, accessibilityLabel }: {
  value: string; options: DropdownOption[]; onChange: (v: string) => void; accessibilityLabel?: string;
}) {
  const s = useUi();
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => !o.header && o.value === value);
  return (
    <>
      <Pressable accessibilityLabel={accessibilityLabel} onPress={() => setOpen(true)}
        style={[s.inputRow, { flex: 1, minWidth: 0, paddingHorizontal: 12, paddingVertical: 11, justifyContent: 'space-between', gap: 6 }]}>
        <Text numberOfLines={1} style={{ color: c.text, fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{current?.label ?? ''}</Text>
        <Ionicons name="chevron-expand" size={16} color={c.muted} />
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }} onPress={() => setOpen(false)}>
          <Pressable style={[s.card, { maxHeight: '70%', width: '100%', maxWidth: 420, alignSelf: 'center', paddingVertical: 6, backgroundColor: c.surface }]} onPress={() => {}}>
            <ScrollView>
              {options.map((o, i) => o.header ? (
                <Text key={`h${i}`} style={[s.hint, { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4, fontWeight: '700', textTransform: 'uppercase' }]}>{o.label}</Text>
              ) : (
                <Pressable key={o.value} onPress={() => { onChange(o.value); setOpen(false); }}
                  style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 14, gap: 10 }}>
                  <View style={{ width: 20 }}>{o.value === value && <Ionicons name="checkmark" size={18} color={c.accent} />}</View>
                  <Text style={{ color: c.text, fontSize: 16, flex: 1 }}>{o.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
