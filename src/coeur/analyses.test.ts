import { describe, expect, it } from 'vitest'
import { ecrirePeriode, evolution, periode, plusGrosses, precedente, tranches } from './analyses'
import { soldes } from './calculs'
import type { Operation, TypeOperation } from './types'

const JOUR = '2026-12-25'
let n = 0
const op = (type: TypeOperation, montant: number, date: string, plus: Partial<Operation> = {}): Operation => ({ id: `${n++}`, type, montant, nom: type, date, cree: n, ...plus })

describe('périodes', () => {
  it('suit le calendrier, y compris en changeant d’année', () => {
    expect(periode('semaine', JOUR)).toEqual({ du: '2026-12-21', au: '2026-12-27' })
    expect(periode('semaine', '2026-12-27')).toEqual(periode('semaine', '2026-12-21'))
    expect(periode('mois', JOUR, 10)).toEqual({ du: '2026-02-01', au: '2026-02-28' })
    expect(periode('trimestre', '2027-01-31')).toEqual({ du: '2026-11-01', au: '2027-01-31' })
    expect(periode('trimestre', '2027-01-31', 1)).toEqual({ du: '2026-08-01', au: '2026-10-31' })
    expect(periode('semestre', JOUR)).toEqual({ du: '2026-07-01', au: '2026-12-31' })
    expect(periode('annee', JOUR, 1)).toEqual({ du: '2025-01-01', au: '2025-12-31' })
  })
  it('compare une période en cours à la précédente au même stade', () => {
    expect(precedente('mois', periode('mois', JOUR), JOUR)).toEqual({ du: '2026-11-01', au: '2026-11-25', partielle: true })
    expect(precedente('mois', periode('mois', '2027-03-30'), '2027-03-30')).toEqual({ du: '2027-02-01', au: '2027-02-28', partielle: true })
    expect(precedente('semaine', periode('semaine', JOUR), JOUR)).toEqual({ du: '2026-12-14', au: '2026-12-18', partielle: true })
    expect(precedente('annee', periode('annee', JOUR), JOUR)).toEqual({ du: '2025-01-01', au: '2025-12-25', partielle: true })
  })
  it('compare une période finie à la précédente entière', () => {
    expect(precedente('mois', periode('mois', JOUR, 1), JOUR)).toEqual({ du: '2026-10-01', au: '2026-10-31', partielle: false })
    expect(precedente('mois', periode('mois', '2026-12-31'), '2026-12-31')).toEqual({ du: '2026-11-01', au: '2026-11-30', partielle: false })
    expect(precedente('libre', { du: '2026-12-11', au: '2026-12-20' }, JOUR)).toEqual({ du: '2026-12-01', au: '2026-12-10', partielle: false })
  })
  it('s’écrit simplement', () => {
    expect([periode('mois', JOUR), periode('trimestre', JOUR), periode('trimestre', '2027-01-31'), periode('annee', JOUR), periode('semaine', JOUR)].map(ecrirePeriode)).toEqual([
      'décembre 2026', 'octobre à décembre 2026', 'novembre 2026 à janvier 2027', '2026', 'du 21 au 27 décembre 2026',
    ])
    expect(ecrirePeriode({ du: '2026-12-01', au: '2026-12-06' })).toBe('du 1er au 6 décembre 2026')
    expect(ecrirePeriode({ du: '2026-12-28', au: '2027-01-03' })).toBe('du 28 décembre 2026 au 3 janvier 2027')
  })
})

describe('tranches', () => {
  it('se suivent sans trou ni chevauchement', () => {
    const libres = [['2026-12-01', '2026-12-10'], ['2026-11-04', '2026-12-10'], ['2026-01-15', '2026-12-10'], ['2020-05-05', '2026-12-10']].map(([du, au]) => ({ du: du!, au: au! }))
    const compte = libres.map((p) => {
      const t = tranches('libre', p)
      expect([t[0]!.du, t.at(-1)!.au]).toEqual([p.du, p.au])
      t.slice(1).forEach((x, i) => expect(Date.parse(x.du) - Date.parse(t[i]!.au)).toBe(86400000))
      return t.length
    })
    expect(compte).toEqual([10, 6, 12, 7])
  })
  it('montre les six derniers mois ou semaines pour comparer', () => {
    expect(tranches('mois', periode('mois', JOUR)).map((t) => t.court)).toEqual(['juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'])
    expect(tranches('semaine', periode('semaine', JOUR)).map((t) => t.du)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'])
    expect(tranches('annee', periode('annee', JOUR))).toHaveLength(12)
  })
})

describe('évolution du solde', () => {
  const depart = { date: '2026-12-01', courant: 100000, epargne: 0 }
  const ops = [op('depense', 5000, '2026-12-10'), op('revenu', 9000, '2026-11-30'), op('interet', 70, '2026-12-11'), op('versement', 2000, '2026-12-12'), op('revenu', 30000, '2026-12-05'), op('depense', 1, '2026-12-11', { supprime: true })]
  it('arrive au même solde que l’accueil et ignore ce qui précède le départ', () => {
    const e = evolution(depart, ops, periode('mois', JOUR), JOUR)!
    expect(e.points.map((p) => p.solde)).toEqual([130000, 125000, 123000])
    expect(e.points.at(-1)!.solde).toBe(soldes(depart, ops).courant)
    expect(evolution(depart, ops, periode('trimestre', JOUR), JOUR)).toEqual(e)
  })
  it('reprend le solde exact au début d’une période', () => {
    expect(evolution(depart, ops, { du: '2026-12-10', au: '2026-12-31' }, JOUR)).toMatchObject({ solde: 130000, au: JOUR })
    expect(evolution(depart, ops, periode('mois', JOUR, 1), JOUR)).toBeUndefined()
  })
  it('classe les plus grosses dépenses', () => {
    expect(plusGrosses(ops, periode('mois', JOUR), 5).map((o) => o.montant)).toEqual([5000, 2000])
  })
})
