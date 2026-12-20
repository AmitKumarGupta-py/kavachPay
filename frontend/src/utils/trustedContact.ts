/** Local-only trusted family contact helpers (never uploaded to any server). */

export interface TrustedFamilyContact {
  name: string;
  phone: string;
}

const TRUSTED_CONTACT_KEY = "kavachpay_trusted_contact_v1";

/** Strip everything except digits and limit to safe international phone length. */
export function normalizePhoneDigits(raw: string): string {
  return raw.replace(/\D+/g, "").slice(0, 15);
}

export function isValidPhoneDigits(raw: string): boolean {
  const digits = normalizePhoneDigits(raw);
  return digits.length >= 10 && digits.length <= 15;
}

export function buildTelHref(phone: string): string | null {
  const digits = normalizePhoneDigits(phone);
  if (!isValidPhoneDigits(digits)) return null;
  return `tel:${digits}`;
}

export function buildWhatsAppAlertHref(phone: string, message: string): string | null {
  const digits = normalizePhoneDigits(phone);
  if (!isValidPhoneDigits(digits)) return null;
  // Prepend India country code for standard 10-digit Indian mobile numbers
  const waNumber = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}

export function loadTrustedContact(): TrustedFamilyContact | null {
  try {
    const raw = localStorage.getItem(TRUSTED_CONTACT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TrustedFamilyContact>;
    const name = typeof parsed.name === "string" ? parsed.name.trim().slice(0, 40) : "";
    const phone =
      typeof parsed.phone === "string" ? normalizePhoneDigits(parsed.phone) : "";
    if (!name || !isValidPhoneDigits(phone)) return null;
    return { name, phone };
  } catch {
    return null;
  }
}

export function saveTrustedContact(contact: TrustedFamilyContact | null): void {
  try {
    if (!contact) {
      localStorage.removeItem(TRUSTED_CONTACT_KEY);
      return;
    }
    const name = contact.name.trim().slice(0, 40);
    const phone = normalizePhoneDigits(contact.phone);
    if (!name || !isValidPhoneDigits(phone)) {
      localStorage.removeItem(TRUSTED_CONTACT_KEY);
      return;
    }
    localStorage.setItem(TRUSTED_CONTACT_KEY, JSON.stringify({ name, phone }));
  } catch {
    // Ignore private mode / quota errors
  }
}
