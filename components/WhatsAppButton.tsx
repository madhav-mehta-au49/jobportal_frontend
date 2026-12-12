'use client'

import { FaWhatsapp } from 'react-icons/fa'
import { usePathname } from 'next/navigation'
import { WHATSAPP_TEXT } from '@/config/site'

const WHATSAPP_URL = WHATSAPP_TEXT("Hi JobPortal! I'd like help getting hired.")

export default function WhatsAppButton() {
  const pathname = usePathname()

  if (
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/admin-auth/login' ||
    pathname.startsWith('/admin') ||
    pathname === '/messaging' ||
    pathname.startsWith('/for-candidates') ||
    pathname.startsWith('/for-employers')
  ) {
    return null
  }

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-4 left-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white transition-colors hover:bg-green-600"
    >
      <FaWhatsapp className="text-3xl" />
    </a>
  )
}
