/**
 * Site Configuration - single source of truth for company contact info.
 * Safe for both server and client components (NEXT_PUBLIC_ vars are inlined at build time).
 *
 * NOTE: All values below are DEMO / DUMMY placeholders for client demonstration.
 */

export const BRAND_NAME = 'JobPortal';
export const COMPANY_NAME = 'JobPortal Technologies Pvt. Ltd.';

export const COMPANY_PHONE_DISPLAY = '+91 98765 43210';
export const COMPANY_PHONE_E164 = '+919876543210';
export const COMPANY_EMAIL = 'hello@example.com';

export const COMPANY_ADDRESS_LINES = [
  '12 Demo Tech Park, 4th Floor',
  'Outer Ring Road, Bengaluru',
  'Karnataka, 560103',
  'India',
];

export const COMPANY_WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919876543210';
export const WHATSAPP_NUMBER = COMPANY_WHATSAPP_NUMBER;
export const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;
export const WHATSAPP_TEXT = (msg: string) => `${WHATSAPP_LINK}?text=${encodeURIComponent(msg)}`;
