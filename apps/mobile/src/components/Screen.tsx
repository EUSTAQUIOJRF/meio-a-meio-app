import { type ReactNode } from 'react';
import { ScrollView, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MathBackground } from './MathBackground';
import { useTheme, useUi } from '@/lib/theme';

/** Tela com fundo do tema, símbolos de matemática e coluna central limitada. */
export function Screen({ children, scroll = true, center = false, footer, dim = 1 }: {
  children: ReactNode; scroll?: boolean; center?: boolean; footer?: ReactNode; dim?: number;
}) {
  const { c } = useTheme();
  const s = useUi();
  const style: ViewStyle[] = [s.content, ...(center ? [s.center] : [])];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <MathBackground dim={dim} />
      <SafeAreaView style={{ flex: 1 }}>
        {scroll ? (
          <ScrollView contentContainerStyle={[{ flexGrow: 1 }, ...style]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        ) : (
          <View style={[{ flex: 1 }, ...style]}>{children}</View>
        )}
        {footer}
      </SafeAreaView>
    </View>
  );
}
