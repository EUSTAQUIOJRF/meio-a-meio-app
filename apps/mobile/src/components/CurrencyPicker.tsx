import { useState } from 'react';
import { Text, View } from 'react-native';
import { deviceCurrency } from '@/lib/money';
import { t } from '@/lib/i18n';
import { useUi } from '@/lib/theme';
import { Field } from './Field';
import { Pill } from './Pill';

const COMMON = ['BRL', 'USD', 'EUR', 'GBP', 'ARS', 'CLP', 'MXN', 'CAD', 'AUD', 'CHF', 'JPY'];

/** Escolha da moeda do grupo: as comuns em um toque, ou qualquer código de 3 letras em "Outra". */
export function CurrencyPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const s = useUi();
  const options = Array.from(new Set([deviceCurrency(), ...COMMON]));
  const [other, setOther] = useState(!options.includes(value));
  return (
    <View style={s.field}>
      <Text style={s.label}>{t('currency')}</Text>
      <View style={s.wrap}>
        {options.map((c) => <Pill key={c} label={c} on={!other && value === c} onPress={() => { setOther(false); onChange(c); }} />)}
        <Pill label={t('currencyOther')} on={other} onPress={() => { setOther(true); onChange(''); }} />
      </View>
      {other && (
        <Field label={t('currencyOtherLabel')} placeholder="EUR" autoCapitalize="characters" autoCorrect={false}
          maxLength={3} value={value} onChangeText={(v) => onChange(v.toUpperCase().replace(/[^A-Z]/g, ''))} />
      )}
      <Text style={s.hint}>{t('currencyHint')}</Text>
    </View>
  );
}
