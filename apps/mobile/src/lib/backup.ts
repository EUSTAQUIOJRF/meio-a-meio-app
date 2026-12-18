import { Platform, Share } from 'react-native';

/** Entrega o backup: no navegador baixa um arquivo; no celular abre o menu de compartilhar (Arquivos, e-mail, WhatsApp...). */
export async function deliverBackup(filename: string, data: unknown): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ message: json, title: filename });
}
