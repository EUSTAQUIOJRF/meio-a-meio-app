/** Código do convite: 16 caracteres. Mostrado em grupos de 4 para ler e digitar melhor. */
export const prettyCode = (code: string): string => (code.match(/.{1,4}/g) ?? []).join('-');

/** Aceita o código colado ou digitado com hífen, espaço ou maiúsculas. */
export const normalizeCode = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');
