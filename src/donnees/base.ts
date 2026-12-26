import Dexie, { type Table } from 'dexie'
import { partPrise, repartitionEpargne } from '../coeur/calculs'
import { ajouterJours, aujourdhui, estJour } from '../coeur/dates'
import { arreterAvant, aVenir, dateTheorique, idEcheance, operationDe, scinder } from '../coeur/echeances'
import type { Budget, Categorie, Echeance, EtatEcheance, Frequence, Jour, Livret, Operation, Programme, Reglages } from '../coeur/types'

export interface Tables {
  operations: Operation
  programmes: Programme
  etats: EtatEcheance
  categories: Categorie
  budgets: Budget
  objectifs: Livret
  reglages: Reglages
}
export type NomTable = keyof Tables

export const TABLES: NomTable[] = ['operations', 'programmes', 'etats', 'categories', 'budgets', 'objectifs', 'reglages']

const CATEGORIES: [string, Categorie['type'], string, string][] = [
  ['Alimentation', 'depense', 'panier', '#7B52C7'],
  ['Logement', 'depense', 'maison', '#7D4A6B'],
  ['Transport', 'depense', 'bus', '#0E6F8F'],
  ['Voiture', 'depense', 'auto', '#2F6FD0'],
  ['Loisirs', 'depense', 'etoile', '#0B7F93'],
  ['Santé', 'depense', 'coeur', '#5660A8'],
  ['Shopping', 'depense', 'sac', '#B83A92'],
  ['Abonnements', 'depense', 'boucle', '#3F7CA8'],
  ['Assurances', 'depense', 'bouclier', '#4A5A8A'],
  ['Épargne', 'depense', 'feuille', '#7A5C99'],
  ['Autre dépense', 'depense', 'rond', '#6A6F7A'],
  ['Salaire', 'revenu', 'piece', '#69627A'],
  ['Cadeaux', 'revenu', 'cadeau', '#A0457F'],
  ['Remboursement', 'revenu', 'boucle', '#4F6C9A'],
  ['Autre revenu', 'revenu', 'rond', '#6A6F7A'],
]
const idCategorie = (nom: string) =>
  `cat-${nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ /g, '-')}`

export const CATEGORIES_DEPART: Categorie[] = CATEGORIES.map(([nom, type, icone, couleur]) => ({ id: idCategorie(nom), nom, type, icone, couleur }))

const nouvelId = () => crypto.randomUUID()

function verifier(m: { montant: number; nom: string }, signeLibre = false) {
  if (!Number.isSafeInteger(m.montant) || (signeLibre ? m.montant === 0 : m.montant <= 0)) throw new Error('Le montant doit être supérieur à zéro.')
  if (!m.nom.trim()) throw new Error('Le nom est obligatoire.')
}
function verifierJour(j: Jour) {
  if (!estJour(j)) throw new Error('La date est invalide.')
}

function verifierProgramme(p: Omit<Programme, 'id'>) {
  verifier(p)
  verifierJour(p.debut)
  if (p.fin) verifierJour(p.fin)
  if (p.fin && p.fin < p.debut) throw new Error('La fin précède le début.')
  if (p.frequence && !(Number.isInteger(p.frequence.pas) && p.frequence.pas > 0)) throw new Error('La fréquence est invalide.')
}

export interface Repetition {
  frequence?: Frequence
  fin?: Jour
  auto: boolean
}

export class Base extends Dexie {
  declare operations: Table<Operation, string>
  declare programmes: Table<Programme, string>
  declare etats: Table<EtatEcheance, string>
  declare categories: Table<Categorie, string>
  declare budgets: Table<Budget, string>
  declare objectifs: Table<Livret, string>
  declare reglages: Table<Reglages, string>

  constructor(nom = 'oseille-demo') {
    super(nom)
    this.version(1).stores({
      operations: 'id, date, categorieId, echeanceId',
      programmes: 'id, categorieId',
      etats: 'id, programmeId',
      categories: 'id',
      budgets: 'id, categorieId',
      objectifs: 'id',
      reglages: 'id',
    })
  }

  private ecriture<T>(action: () => Promise<T>): Promise<T> {
    return this.transaction('rw', TABLES, action)
  }

  private async poser<N extends NomTable>(table: N, element: Tables[N]): Promise<void> {
    await this.table(table).put(element)
  }

  initialiser(depart: Reglages['depart'], reserve: number): Promise<void> {
    verifierJour(depart.date)
    if (![depart.courant, depart.epargne, reserve].every(Number.isSafeInteger)) throw new Error('Montant invalide.')
    return this.ecriture(async () => {
      if (await this.reglages.get('reglages')) throw new Error("L'application est déjà configurée.")
      await this.poser('reglages', { id: 'reglages', depart, reserve, seuils: { vert: 0.5, orange: 0.2 } })
      await this.categories.bulkPut(CATEGORIES_DEPART)
    })
  }

  toutEffacer(): Promise<void> {
    return this.ecriture(async () => {
      for (const table of TABLES) await this.table(table).clear()
    })
  }

  modifierReglages(r: Partial<Omit<Reglages, 'id'>>): Promise<void> {
    return this.ecriture(async () => {
      const actuels = await this.reglages.get('reglages')
      if (!actuels) throw new Error("L'application n'est pas encore configurée.")
      await this.poser('reglages', { ...actuels, ...r })
    })
  }

  ajouter(o: Omit<Programme, 'id' | 'debut' | 'aPartirDe' | keyof Repetition> & { date: Jour }, r: Repetition, jour = aujourdhui()): Promise<{ operationId?: string; programmeId?: string }> {
    const { date, ...commun } = o
    const passee = date <= jour
    const programme = { ...commun, ...r, debut: date, aPartirDe: passee ? ajouterJours(jour, 1) : undefined }
    verifierProgramme(programme)
    return this.ecriture(async () => ({
      operationId: passee ? await this.enregistrerOperation(o, jour) : undefined,
      programmeId: r.frequence || !passee ? await this.enregistrerProgramme(programme) : undefined,
    }))
  }

  enregistrerOperation(o: Omit<Operation, 'id'> & { id?: string }, jour = aujourdhui()): Promise<string> {
    verifier(o, o.type === 'ajustement')
    verifierJour(o.date)
    const id = o.id ?? nouvelId()
    return this.ecriture(async () => {
      if (o.date <= jour) {
        await this.poser('operations', { ...o, id, cree: o.cree ?? Date.now() })
        return id
      }
      const { type, montant, nom, categorieId, description, objectifId, date } = o
      if (type === 'ajustement' || type === 'interet') throw new Error('Cette opération ne peut pas être programmée.')
      const etat = o.echeanceId ? await this.etats.get(o.echeanceId) : undefined
      if (o.id) await this.retirerOperation(o.id, true)
      if (etat) {
        await this.poser('etats', { ...etat, statut: 'prevue', date, montant, nom })
        return id
      }
      return this.enregistrerProgramme({ type, montant, nom, categorieId, description, objectifId, debut: date, auto: false })
    })
  }

  supprimerOperation(id: string): Promise<void> {
    return this.ecriture(() => this.retirerOperation(id))
  }

  restaurerOperation(o: Operation): Promise<void> {
    return this.ecriture(async () => {
      await this.poser('operations', { ...o, supprime: false })
      const etat = o.echeanceId ? await this.etats.get(o.echeanceId) : undefined
      if (etat) await this.poser('etats', { ...etat, statut: 'payee' })
    })
  }

  annulerPaiement(e: Echeance): Promise<void> {
    return this.ecriture(() => this.retirerOperation(operationDe(e, e.date).id, true))
  }

  private async retirerOperation(id: string, aRefaire = false): Promise<void> {
    const o = await this.operations.get(id)
    if (!o) return
    await this.poser('operations', { ...o, supprime: true })
    const etat = o.echeanceId ? await this.etats.get(o.echeanceId) : undefined
    if (!etat) return
    const auto = (await this.programmes.get(etat.programmeId))?.auto
    await this.poser('etats', { ...etat, statut: auto && !aRefaire ? 'annulee' : 'prevue' })
  }

  enregistrerProgramme(p: Omit<Programme, 'id'> & { id?: string }): Promise<string> {
    verifierProgramme(p)
    const id = p.id ?? nouvelId()
    return this.ecriture(async () => {
      await this.poser('programmes', { ...p, id })
      return id
    })
  }

  supprimerProgramme(id: string): Promise<void> {
    return this.ecriture(async () => {
      const p = await this.programmes.get(id)
      if (p) await this.poser('programmes', { ...p, supprime: true })
    })
  }

  private async changerEtat(e: Echeance, c: Partial<EtatEcheance>): Promise<void> {
    const actuel = await this.etats.get(e.id)
    await this.poser('etats', { statut: 'prevue', ...actuel, ...c, id: e.id, programmeId: e.programme.id, supprime: false })
  }

  payer(e: Echeance, date = aujourdhui()): Promise<void> {
    verifierJour(date)
    return this.ecriture(async () => {
      const actuel = await this.etats.get(e.id)
      if (actuel && !actuel.supprime && actuel.statut !== 'prevue') return
      await this.poser('operations', { ...operationDe(e, date), cree: Date.now() })
      await this.changerEtat(e, { statut: 'payee' })
    })
  }

  annuler(e: Echeance): Promise<void> {
    if (e.statut === 'payee') throw new Error("Supprime d'abord l'opération payée.")
    return this.ecriture(() => this.changerEtat(e, { statut: 'annulee' }))
  }

  retablir(e: Echeance): Promise<void> {
    return this.ecriture(() => this.changerEtat(e, { statut: 'prevue' }))
  }

  arreter(e: Echeance): Promise<void> {
    return this.ecriture(() => this.poser('programmes', arreterAvant(e.programme, dateTheorique(e.id))))
  }

  modifierEcheance(e: Echeance, c: Pick<Partial<EtatEcheance>, 'date' | 'montant' | 'nom'>): Promise<void> {
    verifier({ montant: c.montant ?? e.montant, nom: c.nom ?? e.nom })
    if (c.date) verifierJour(c.date)
    return this.ecriture(() => this.changerEtat(e, c))
  }

  modifierSuivantes(e: Echeance, changements: Partial<Omit<Programme, 'id'>>): Promise<string> {
    const theorique = dateTheorique(e.id)
    const [ancien, nouveau] = scinder(e.programme, theorique, nouvelId(), changements)
    verifierProgramme(nouveau)
    return this.ecriture(async () => {
      await this.poser('programmes', ancien)
      await this.poser('programmes', nouveau)
      for (const etat of await this.etats.where('programmeId').equals(e.programme.id).toArray()) {
        const date = dateTheorique(etat.id)
        if (date < theorique || etat.statut === 'prevue' || etat.supprime) continue
        const id = idEcheance(nouveau.id, date)
        await this.poser('etats', { ...etat, supprime: true })
        await this.poser('etats', { ...etat, id, programmeId: nouveau.id })
        for (const o of await this.operations.where('echeanceId').equals(etat.id).toArray()) await this.poser('operations', { ...o, echeanceId: id })
      }
      return nouveau.id
    })
  }

  async payerAutomatiques(jour = aujourdhui()): Promise<number> {
    const [programmes, etats] = await Promise.all([this.programmes.toArray(), this.etats.toArray()])
    const dues = aVenir(programmes, etats, jour).filter((e) => e.programme.auto)
    for (const e of dues) await this.payer(e, e.date)
    return dues.length
  }

  enregistrer<N extends 'categories' | 'budgets' | 'objectifs'>(table: N, element: Tables[N]): Promise<void> {
    return this.ecriture(() => this.poser(table, element))
  }

  enregistrerBudget(categorieId: string | undefined, montant: number): Promise<void> {
    if (!Number.isSafeInteger(montant) || montant <= 0) throw new Error('Le montant doit être supérieur à zéro.')
    return this.enregistrer('budgets', { id: categorieId ? `budget-${categorieId}` : 'budget-global', categorieId, montant })
  }

  enregistrerLivret(l: Pick<Livret, 'nom' | 'cible'> & { id?: string }, solde: number, prendre: boolean): Promise<void> {
    const nom = l.nom.trim()
    if (!nom) throw new Error('Le nom est obligatoire.')
    if (!Number.isSafeInteger(solde) || (l.cible !== undefined && !(Number.isSafeInteger(l.cible) && l.cible > 0))) throw new Error('Montant invalide.')
    return this.ecriture(async () => {
      const [reglages, livrets, operations] = await Promise.all([this.reglages.get('reglages'), this.objectifs.toArray(), this.operations.toArray()])
      if (!reglages) throw new Error("L'application n'est pas encore configurée.")
      const { parts, sansLivret } = repartitionEpargne(reglages.depart, livrets, operations)
      const ecart = solde - (parts.get(l.id ?? '') ?? 0)
      if (ecart && solde < 0) throw new Error('Montant invalide.')
      const ajout = ecart - partPrise(ecart, sansLivret, prendre)
      const epargne = reglages.depart.epargne + ajout
      if (ajout < 0 && epargne < 0) throw new Error("L'épargne de départ deviendrait négative.")
      const deja = livrets.find((x) => x.id === l.id)?.dejaEconomise ?? 0
      await this.poser('objectifs', { id: l.id ?? nouvelId(), nom, cible: l.cible, dejaEconomise: deja + ecart })
      if (ajout) await this.poser('reglages', { ...reglages, depart: { ...reglages.depart, epargne } })
    })
  }

  async compterUsages(categorieId: string): Promise<number> {
    const actifs = (e: { supprime?: boolean }) => !e.supprime
    const [operations, programmes] = await Promise.all([
      this.operations.where({ categorieId }).filter(actifs).count(),
      this.programmes.where({ categorieId }).filter(actifs).count(),
    ])
    return operations + programmes
  }

  supprimerCategorie(id: string, vers: string): Promise<void> {
    return this.ecriture(async () => {
      const [ancienne, nouvelle] = await Promise.all([this.categories.get(id), this.categories.get(vers)])
      if (!ancienne || !nouvelle || nouvelle.supprime || id === vers || ancienne.type !== nouvelle.type) throw new Error('Choisis une autre catégorie du même type.')
      for (const o of await this.operations.where('categorieId').equals(id).toArray()) await this.poser('operations', { ...o, categorieId: vers })
      for (const p of await this.programmes.where('categorieId').equals(id).toArray()) await this.poser('programmes', { ...p, categorieId: vers })
      for (const b of await this.budgets.where('categorieId').equals(id).toArray()) await this.poser('budgets', { ...b, supprime: true })
      await this.poser('categories', { ...ancienne, supprime: true })
    })
  }
}
