import { ajouterJours, occurrence } from './dates'
import type { Echeance, EtatEcheance, Frequence, Jour, Operation, Programme } from './types'

export const idEcheance = (programmeId: string, date: Jour) => `${programmeId}:${date}`
export const dateTheorique = (id: string): Jour => id.slice(-10)

const UNITES = { semaine: ['chaque semaine', 'toutes les', 'semaines'], mois: ['chaque mois', 'tous les', 'mois'], an: ['chaque année', 'tous les', 'ans'] } as const

export function ecrireFrequence({ unite, pas }: Frequence): string {
  const [un, tous, pluriel] = UNITES[unite]
  return pas === 1 ? un : `${tous} ${pas} ${pluriel}`
}

const estPremiere = (p: Programme, theorique: Jour) => theorique <= (p.aPartirDe ?? p.debut)

export const arreterAvant = (p: Programme, theorique: Jour): Programme =>
  estPremiere(p, theorique) ? { ...p, supprime: true } : { ...p, fin: ajouterJours(theorique, -1) }

export function echeances(programmes: Programme[], etats: EtatEcheance[], jusqua: Jour): Echeance[] {
  const parId = new Map(etats.filter((e) => !e.supprime).map((e) => [e.id, e]))
  const liste: Echeance[] = []

  for (const p of programmes) {
    if (p.supprime) continue
    let borne = jusqua
    for (const e of parId.values()) {
      if (e.programmeId === p.id && dateTheorique(e.id) > borne) borne = dateTheorique(e.id)
    }
    if (p.fin && p.fin < borne) borne = p.fin

    for (let n = 0; ; n++) {
      const theorique = p.frequence ? occurrence(p.debut, p.frequence, n) : p.debut
      if (theorique > borne) break
      if (!p.aPartirDe || theorique >= p.aPartirDe) {
        const id = idEcheance(p.id, theorique)
        const etat = parId.get(id)
        const date = etat?.date ?? theorique
        if (date <= jusqua) {
          liste.push({
            id,
            programme: p,
            date,
            montant: etat?.montant ?? p.montant,
            nom: etat?.nom ?? p.nom,
            statut: etat?.statut ?? 'prevue',
          })
        }
      }
      if (!p.frequence) break
    }
  }
  return liste.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

export const aVenir = (programmes: Programme[], etats: EtatEcheance[], jusqua: Jour) =>
  echeances(programmes, etats, jusqua).filter((e) => e.statut === 'prevue')

export function operationDe(e: Echeance, date: Jour): Operation {
  const { type, categorieId, description, objectifId } = e.programme
  return { id: `op:${e.id}`, type, montant: e.montant, nom: e.nom, categorieId, description, objectifId, date, echeanceId: e.id }
}

export function scinder(p: Programme, theorique: Jour, nouvelId: string, changements: Partial<Programme>): [Programme, Programme] {
  return [
    arreterAvant(p, theorique),
    { ...p, aPartirDe: changements.debut ? undefined : theorique, ...changements, id: nouvelId },
  ]
}
