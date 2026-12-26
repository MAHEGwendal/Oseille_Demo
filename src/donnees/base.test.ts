import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { repartitionEpargne, soldes } from '../coeur/calculs'
import { aVenir } from '../coeur/echeances'
import type { Programme } from '../coeur/types'
import { Base, TABLES } from './base'

const JOUR = '2026-12-25'
let base: Base
let n = 0

beforeEach(async () => {
  base = new Base(`test-${n++}`)
  await base.initialiser({ date: '2026-12-01', courant: 150000, epargne: 104000 }, 250000)
})
afterEach(() => base.delete())

const etat = async (b = base) => soldes((await b.reglages.get('reglages'))!.depart, await b.operations.toArray())
const prevues = async (jusqua = '2027-02-28') => aVenir(await base.programmes.toArray(), await base.etats.toArray(), jusqua)
const loyer: Omit<Programme, 'id'> = { type: 'depense', montant: 65000, nom: 'Loyer', categorieId: 'cat-logement', debut: '2026-12-28', frequence: { unite: 'mois', pas: 1 }, auto: false }
const courses = { type: 'depense', montant: 1250, nom: 'Courses', categorieId: 'cat-alimentation', date: JOUR } as const

describe('enregistrement', () => {
  it('conserve tout après fermeture et réouverture', async () => {
    await base.enregistrerOperation(courses, JOUR)
    base.close()
    base = new Base(base.name)
    expect(await etat()).toEqual({ courant: 148750, epargne: 104000 })
  })
  it('met de côté puis récupère entre les deux comptes', async () => {
    await base.enregistrerOperation({ ...courses, type: 'versement', montant: 20000 }, JOUR)
    await base.enregistrerOperation({ ...courses, type: 'retrait', montant: 5000 }, JOUR)
    expect(await etat()).toEqual({ courant: 135000, epargne: 119000 })
  })
  it('programme une date future sans toucher au solde, même après modification', async () => {
    const id = await base.enregistrerOperation(courses, JOUR)
    await base.enregistrerOperation({ ...courses, id, date: '2026-12-26' }, JOUR)
    expect((await etat()).courant).toBe(150000)
    expect((await prevues()).map((e) => [e.nom, e.date])).toEqual([['Courses', '2026-12-26']])
  })
  it('refuse les saisies invalides sans rien écrire', async () => {
    for (const faux of [{ montant: 0 }, { montant: -5 }, { montant: 1.5 }, { nom: ' ' }, { date: '2026-02-30' }]) {
      await expect(async () => base.enregistrerOperation({ ...courses, ...faux }, JOUR)).rejects.toThrow()
    }
    expect(await base.operations.count()).toBe(0)
  })
  it('efface tout et permet de recommencer', async () => {
    await base.enregistrerOperation(courses, JOUR)
    await base.toutEffacer()
    expect(await Promise.all(TABLES.map((t) => base.table(t).count()))).toEqual(TABLES.map(() => 0))
    await base.initialiser({ date: JOUR, courant: 5000, epargne: 0 }, 10000)
    expect(await etat()).toEqual({ courant: 5000, epargne: 0 })
  })
  it('refuse une seconde configuration', () => expect(base.initialiser({ date: JOUR, courant: 0, epargne: 0 }, 0)).rejects.toThrow('déjà'))
})

describe('échéances', () => {
  beforeEach(() => base.enregistrerProgramme(loyer))

  it('ne paie qu’une fois, même en double clic', async () => {
    const [e] = await prevues()
    await Promise.all([base.payer(e!, '2026-12-28'), base.payer(e!, '2026-12-28')])
    expect((await etat()).courant).toBe(85000)
    expect((await prevues()).map((x) => x.date)).toEqual(['2027-01-28', '2027-02-28'])
  })
  it('n’écrase pas un montant corrigé quand on repaie depuis un écran périmé', async () => {
    const [e] = await prevues()
    await base.payer(e!, '2026-12-28')
    const paye = (await base.operations.get(`op:${e!.id}`))!
    await base.enregistrerOperation({ ...paye, montant: 66000 }, '2026-12-28')
    await base.payer(e!, '2026-12-28')
    expect((await etat()).courant).toBe(84000)
  })
  it('redevient à payer si l’opération est supprimée, puis se repaie', async () => {
    const [e] = await prevues()
    await base.payer(e!, '2026-12-28')
    await base.supprimerOperation(`op:${e!.id}`)
    expect([(await etat()).courant, (await prevues()).length]).toEqual([150000, 3])
    await base.payer(e!, '2026-12-29')
    expect((await etat()).courant).toBe(85000)
  })
  it('annule une suppression, échéance comprise', async () => {
    const [e] = await prevues()
    await base.payer(e!, '2026-12-28')
    const paye = (await base.operations.get(`op:${e!.id}`))!
    await base.supprimerOperation(paye.id)
    await base.restaurerOperation(paye)
    expect([(await etat()).courant, (await prevues()).length]).toEqual([85000, 2])
  })
  it('annule ou modifie une seule échéance', async () => {
    const [a, b] = await prevues()
    await base.annuler(a!)
    await base.modifierEcheance(b!, { montant: 70000 })
    expect((await prevues()).map((e) => e.montant)).toEqual([70000, 65000])
  })
  it('modifie les suivantes sans refaire payer une échéance réglée en avance', async () => {
    const [, janvier, fevrier] = await prevues()
    await base.payer(fevrier!, JOUR)
    await base.modifierSuivantes(janvier!, { montant: 68000 })
    expect((await prevues('2027-03-28')).map((e) => [e.date, e.montant])).toEqual([['2026-12-28', 65000], ['2027-01-28', 68000], ['2027-03-28', 68000]])
  })
  it('garde l’historique quand la récurrence s’arrête', async () => {
    const [e] = await prevues()
    await base.payer(e!, JOUR)
    await base.supprimerProgramme(e!.programme.id)
    expect([(await etat()).courant, (await prevues()).length]).toEqual([85000, 0])
  })
  it('règle seulement les paiements automatiques échus, à leur date', async () => {
    await base.enregistrerProgramme({ ...loyer, nom: 'Abonnement', montant: 1000, debut: '2026-11-30', auto: true })
    expect(await base.payerAutomatiques('2027-01-30')).toBe(3)
    expect(await base.payerAutomatiques('2027-01-30')).toBe(0)
    expect((await base.operations.toArray()).map((o) => o.date).sort()).toEqual(['2026-11-30', '2026-12-30', '2027-01-30'])
  })
})

describe('ajout programmé', () => {
  const abo = { type: 'depense', montant: 1000, nom: 'Musique', categorieId: 'cat-abonnements' } as const
  const mois = { unite: 'mois', pas: 1 } as const

  it('enregistre une répétition passée une seule fois, puis prévoit la suite', async () => {
    await base.ajouter({ ...abo, date: '2026-10-31' }, { frequence: mois, auto: false }, JOUR)
    expect((await base.operations.toArray()).map((o) => o.date)).toEqual(['2026-10-31'])
    expect((await prevues()).map((e) => e.date)).toEqual(['2026-12-31', '2027-01-31', '2027-02-28'])
  })
  it('programme une date future sans toucher au solde', async () => {
    const r = await base.ajouter({ ...abo, date: '2026-12-26' }, { auto: false }, JOUR)
    expect([r.operationId, await base.operations.count(), (await prevues()).length]).toEqual([undefined, 0, 1])
  })
  it('refuse une fin avant le début sans rien écrire', async () => {
    await expect(async () => base.ajouter({ ...abo, date: '2026-12-26' }, { frequence: mois, fin: '2026-12-01', auto: false }, JOUR)).rejects.toThrow('fin')
    expect(await base.programmes.count()).toBe(0)
  })
  it('ne recrée pas un paiement automatique supprimé', async () => {
    await base.ajouter({ ...abo, date: '2026-12-26' }, { frequence: mois, auto: true }, JOUR)
    await base.payerAutomatiques('2026-12-26')
    await base.supprimerOperation((await base.operations.toArray())[0]!.id)
    expect(await base.payerAutomatiques('2026-12-27')).toBe(0)
    expect((await etat()).courant).toBe(150000)
  })
  it('annule un paiement fait à la main, même sur une série automatique', async () => {
    await base.ajouter({ ...abo, date: '2026-12-26' }, { auto: true }, JOUR)
    const [e] = await prevues()
    await base.payer(e!, JOUR)
    await base.annulerPaiement(e!)
    expect([(await etat()).courant, (await prevues()).length]).toEqual([150000, 1])
  })
  it('reporte une échéance payée sans la compter deux fois', async () => {
    await base.ajouter({ ...abo, date: '2026-12-26' }, { auto: false }, JOUR)
    const [e] = await prevues()
    await base.payer(e!, JOUR)
    const o = (await base.operations.toArray())[0]!
    await base.enregistrerOperation({ ...o, date: '2027-01-10', montant: 1200 }, JOUR)
    expect([(await etat()).courant, (await prevues()).map((x) => [x.date, x.montant])]).toEqual([150000, [['2027-01-10', 1200]]])
  })
  it('arrête une série à partir d’une échéance, puis la rétablit', async () => {
    await base.ajouter({ ...abo, date: '2026-12-26' }, { frequence: mois, auto: false }, JOUR)
    const [a, b] = await prevues()
    await base.arreter(b!)
    expect((await prevues()).map((e) => e.date)).toEqual(['2026-12-26'])
    await base.enregistrerProgramme(b!.programme)
    expect(await prevues()).toHaveLength(3)
    await base.arreter(a!)
    expect([await prevues(), await base.compterUsages('cat-abonnements')]).toEqual([[], 0])
  })
  it('annule une échéance puis la rétablit', async () => {
    await base.ajouter({ ...abo, date: '2026-12-26' }, { auto: false }, JOUR)
    const [e] = await prevues()
    await base.annuler(e!)
    expect(await prevues()).toEqual([])
    await base.retablir(e!)
    expect(await prevues()).toHaveLength(1)
  })
})

describe('budgets', () => {
  it('garde un seul budget par catégorie et refuse un montant nul', async () => {
    await base.enregistrerBudget(undefined, 90000)
    await base.enregistrerBudget('cat-loisirs', 5000)
    await base.enregistrerBudget('cat-loisirs', 8000)
    expect((await base.budgets.toArray()).map((b) => [b.categorieId, b.montant])).toEqual([['cat-loisirs', 8000], [undefined, 90000]])
    for (const montant of [0, -1, 1.5, NaN]) expect(() => base.enregistrerBudget(undefined, montant)).toThrow('supérieur à zéro')
  })
})

describe('catégories', () => {
  it('déplace opérations et échéances avant de supprimer', async () => {
    const id = await base.enregistrerOperation(courses, JOUR)
    await base.enregistrer('budgets', { id: 'b', categorieId: 'cat-alimentation', montant: 40000 })
    await base.supprimerCategorie('cat-alimentation', 'cat-loisirs')
    expect((await base.operations.get(id))!.categorieId).toBe('cat-loisirs')
    expect((await base.budgets.get('b'))!.supprime).toBe(true)
    expect([await base.compterUsages('cat-alimentation'), await base.compterUsages('cat-loisirs')]).toEqual([0, 1])
    await base.supprimerOperation(id)
    expect(await base.compterUsages('cat-loisirs')).toBe(0)
    await expect(base.supprimerCategorie('cat-loisirs', 'cat-salaire')).rejects.toThrow('même type')
  })
})

describe('livrets', () => {
  const repartition = async () => repartitionEpargne((await base.reglages.get('reglages'))!.depart, await base.objectifs.toArray(), await base.operations.toArray())
  const livret = async (nom: string) => (await base.objectifs.toArray()).find((l) => l.nom === nom)!

  it('prend sur l’épargne existante puis ajoute le reste, sans revenu ni dépense', async () => {
    await base.enregistrerLivret({ nom: ' Livret A ' }, 300000, true)
    const a = await livret('Livret A')
    expect([(await repartition()).total, (await repartition()).parts.get(a.id), (await repartition()).sansLivret]).toEqual([300000, 300000, 0])
    expect(await base.operations.count()).toBe(0)
    expect((await etat()).courant).toBe(150000)
  })
  it('suit les versements et corrige le solde après les intérêts', async () => {
    await base.enregistrerLivret({ nom: 'LDDS', cible: 1200000 }, 50000, true)
    const l = await livret('LDDS')
    await base.enregistrerOperation({ type: 'versement', montant: 10000, nom: 'Mis de côté', objectifId: l.id, date: JOUR }, JOUR)
    await base.enregistrerLivret({ id: l.id, nom: 'LDDS' }, 61500, false)
    const r = await repartition()
    expect([r.parts.get(l.id), r.sansLivret, r.total]).toEqual([61500, 54000, 115500])
    expect((await livret('LDDS')).cible).toBeUndefined()
  })
  it('verse une échéance sur le livret choisi', async () => {
    await base.enregistrerLivret({ nom: 'PEL' }, 0, true)
    const l = await livret('PEL')
    await base.enregistrerProgramme({ ...loyer, type: 'versement', nom: 'Virement', objectifId: l.id, debut: JOUR, auto: true })
    await base.payerAutomatiques(JOUR)
    expect((await repartition()).parts.get(l.id)).toBe(65000)
  })
  it('refuse un solde invalide ou une épargne de départ négative, sans rien écrire', async () => {
    for (const faux of [-1, 1.5, NaN]) await expect(async () => base.enregistrerLivret({ nom: 'X' }, faux, true)).rejects.toThrow()
    expect(() => base.enregistrerLivret({ nom: ' ' }, 0, true)).toThrow()
    await base.enregistrerLivret({ nom: 'A' }, 104000, true)
    const l = await livret('A')
    await base.enregistrerOperation({ type: 'versement', montant: 5000, nom: 'v', objectifId: l.id, date: JOUR }, JOUR)
    await expect(base.enregistrerLivret({ id: l.id, nom: 'B' }, 4000, false)).rejects.toThrow('négative')
    expect((await livret('A')).dejaEconomise).toBe(104000)
    await base.enregistrerOperation({ type: 'retrait', montant: 110000, nom: 'r', objectifId: l.id, date: JOUR }, JOUR)
    await base.enregistrerLivret({ id: l.id, nom: 'Renommé' }, -1000, false)
    expect((await repartition()).parts.get(l.id)).toBe(-1000)
  })
})
