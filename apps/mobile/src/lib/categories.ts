import { t, type Key } from './i18n';

const KNOWN: Record<string, { emoji: string; label: Key }> = {
  groceries: { emoji: '🛒', label: 'catGroceries' },
  home: { emoji: '🏠', label: 'catHome' },
  transport: { emoji: '🚗', label: 'catTransport' },
  food: { emoji: '🍽️', label: 'catFood' },
  leisure: { emoji: '🎉', label: 'catLeisure' },
  health: { emoji: '🏥', label: 'catHealth' },
  travel: { emoji: '✈️', label: 'catTravel' },
  other: { emoji: '📦', label: 'catOther' },
};

export const EMOJI_CHOICES = ['🏷️', '🐶', '🎁', '👕', '💡', '📚', '💊', '🎬', '⛽', '💰', '🧴', '👶', '🍺', '🏋️', '🔧', '📱'];

export type CategoryLike = { name: string; emoji?: string | null };

/** O banco guarda uma chave estável (groceries...) ou um nome próprio; aqui vira emoji + nome no idioma do app. */
export function categoryUi(cat: CategoryLike | null | undefined): { emoji: string; label: string } {
  if (!cat) return { emoji: '🧾', label: '' };
  const k = KNOWN[cat.name];
  if (k) return { emoji: cat.emoji || k.emoji, label: t(k.label) };
  return { emoji: cat.emoji || '🏷️', label: cat.name };
}
