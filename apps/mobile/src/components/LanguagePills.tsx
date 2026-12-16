import { View } from 'react-native';
import { useLang } from '@/lib/lang';
import { Pill } from './Pill';

export function LanguagePills() {
  const { lang, setLanguage } = useLang();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pill label="Português" on={lang === 'pt-BR'} onPress={() => setLanguage('pt-BR')} />
      <Pill label="English" on={lang === 'en'} onPress={() => setLanguage('en')} />
    </View>
  );
}
