import { lireMontant } from './argent'
import type { Categorie, Centimes, Operation, TypeOperation } from './types'

const NOMBRE = /(?<![\p{L}\d.,/-])(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,]\d{1,2})?(?![\p{L}\d/]|[.,]\d)/gu

export function lireSaisie(texte: string): { montant: Centimes; nom: string } | null {
  const t = texte.replace(/(\d)€(\d{2})(?!\d)/, '$1,$2€')
  const nombres = [...t.matchAll(NOMBRE)]
  const prix =
    nombres.find((n) => /^\s*€/.test(t.slice(n.index + n[0].length))) ??
    nombres.find((n) => /[.,]/.test(n[0])) ??
    (nombres[0] && !t.slice(0, nombres[0].index).trim() ? nombres[0] : nombres.at(-1))
  const montant = prix && lireMontant(prix[0])
  if (!prix || !montant) return null
  const nom = `${t.slice(0, prix.index)} ${t.slice(prix.index + prix[0].length).replace(/^\s*€/, '')}`.replace(/\s+/g, ' ').trim()
  return { montant, nom: nom.charAt(0).toUpperCase() + nom.slice(1) }
}

const MOTS: Record<'depense' | 'revenu', [string, string][]> = {
  depense: [
    ['cat-alimentation', 'course|marche|pain|boulang|super|carrefour|leclerc|lidl|auchan|intermarche|aldi|picard'],
    ['cat-voiture', 'essence|gasoil|carburant|peage|parking|garage|revision|pneu|controle tech'],
    ['cat-transport', 'train|sncf|metro|bus|tram|taxi|uber|avion|navigo|velo'],
    ['cat-loisirs', 'resto|restau|cine|concert|bar|jeu|livre|sport|musee|sortie|vacances|hotel'],
    ['cat-sante', 'pharma|medecin|dentiste|docteur|opticien|lunette|kine|mutuelle'],
    ['cat-assurances', 'assurance'],
    ['cat-abonnements', 'netflix|spotify|abonnement|forfait|internet|box|disney|prime video'],
    ['cat-logement', 'loyer|electricite|edf|eau|gaz|charges|taxe fonciere'],
    ['cat-shopping', 'vetement|chaussure|cadeau|ordinateur|amazon|fnac|ikea|habit'],
  ],
  revenu: [
    ['cat-salaire', 'salaire|paie|paye|prime'],
    ['cat-cadeaux', 'cadeau|anniversaire|noel'],
    ['cat-remboursement', 'rembours|cpam|secu'],
  ],
}

export const simplifier = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export function devinerCategorie(nom: string, type: 'depense' | 'revenu', categories: Categorie[], recentes: Operation[]): string | undefined {
  const dispo = categories.filter((c) => !c.supprime && c.type === type)
  const existe = (id?: string) => (dispo.some((c) => c.id === id) ? id : undefined)
  const cherche = simplifier(nom)
  const avant = cherche && recentes.find((o) => !o.supprime && o.type === type && existe(o.categorieId) && simplifier(o.nom) === cherche)
  if (avant) return avant.categorieId
  const nommee = dispo.find((c) => ` ${cherche} `.includes(` ${simplifier(c.nom)} `))
  if (nommee) return nommee.id
  const mot = MOTS[type].find(([id, mots]) => existe(id) && new RegExp(`(?<![a-z])(?:${mots})`).test(cherche))
  return mot?.[0] ?? existe(`cat-autre-${type}`) ?? dispo[0]?.id
}

export const NOMS_EPARGNE: Partial<Record<TypeOperation, string>> = { versement: 'Mis de côté', retrait: 'Repris sur l’épargne' }
