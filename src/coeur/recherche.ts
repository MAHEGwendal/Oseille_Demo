import { enSaisie, formater } from './argent'
import { estDepense, estRevenu } from './calculs'
import { ecrireJour } from './dates'
import { simplifier } from './saisie'
import type { Operation } from './types'

export type Famille = 'tout' | 'depenses' | 'revenus' | 'epargne'

export interface Filtres {
  texte: string
  famille: Famille
  categorieId: string
  mois: string
}

const FAMILLES: Record<Famille, (o: Operation) => boolean> = {
  tout: () => true,
  depenses: (o) => estDepense(o.type),
  revenus: (o) => estRevenu(o.type),
  epargne: (o) => o.type === 'versement' || o.type === 'retrait' || o.type === 'interet' || o.compte === 'epargne',
}

const texteDe = (o: Operation, categorie = '') =>
  simplifier([o.nom, categorie, o.description, enSaisie(o.montant), formater(o.montant), ecrireJour(o.date), o.date.split('-').reverse().join('/')].join(' ')).replace(/\s/g, ' ')

export function filtrer(operations: Operation[], f: Filtres, nomCategorie: (id?: string) => string | undefined): Operation[] {
  const mots = simplifier(f.texte).replace(/(\d)\.(\d{1,2})(?!\d)/g, '$1,$2').split(/\s+/).filter(Boolean)
  return operations.filter((o) => {
    if (o.supprime || !FAMILLES[f.famille](o) || (f.categorieId && o.categorieId !== f.categorieId) || !o.date.startsWith(f.mois)) return false
    if (!mots.length) return true
    const texte = texteDe(o, nomCategorie(o.categorieId))
    return mots.every((m) => texte.includes(m))
  })
}
