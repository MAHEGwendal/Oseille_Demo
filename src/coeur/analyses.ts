import { effet, estDepense, soldes, type Point } from './calculs'
import { ajouterJours, ajouterMois, ecrireJour, finDuMois } from './dates'
import type { Centimes, Jour, Operation, Reglages } from './types'

export type TypePeriode = 'semaine' | 'mois' | 'trimestre' | 'semestre' | 'annee' | 'libre'

export interface Intervalle {
  du: Jour
  au: Jour
}
export interface Tranche extends Intervalle {
  court: string
  titre: string
}

const MOIS = { mois: 1, trimestre: 3, semestre: 6, annee: 12 }

const premier = (j: Jour): Jour => `${j.slice(0, 7)}-01`
const lundi = (j: Jour) => ajouterJours(j, -((new Date(`${j}T00:00:00Z`).getUTCDay() + 6) % 7))
const jours = ({ du, au }: Intervalle) => Math.round((Date.parse(au) - Date.parse(du)) / 86400000) + 1

export function periode(type: Exclude<TypePeriode, 'libre'>, jour: Jour, recul = 0): Intervalle {
  if (type === 'semaine') {
    const du = ajouterJours(lundi(jour), -7 * recul)
    return { du, au: ajouterJours(du, 6) }
  }
  const n = MOIS[type]
  const du = ajouterMois(type === 'annee' ? `${jour.slice(0, 4)}-01-01` : ajouterMois(premier(jour), 1 - n), -n * recul)
  return { du, au: finDuMois(ajouterMois(du, n - 1)) }
}

export function precedente(type: TypePeriode, p: Intervalle, jour: Jour): Intervalle & { partielle: boolean } {
  const partielle = p.du <= jour && jour < p.au
  if (type === 'semaine' || type === 'libre') {
    const n = type === 'semaine' ? 7 : jours(partielle ? { du: p.du, au: jour } : p)
    return { du: ajouterJours(p.du, -n), au: ajouterJours(partielle ? jour : p.au, -n), partielle }
  }
  const du = ajouterMois(p.du, -MOIS[type])
  return { du, au: partielle ? ajouterMois(jour, -MOIS[type]) : ajouterJours(p.du, -1), partielle }
}

export function ecrirePeriode({ du, au }: Intervalle): string {
  const memeAnnee = du.slice(0, 4) === au.slice(0, 4)
  if (du === premier(du) && au === finDuMois(au)) {
    if (du.slice(0, 7) === au.slice(0, 7)) return ecrireJour(du, { month: 'long', year: 'numeric' })
    if (memeAnnee && du.endsWith('01-01') && au.endsWith('12-31')) return du.slice(0, 4)
    return `${ecrireJour(du, { month: 'long', year: memeAnnee ? undefined : 'numeric' })} à ${ecrireJour(au, { month: 'long', year: 'numeric' })}`
  }
  if (du.slice(0, 7) === au.slice(0, 7)) return `du ${du.endsWith('-01') ? '1er' : Number(du.slice(8))} au ${ecrireJour(au)}`
  return `du ${ecrireJour(du, { day: 'numeric', month: 'long', year: memeAnnee ? undefined : 'numeric' })} au ${ecrireJour(au)}`
}

export function tranches(type: TypePeriode, p: Intervalle): Tranche[] {
  const liste: Tranche[] = []
  const n = jours(p)
  const pas = type === 'semaine' ? 'semaine' : type !== 'libre' || n > 92 ? (n > 731 ? 'an' : 'mois') : n > 14 ? 'semaine' : 'jour'
  let du = type === 'semaine' ? ajouterJours(p.du, -35) : type === 'mois' ? ajouterMois(p.du, -5) : p.du
  while (du <= p.au) {
    const fin = { jour: du, semaine: ajouterJours(lundi(du), 6), mois: finDuMois(du), an: `${du.slice(0, 4)}-12-31` }[pas]
    const au = fin < p.au ? fin : p.au
    const court = {
      jour: () => ecrireJour(du, { day: '2-digit', month: '2-digit' }),
      semaine: () => ecrireJour(du, { day: '2-digit', month: '2-digit' }),
      mois: () => ecrireJour(du, { month: 'short' }),
      an: () => du.slice(0, 4),
    }[pas]()
    liste.push({ du, au, court, titre: du === au ? ecrireJour(du) : ecrirePeriode({ du, au }) })
    du = ajouterJours(au, 1)
  }
  return liste
}

export function evolution(depart: Reglages['depart'], operations: Operation[], p: Intervalle, jour: Jour): (Intervalle & { solde: Centimes; points: Point[] }) | undefined {
  const du = p.du > depart.date ? p.du : depart.date
  const au = p.au < jour ? p.au : jour
  if (du > au) return undefined
  const debut = soldes(depart, operations, ajouterJours(du, -1)).courant
  let solde = debut
  const points: Point[] = []
  for (const o of operations.filter((o) => !o.supprime && o.date >= du && o.date <= au && effet(o).courant).sort((a, b) => a.date.localeCompare(b.date) || (a.cree ?? 0) - (b.cree ?? 0))) {
    solde += effet(o).courant
    points.push({ date: o.date, solde, nom: o.nom })
  }
  return { du, au, solde: debut, points }
}

export const plusGrosses = (operations: Operation[], { du, au }: Intervalle, n: number): Operation[] =>
  operations.filter((o) => !o.supprime && estDepense(o.type) && o.date >= du && o.date <= au).sort((a, b) => b.montant - a.montant || b.date.localeCompare(a.date)).slice(0, n)
