import { describe, expect, it } from "vitest";
import { crc16, normalizePixKey, pixPayload, pixKeyType } from "../src/pix";

describe("pix", () => {
  it("crc16 do vetor padrão", () => expect(crc16("123456789")).toBe("29B1"));
  it("payload tem estrutura e CRC válidos", () => {
    const p = pixPayload({ key: "ana@pix.com", amountMinor: 6350, name: "Franciely Açaí", city: "Cuiabá" });
    expect(p.startsWith("000201010211")).toBe(true);
    expect(p).toContain("br.gov.bcb.pix0111ana@pix.com");
    expect(p).toContain("540563.50");
    expect(p).toContain("5914FRANCIELY ACAI");
    expect(p).toContain("6006CUIABA");
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
  it("sem valor omite o campo 54", () => expect(pixPayload({ key: "a@b.co", amountMinor: 0, name: "X" })).not.toContain("5404"));
  it("normaliza chaves", () => {
    expect(normalizePixKey("cpf", "123.456.789-09")).toBe("12345678909");
    expect(normalizePixKey("cpf", "123")).toBeNull();
    expect(normalizePixKey("phone", "(65) 99999-8888")).toBe("+5565999998888");
    expect(normalizePixKey("phone", "+55 65 99999-8888")).toBe("+5565999998888");
    expect(normalizePixKey("email", " Ana@Pix.com ")).toBe("ana@pix.com");
    expect(normalizePixKey("email", "ana")).toBeNull();
    expect(normalizePixKey("random", "123e4567-e89b-12d3-a456-426614174000")).toBe("123e4567-e89b-12d3-a456-426614174000");
    expect(pixKeyType("+5565999998888")).toBe("phone");
  });
});
