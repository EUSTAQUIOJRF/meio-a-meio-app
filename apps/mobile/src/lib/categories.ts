import type { Ionicons } from '@expo/vector-icons';
import type { Key } from './i18n';
import { t } from './i18n';

type IconName = keyof typeof Ionicons.glyphMap;

const KNOWN: Record<string, { icon: IconName; label: Key }> = {
  groceries: { icon: 'cart-outline', label: 'catGroceries' },
  home: { icon: 'home-outline', label: 'catHome' },
  transport: { icon: 'car-outline', label: 'catTransport' },
  food: { icon: 'restaurant-outline', label: 'catFood' },
  leisure: { icon: 'game-controller-outline', label: 'catLeisure' },
  health: { icon: 'medkit-outline', label: 'catHealth' },
  travel: { icon: 'airplane-outline', label: 'catTravel' },
  other: { icon: 'ellipsis-horizontal-circle-outline', label: 'catOther' },
};

/** O banco guarda uma chave estável (groceries...); aqui vira ícone e nome no idioma do app. */
export function categoryUi(name: string | null | undefined): { icon: IconName; label: string } {
  if (!name) return { icon: 'receipt-outline', label: '' };
  const k = KNOWN[name];
  return k ? { icon: k.icon, label: t(k.label) } : { icon: 'pricetag-outline', label: name };
}
