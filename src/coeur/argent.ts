import type { Centimes } from './types'

const format = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export const formater = (c: Centimes): string => format.format(c / 100)

export function lireMontant(texte: string): Centimes | null {
  const m = texte.replace(/[\s€]/g, '').match(/^(\d{1,10})(?:[.,](\d{1,2}))?$/)
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null
}

export function lireSolde(texte: string): Centimes | null {
  const t = texte.trim()
  const negatif = /^[-−]/.test(t)
  const montant = lireMontant(negatif ? t.slice(1) : t)
  return montant && negatif ? -montant : montant
}

export const enSaisie = (c: Centimes): string => (c / 100).toFixed(2).replace('.', ',')
