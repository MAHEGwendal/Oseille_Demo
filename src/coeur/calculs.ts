import { finDuMois } from './dates'
import type { Budget, Categorie, Centimes, Echeance, Jour, Livret, Operation, Reglages, TypeOperation } from './types'

export interface Soldes {
  courant: Centimes
  epargne: Centimes
}

type Mouvement = { type: TypeOperation; montant: Centimes; compte?: 'courant' | 'epargne' }

export function effet({ type, montant, compte }: Mouvement): Soldes {
  switch (type) {
    case 'depense':
      return { courant: -montant, epargne: 0 }
    case 'revenu':
      return { courant: montant, epargne: 0 }
    case 'versement':
      return { courant: -montant, epargne: montant }
    case 'retrait':
      return { courant: montant, epargne: -montant }
    case 'interet':
      return { courant: 0, epargne: montant }
    case 'ajustement':
      return compte === 'epargne' ? { courant: 0, epargne: montant } : { courant: montant, epargne: 0 }
  }
}

export const estDepense = (t: TypeOperation) => t === 'depense' || t === 'versement'
export const estRevenu = (t: TypeOperation) => t === 'revenu' || t === 'retrait'

export function soldes(depart: Reglages['depart'], operations: Operation[], au?: Jour): Soldes {
  const s: Soldes = { courant: depart.courant, epargne: depart.epargne }
  for (const o of operations) {
    if (o.supprime || o.date < depart.date || (au && o.date > au)) continue
    const e = effet(o)
    s.courant += e.courant
    s.epargne += e.epargne
  }
  return s
}

export const parDateDecroissante = (a: Operation, b: Operation) => b.date.localeCompare(a.date) || (b.cree ?? 0) - (a.cree ?? 0)

export interface Point {
  date: Jour
  solde: Centimes
  nom: string
}

export function prevision(courant: Centimes, aVenir: Echeance[]): { final: Centimes; points: Point[] } {
  let solde = courant
  const points = aVenir.map((echeance) => {
    solde += effet({ type: echeance.programme.type, montant: echeance.montant }).courant
    return { date: echeance.date, solde, nom: echeance.nom }
  })
  return { final: solde, points }
}

export interface Resume {
  revenus: Centimes
  depenses: Centimes
  parCategorie: Map<string | undefined, Centimes>
}

export function resume(operations: Operation[], du: Jour, au: Jour): Resume {
  const r: Resume = { revenus: 0, depenses: 0, parCategorie: new Map() }
  for (const o of operations) {
    if (o.supprime || o.date < du || o.date > au) continue
    if (estRevenu(o.type)) r.revenus += o.montant
    if (estDepense(o.type)) {
      r.depenses += o.montant
      r.parCategorie.set(o.categorieId, (r.parCategorie.get(o.categorieId) ?? 0) + o.montant)
    }
  }
  return r
}

export type Etat = 'vert' | 'orange' | 'rouge'

export function jauge(courant: Centimes, { reserve, seuils }: Pick<Reglages, 'reserve' | 'seuils'>): { part: number; etat: Etat } {
  const ratio = reserve > 0 ? courant / reserve : courant > 0 ? 1 : 0
  const etat = courant < 0 ? 'rouge' : ratio >= seuils.vert ? 'vert' : ratio >= seuils.orange ? 'orange' : 'rouge'
  return { part: Math.min(1, Math.max(0, ratio)), etat }
}

export function suiviBudget(consomme: Centimes, montant: Centimes) {
  const etat = consomme > montant ? 'depasse' : consomme * 5 >= montant * 4 ? 'proche' : 'normal'
  return { reste: montant - consomme, etat } as const
}

export function budgetsDuMois(budgets: Budget[], categories: Map<string, Categorie>, operations: Operation[], jour: Jour) {
  const { depenses, parCategorie } = resume(operations, `${jour.slice(0, 7)}-01`, finDuMois(jour))
  return budgets
    .filter((b) => !b.supprime && (!b.categorieId || categories.has(b.categorieId)))
    .map((budget) => {
      const consomme = budget.categorieId ? (parCategorie.get(budget.categorieId) ?? 0) : depenses
      return { budget, categorie: categories.get(budget.categorieId ?? ''), consomme, part: Math.min(1, consomme / budget.montant), ...suiviBudget(consomme, budget.montant) }
    })
    .sort((a, b) => Number(!!a.budget.categorieId) - Number(!!b.budget.categorieId) || b.consomme / b.budget.montant - a.consomme / a.budget.montant)
}
export type SuiviBudget = ReturnType<typeof budgetsDuMois>[number]

export function repartitionEpargne(depart: Reglages['depart'], livrets: Livret[], operations: Operation[]) {
  const parts = new Map(livrets.filter((l) => !l.supprime).map((l) => [l.id, l.dejaEconomise]))
  for (const o of operations) {
    if (o.supprime || o.date < depart.date || !o.objectifId || !parts.has(o.objectifId)) continue
    parts.set(o.objectifId, parts.get(o.objectifId)! + effet(o).epargne)
  }
  const total = soldes(depart, operations).epargne
  let reparti = 0
  for (const p of parts.values()) reparti += p
  return { total, parts, sansLivret: total - reparti }
}

export function partPrise(ecart: Centimes, sansLivret: Centimes, prendre: boolean): Centimes {
  if (ecart < 0) return Math.max(ecart, Math.min(0, sansLivret))
  return prendre ? Math.min(ecart, Math.max(0, sansLivret)) : 0
}
