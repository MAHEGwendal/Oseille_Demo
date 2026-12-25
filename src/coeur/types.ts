export type Centimes = number
export type Jour = string

export type Compte = 'courant' | 'epargne'

export type TypeOperation = 'depense' | 'revenu' | 'versement' | 'retrait' | 'interet' | 'ajustement'

interface Element {
  id: string
  supprime?: boolean
}

export interface Operation extends Element {
  type: TypeOperation
  montant: Centimes
  nom: string
  categorieId?: string
  date: Jour
  description?: string
  objectifId?: string
  compte?: Compte
  echeanceId?: string
  cree?: number
}

export interface Frequence {
  unite: 'semaine' | 'mois' | 'an'
  pas: number
}

export interface Programme extends Element {
  type: Exclude<TypeOperation, 'ajustement' | 'interet'>
  montant: Centimes
  nom: string
  categorieId?: string
  description?: string
  objectifId?: string
  debut: Jour
  frequence?: Frequence
  aPartirDe?: Jour
  fin?: Jour
  auto: boolean
}

export type Statut = 'prevue' | 'payee' | 'annulee'

export interface EtatEcheance extends Element {
  programmeId: string
  statut: Statut
  date?: Jour
  montant?: Centimes
  nom?: string
}

export interface Echeance {
  id: string
  programme: Programme
  date: Jour
  montant: Centimes
  nom: string
  statut: Statut
}

export interface Categorie extends Element {
  nom: string
  icone: string
  couleur: string
  type: 'depense' | 'revenu'
}

export interface Budget extends Element {
  categorieId?: string
  montant: Centimes
}

export interface Objectif extends Element {
  nom: string
  cible: Centimes
  dejaEconomise: Centimes
  dateCible?: Jour
}

export interface Reglages extends Element {
  id: 'reglages'
  depart: { date: Jour; courant: Centimes; epargne: Centimes }
  reserve: Centimes
  seuils: { vert: number; orange: number }
}
