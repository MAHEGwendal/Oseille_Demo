import { expect, it } from 'vitest'
import { filtrer, type Filtres } from './recherche'
import type { Operation } from './types'

const op = (id: string, plus: Partial<Operation>): Operation => ({ id, type: 'depense', montant: 1250, nom: id, date: '2026-12-25', ...plus })
const OPS = [
  op('Marché', { categorieId: 'ali', description: 'fruits du samedi' }),
  op('Ordinateur', { categorieId: 'sho', montant: 185000, date: '2026-11-03' }),
  op('Salaire', { type: 'revenu', montant: 182600 }),
  op('Mis de côté', { type: 'versement', montant: 20000 }),
  op('Repris', { type: 'retrait', montant: 5000 }),
  op('Effacée', { supprime: true }),
]
const chercher = (f: Partial<Filtres>) => filtrer(OPS, { texte: '', famille: 'tout', categorieId: '', mois: '', ...f }, (id) => (id === 'ali' ? 'Alimentation' : undefined)).map((o) => o.id)

it('cherche dans le nom, la catégorie, la description, le montant et la date', () => {
  expect(chercher({ texte: 'marche' })).toEqual(['Marché'])
  expect(chercher({ texte: ' ALIM  samedi ' })).toEqual(['Marché'])
  for (const texte of ['12,50', '12.5']) expect(chercher({ texte })).toEqual(['Marché'])
  for (const texte of ['1850', '1 850', '3 novembre', '03/11']) expect(chercher({ texte })).toEqual(['Ordinateur'])
  expect(chercher({ texte: 'introuvable' })).toEqual([])
})
it('combine les filtres et ignore les opérations supprimées', () => {
  expect(chercher({})).toHaveLength(5)
  expect(chercher({ famille: 'depenses' })).toEqual(['Marché', 'Ordinateur', 'Mis de côté'])
  expect(chercher({ famille: 'revenus' })).toEqual(['Salaire', 'Repris'])
  expect(chercher({ famille: 'epargne' })).toEqual(['Mis de côté', 'Repris'])
  expect(chercher({ famille: 'depenses', mois: '2026-12', categorieId: 'ali' })).toEqual(['Marché'])
})
