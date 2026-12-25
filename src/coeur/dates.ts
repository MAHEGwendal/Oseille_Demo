import type { Frequence, Jour } from './types'

const enTexte = (d: Date): Jour => d.toISOString().slice(0, 10)
const lire = (j: Jour) => j.split('-').map(Number) as [number, number, number]

export function aujourdhui(d = new Date()): Jour {
  return enTexte(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())))
}

export function ajouterJours(j: Jour, n: number): Jour {
  const [a, m, d] = lire(j)
  return enTexte(new Date(Date.UTC(a, m - 1, d + n)))
}

export function ajouterMois(j: Jour, n: number): Jour {
  const [a, m, d] = lire(j)
  const dernier = new Date(Date.UTC(a, m + n, 0)).getUTCDate()
  return enTexte(new Date(Date.UTC(a, m - 1 + n, Math.min(d, dernier))))
}

export const finDuMois = (j: Jour): Jour => ajouterJours(ajouterMois(`${j.slice(0, 7)}-01`, 1), -1)

export function occurrence(debut: Jour, f: Frequence, n: number): Jour {
  if (f.unite === 'semaine') return ajouterJours(debut, 7 * f.pas * n)
  return ajouterMois(debut, (f.unite === 'an' ? 12 : 1) * f.pas * n)
}

const formats = new Map<string, Intl.DateTimeFormat>()

export function ecrireJour(j: Jour, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }): string {
  const cle = JSON.stringify(options)
  let format = formats.get(cle)
  if (!format) formats.set(cle, (format = new Intl.DateTimeFormat('fr-FR', options)))
  return format.format(new Date(`${j}T12:00`)).replace(/(^|\s)1(?= \p{L})/u, '$11er')
}

export function estJour(j: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(j)) return false
  const d = new Date(`${j}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && enTexte(d) === j
}
