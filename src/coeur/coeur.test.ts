import { describe, expect, it } from 'vitest'
import { enSaisie, formater, lireMontant, lireSolde } from './argent'
import { budgetsDuMois, jauge, prevision, partPrise, repartitionEpargne, resume, soldes, suiviBudget } from './calculs'
import { ajouterMois, aujourdhui, ecrireJour, estJour, finDuMois } from './dates'
import { aVenir, echeances, ecrireFrequence, scinder } from './echeances'
import type { Operation, Programme, TypeOperation } from './types'

let n = 0
const op = (type: TypeOperation, montant: number, date = '2026-12-10', plus: Partial<Operation> = {}): Operation => ({ id: `o${n++}`, type, montant, nom: 'x', date, ...plus })
const prog = (nom: string, montant: number, debut: string, plus: Partial<Programme> = {}): Programme => ({ id: nom, type: 'depense', montant, nom, debut, auto: false, ...plus })
const depart = { date: '2026-12-01', courant: 100000, epargne: 50000 }
const mois = { unite: 'mois', pas: 1 } as const

describe('montants', () => {
  it('lit les écritures courantes sans erreur d’arrondi', () => {
    expect(['12,50', '12.5', '1 234,05 €', '0,29', '1\u202f500'].map(lireMontant)).toEqual([1250, 1250, 123405, 29, 150000])
    expect(['', 'abc', '1,234', '-5', '1,2,3'].map(lireMontant)).toEqual([null, null, null, null, null])
  })
  it('accepte un solde négatif et relit ce qu’il écrit', () => {
    expect(['-85,40', '−10', '0', '-', '--5', ''].map(lireSolde)).toEqual([-8540, -1000, 0, null, null, null])
    expect([-8540, 0, 5, 123456789].map((c) => lireSolde(enSaisie(c)))).toEqual([-8540, 0, 5, 123456789])
  })
  it('affiche toujours les centimes', () => expect(formater(150000).replace(/\s/g, ' ')).toBe('1 500,00 €'))
})

describe('dates', () => {
  it('gère les mois courts et bissextiles', () => {
    expect(ajouterMois('2027-01-31', 1)).toBe('2027-02-28')
    expect(ajouterMois('2028-01-31', 1)).toBe('2028-02-29')
    expect(ajouterMois('2026-11-30', 3)).toBe('2027-02-28')
    expect(finDuMois('2026-12-25')).toBe('2026-12-31')
  })
  it('utilise le jour local, même juste après minuit', () => expect(aujourdhui(new Date(2026, 11, 25, 0, 5))).toBe('2026-12-25'))
  it('écrit « 1er » sans toucher aux autres jours', () => {
    expect([ecrireJour('2027-01-01'), ecrireJour('2027-01-21'), ecrireJour('2027-01-01', { weekday: 'long', day: 'numeric', month: 'long' }), ecrireJour('2027-01-01', { month: 'long', year: 'numeric' })]).toEqual(['1er janvier 2027', '21 janvier 2027', 'vendredi 1er janvier', 'janvier 2027'])
  })
  it('refuse les dates impossibles', () => expect(['2026-02-30', '2026-13-01', 'x', '2026-12-25'].map(estJour)).toEqual([false, false, false, true]))
})

describe('soldes', () => {
  it('sépare courant et épargne', () => {
    const ops = [op('revenu', 200000), op('depense', 30000), op('versement', 20000), op('retrait', 5000), op('interet', 300), op('ajustement', -1000), op('ajustement', 200, undefined, { compte: 'epargne' })]
    expect(soldes(depart, ops)).toEqual({ courant: 100000 + 200000 - 30000 - 20000 + 5000 - 1000, epargne: 50000 + 20000 - 5000 + 300 + 200 })
  })
  it('ignore ce qui précède le solde de départ et ce qui est supprimé', () => {
    expect(soldes(depart, [op('depense', 999, '2026-11-30'), op('depense', 1, undefined, { supprime: true }), op('depense', 100, '2026-12-01')]).courant).toBe(99900)
  })
  it('donne le solde à une date', () => expect(soldes(depart, [op('depense', 100, '2026-12-05'), op('depense', 200, '2026-12-20')], '2026-12-10').courant).toBe(99900))
})

describe('résumé du mois', () => {
  it('compte l’épargne en dépense et en revenu, mais ni les intérêts ni les ajustements', () => {
    const r = resume([op('depense', 1000, undefined, { categorieId: 'a' }), op('versement', 2000, undefined, { categorieId: 'e' }), op('retrait', 500), op('revenu', 3000), op('interet', 70), op('ajustement', 80), op('depense', 9, '2027-01-01')], '2026-12-01', '2026-12-31')
    expect([r.depenses, r.revenus]).toEqual([3000, 3500])
    expect([...r.parCategorie]).toEqual([['a', 1000], ['e', 2000]])
  })
})

describe('prévision', () => {
  const programmes = [prog('loyer', 65000, '2026-12-28', { frequence: mois }), prog('assurance', 9000, '2026-12-29'), prog('abonnements', 3000, '2026-12-30')]
  it('retrouve l’exemple du cahier des charges : 1 500 € deviennent 730 €', () => {
    const p = prevision(150000, aVenir(programmes, [], '2026-12-31'))
    expect(p.final).toBe(73000)
    expect(p.points.map((x) => x.solde)).toEqual([85000, 76000, 73000])
  })
  it('ne compte ni les payées ni les annulées, mais garde les retards', () => {
    const etats = [{ id: 'loyer:2026-12-28', programmeId: 'loyer', statut: 'payee' as const }, { id: 'assurance:2026-12-29', programmeId: 'assurance', statut: 'annulee' as const }]
    expect(aVenir(programmes, etats, '2027-01-28').map((e) => e.id)).toEqual(['abonnements:2026-12-30', 'loyer:2027-01-28'])
  })
  it('ajoute les revenus et retire les versements programmés', () => {
    const l = aVenir([prog('salaire', 1000, '2026-12-26', { type: 'revenu' }), prog('cote', 300, '2026-12-27', { type: 'versement' })], [], '2026-12-31')
    expect(prevision(0, l).final).toBe(700)
  })
})

describe('récurrences', () => {
  it('revient au 31 après un mois court', () => {
    expect(echeances([prog('p', 1, '2027-01-31', { frequence: mois })], [], '2027-04-30').map((e) => e.date)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  })
  it('gère semaine, trimestre, année et fin', () => {
    const d = (frequence: Programme['frequence'], fin?: string) => echeances([prog('p', 1, '2026-01-01', { frequence, fin })], [], '2027-01-01').length
    expect([d({ unite: 'semaine', pas: 2 }), d({ unite: 'mois', pas: 3 }), d({ unite: 'an', pas: 1 }), d(mois, '2026-03-01'), d(undefined)]).toEqual([27, 5, 2, 3, 1])
  })
  it('suit une échéance déplacée, dans les deux sens', () => {
    const p = [prog('p', 1, '2026-12-28', { frequence: mois })]
    const avancee = [{ id: 'p:2027-01-28', programmeId: 'p', statut: 'prevue' as const, date: '2026-12-30' }]
    const reculee = [{ id: 'p:2026-12-28', programmeId: 'p', statut: 'prevue' as const, date: '2027-01-03' }]
    expect(echeances(p, avancee, '2026-12-31').map((e) => e.date)).toEqual(['2026-12-28', '2026-12-30'])
    expect(echeances(p, reculee, '2026-12-31')).toEqual([])
  })
  it('s’écrit en français', () => {
    expect([mois, { unite: 'mois', pas: 3 }, { unite: 'semaine', pas: 2 }, { unite: 'an', pas: 1 }].map((f) => ecrireFrequence(f as NonNullable<Programme['frequence']>))).toEqual(['chaque mois', 'tous les 3 mois', 'toutes les 2 semaines', 'chaque année'])
  })
  it('se scinde sans trou, sans doublon et sans perdre le 31', () => {
    const [a, b] = scinder(prog('p', 100, '2027-01-31', { frequence: mois }), '2027-02-28', 'q', { montant: 200 })
    expect(echeances([a, b], [], '2027-03-31').map((e) => [e.date, e.montant])).toEqual([['2027-01-31', 100], ['2027-02-28', 200], ['2027-03-31', 200]])
  })
})

describe('jauge, budgets et objectifs', () => {
  const r = { reserve: 1000, seuils: { vert: 0.5, orange: 0.2 } }
  it('change de couleur aux seuils', () => {
    expect([1500, 500, 499, 200, 199, -10].map((c) => jauge(c, r))).toEqual([
      { part: 1, etat: 'vert' }, { part: 0.5, etat: 'vert' }, { part: 0.499, etat: 'orange' }, { part: 0.2, etat: 'orange' }, { part: 0.199, etat: 'rouge' }, { part: 0, etat: 'rouge' }])
    expect(jauge(10, { ...r, reserve: 0 })).toEqual({ part: 1, etat: 'vert' })
  })
  it('alerte à 80 % puis au dépassement', () => {
    expect([79, 80, 100, 101].map((c) => suiviBudget(c, 100).etat)).toEqual(['normal', 'proche', 'proche', 'depasse'])
    expect(suiviBudget(156, 150).reste).toBe(-6)
  })
  it('suit le mois en cours, le budget global d’abord puis le plus entamé', () => {
    const c = (id: string) => [id, { id, nom: id, icone: 'rond', couleur: '#000', type: 'depense' as const }] as const
    const ops = [
      op('depense', 9000, '2026-12-01', { categorieId: 'courses' }), op('depense', 2100, '2026-12-31', { categorieId: 'loisirs' }), op('versement', 5000, '2026-12-10', { categorieId: 'cat-epargne' }),
      op('depense', 99999, '2026-11-30', { categorieId: 'courses' }), op('depense', 99999, '2026-12-10', { categorieId: 'courses', supprime: true }), op('revenu', 99999), op('retrait', 99999), op('interet', 99999),
    ]
    const budgets = [
      { id: 'c', categorieId: 'courses', montant: 20000 }, { id: 'l', categorieId: 'loisirs', montant: 2000 }, { id: 'g', montant: 20000 },
      { id: 's', categorieId: 'courses', montant: 1, supprime: true }, { id: 'o', categorieId: 'disparue', montant: 1 },
    ]
    const suivi = budgetsDuMois(budgets, new Map([c('courses'), c('loisirs')]), ops, '2026-12-25')
    expect(suivi.map((s) => [s.budget.id, s.consomme, s.reste, s.etat, s.part])).toEqual([['g', 16100, 3900, 'proche', 0.805], ['l', 2100, -100, 'depasse', 1], ['c', 9000, 11000, 'normal', 0.45]])
    expect(budgetsDuMois(budgets, new Map(), ops, '2027-01-01').map((s) => s.consomme)).toEqual([0])
  })
  it('répartit l’épargne entre les livrets, à partir de la date de départ', () => {
    const livrets = [{ id: 'a', nom: 'A', dejaEconomise: 30000 }, { id: 'b', nom: 'B', dejaEconomise: 5000, supprime: true }]
    const r = repartitionEpargne(depart, livrets, [
      op('versement', 10000, undefined, { objectifId: 'a' }),
      op('retrait', 4000, undefined, { objectifId: 'a' }),
      op('versement', 700, undefined, { objectifId: 'b' }),
      op('versement', 9900, '2026-11-30', { objectifId: 'a' }),
    ])
    expect([r.total, r.parts.get('a'), r.parts.has('b'), r.sansLivret]).toEqual([56700, 36000, false, 20700])
  })
  it('prend sur l’épargne sans livret seulement si on le demande, et résorbe un excès', () => {
    expect([partPrise(500, 300, true), partPrise(200, 300, true), partPrise(500, 300, false), partPrise(500, -100, true)]).toEqual([300, 200, 0, 0])
    expect([partPrise(-500, 300, true), partPrise(-500, -200, false), partPrise(-100, -200, false)].map((x) => x + 0)).toEqual([0, -200, -100])
  })
})
