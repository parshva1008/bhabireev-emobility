import React from 'react'
import { MessageCircle } from 'lucide-react'

export default function WhatsAppButton({ number }) {
  const digits = String(number || '').replace(/\D/g, '').replace(/^0/, '')
  if (!digits) return null
  const phone = digits.length === 10 ? `91${digits}` : digits
  const message = 'Hello Bhabireev E-Mobility! I am interested in your electric vehicles. Please share the price and details.'

  return (
    <a
      className="whatsapp-float"
      href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
    >
      <MessageCircle size={22} />
      <span>WhatsApp</span>
    </a>
  )
}
