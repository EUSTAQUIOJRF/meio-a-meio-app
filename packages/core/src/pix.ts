import type { Minor } from "./money";

export type PixKeyType = "cpf" | "phone" | "email" | "random";

/** Normaliza a chave digitada conforme o tipo. Retorna null se for inválida. */
export function normalizePixKey(type: PixKeyType, input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  if (type === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 77 ? s.toLowerCase() : null;
  if (type === "random") return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(s) ? s.toLowerCase() : null;
  const d = s.replace(/\D/g, "");
  if (type === "cpf") return d.length === 11 || d.length === 14 ? d : null;
  // celular: aceita com ou sem 55; guarda como +55DDDNÚMERO
  const n = d.length >= 12 && d.startsWith("55") ? d.slice(2) : d;
  return n.length === 10 || n.length === 11 ? `+55${n}` : null;
}

/** Descobre o tipo de uma chave já normalizada (para mostrar na tela). */
export function pixKeyType(key: string): PixKeyType {
  if (key.includes("@")) return "email";
  if (key.startsWith("+")) return "phone";
  if (/^\d{11}$|^\d{14}$/.test(key)) return "cpf";
  return "random";
}

function tlv(id: string, value: string): string {
  return id + String(value.length).padStart(2, "0") + value;
}

function clean(text: string, max: number): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").trim().toUpperCase().slice(0, max);
}

/** CRC16/CCITT-FALSE (poly 0x1021, init 0xFFFF), 4 dígitos hexadecimais. */
export function crc16(text: string): string {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Pix "copia e cola" estático. amountMinor em centavos de real (0 = sem valor). */
export function pixPayload(o: { key: string; amountMinor: Minor; name: string; city?: string }): string {
  const amount = o.amountMinor > 0 ? tlv("54", `${Math.floor(o.amountMinor / 100)}.${String(o.amountMinor % 100).padStart(2, "0")}`) : "";
  const body =
    tlv("00", "01") + tlv("01", "11") +
    tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("01", o.key)) +
    tlv("52", "0000") + tlv("53", "986") + amount + tlv("58", "BR") +
    tlv("59", clean(o.name, 25) || "PAGAMENTO") + tlv("60", clean(o.city ?? "BRASIL", 15) || "BRASIL") +
    tlv("62", tlv("05", "***")) + "6304";
  return body + crc16(body);
}
