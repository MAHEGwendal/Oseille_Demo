import { liveQuery } from 'dexie'
import { effectScope, onScopeDispose, shallowRef, type ShallowRef } from 'vue'
import { aujourdhui } from '../coeur/dates'
import { parDateDecroissante } from '../coeur/calculs'
import { Base } from './base'

export const base = new Base()

export const panne = shallowRef(false)

export const jour = shallowRef(aujourdhui())
document.addEventListener('visibilitychange', () => (jour.value = aujourdhui()))

export function useLecture<T>(lire: () => Promise<T>): Readonly<ShallowRef<T | undefined>> {
  const valeur = shallowRef<T>()
  const abonnement = liveQuery(lire).subscribe({
    next: (v) => (valeur.value = v),
    error: (e) => {
      console.error(e)
      panne.value = true
    },
  })
  onScopeDispose(() => abonnement.unsubscribe())
  return valeur
}

function partager<T>(lire: () => Promise<T>): () => Readonly<ShallowRef<T | undefined>> {
  let valeur: Readonly<ShallowRef<T | undefined>> | undefined
  return () => (valeur ??= effectScope(true).run(() => useLecture(lire))!)
}

export const useOperations = partager(async () => (await base.operations.toArray()).filter((o) => !o.supprime).sort(parDateDecroissante))
export const useProgrammes = partager(async () => [await base.programmes.toArray(), await base.etats.toArray()] as const)
export const useCategories = partager(async () => new Map((await base.categories.toArray()).filter((c) => !c.supprime).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((c) => [c.id, c])))
export const useBudgets = partager(async () => (await base.budgets.toArray()).filter((b) => !b.supprime))
export const useLivrets = partager(async () => (await base.objectifs.toArray()).filter((l) => !l.supprime).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')))
export const useReglages = partager(async () => (await base.reglages.get('reglages')) ?? null)
