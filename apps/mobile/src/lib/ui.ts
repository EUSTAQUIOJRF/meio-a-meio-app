import { StyleSheet } from 'react-native';

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  body: { flex: 1, padding: 24, gap: 14, justifyContent: 'center' },
  list: { flex: 1, padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#0F766E' },
  hint: { color: '#475569' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, fontSize: 16 },
  button: { backgroundColor: '#0F766E', borderRadius: 10, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  disabled: { opacity: 0.5 },
  link: { color: '#0F766E', textAlign: 'center', paddingVertical: 8 },
  error: { color: '#B91C1C' },
  card: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14 },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  cardSub: { color: '#64748B', marginTop: 2 },
});
