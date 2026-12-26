<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { enSaisie, lireMontant } from '../coeur/argent'
import { repartitionEpargne } from '../coeur/calculs'
import { ecrireJour, estJour } from '../coeur/dates'
import { devinerCategorie, lireSaisie, NOMS_EPARGNE } from '../coeur/saisie'
import type { Frequence, Operation, Reglages } from '../coeur/types'
import { base, jour, useCategories, useLivrets, useOperations } from '../donnees'
import { montrer } from './affichage'
import ChampsRepetition from './ChampsRepetition.vue'
import LigneOperation from './LigneOperation.vue'
import Volet from './Volet.vue'

const props = defineProps<{ reglages: Reglages; operation?: Operation }>()
const emit = defineEmits<{ fermer: []; fait: [texte: string, annuler: () => Promise<void>] }>()

const BOUTONS = { depense: 'Ajouter la dépense', revenu: 'Ajouter le revenu', versement: 'Mettre de côté', retrait: 'Récupérer' }
type Type = keyof typeof BOUTONS

const initiale = props.operation
const type = ref<Type>((initiale?.type as Type) ?? 'depense')
const saisie = ref('')
const montantSaisi = ref(initiale ? enSaisie(initiale.montant) : '')
const nomSaisi = ref(initiale?.nom ?? '')
const choix = ref(initiale?.categorieId)
const date = ref(initiale?.date ?? jour.value)
const description = ref(initiale?.description ?? '')
const frequence = ref<Frequence>()
const fin = ref('')
const auto = ref(false)
const erreur = ref('')
const envoi = ref(false)
const volet = useTemplateRef('volet')
const champ = useTemplateRef('champ')

const parId = useCategories()
const categories = computed(() => parId.value && [...parId.value.values()])
const operations = useOperations()

const livrets = useLivrets()
const livretChoisi = ref(initiale && (initiale.objectifId ?? ''))
const livretId = computed({
  get() {
    const existe = (id?: string) => (livrets.value?.some((l) => l.id === id) ? id : undefined)
    if (livretChoisi.value !== undefined) return existe(livretChoisi.value) ?? ''
    return existe(operations.value?.find((o) => o.type === 'versement' || o.type === 'retrait')?.objectifId) ?? livrets.value?.[0]?.id ?? ''
  },
  set: (id) => (livretChoisi.value = id),
})

const epargne = computed(() => type.value === 'versement' || type.value === 'retrait')
const lu = computed(() => {
  if (!initiale) return lireSaisie(saisie.value)
  const montant = lireMontant(montantSaisi.value)
  return montant ? { montant, nom: nomSaisi.value.trim() } : null
})
const possibles = computed(() => (categories.value ?? []).filter((c) => c.type === type.value))
const categorieId = computed({
  get() {
    if (type.value === 'versement') return categories.value?.find((c) => c.id === 'cat-epargne')?.id
    if (type.value === 'retrait') return undefined
    return choix.value ?? devinerCategorie(lu.value?.nom ?? '', type.value, categories.value ?? [], operations.value ?? [])
  },
  set: (id) => (choix.value = id),
})
const categorie = computed(() => categories.value?.find((c) => c.id === categorieId.value))
const nom = computed(() => lu.value?.nom || NOMS_EPARGNE[type.value] || categorie.value?.nom || '')

const future = computed(() => estJour(date.value) && date.value > jour.value)
const avertissement = computed(() => {
  if (future.value) return `Ton solde ne changera pas aujourd'hui. Tu la retrouveras dans « À venir », le ${ecrireJour(date.value)}.`
  if (frequence.value) return "Celle-ci est enregistrée tout de suite, les suivantes apparaîtront dans « À venir »."
  if (estJour(date.value) && date.value < props.reglages.depart.date) return `Avant ton solde de départ du ${ecrireJour(props.reglages.depart.date)} : l'opération comptera dans les statistiques, pas dans tes soldes.`
  if (type.value !== 'retrait' || !lu.value || !operations.value) return ''
  const { parts, sansLivret } = repartitionEpargne(props.reglages.depart, livrets.value ?? [], operations.value.filter((o) => o.id !== initiale?.id))
  const disponible = parts.get(livretId.value) ?? sansLivret
  if (lu.value.montant <= disponible) return ''
  const livret = livrets.value?.find((l) => l.id === livretId.value)
  return livret ? `Il y a ${montrer(disponible)} sur ${livret.nom} : son solde deviendrait négatif.` : `Tu as ${montrer(disponible)} ${livrets.value?.length ? "d'épargne sans livret" : "d'épargne"} : ce montant deviendrait négatif.`
})

watch(type, () => (choix.value = undefined))
watch([type, saisie, montantSaisi, date, frequence, fin], () => (erreur.value = ''))

async function supprimer() {
  if (envoi.value || !initiale) return
  envoi.value = true
  try {
    await base.supprimerOperation(initiale.id)
    emit('fait', `${initiale.nom}, ${montrer(initiale.montant)} : c'est supprimé.`, () => base.restaurerOperation(initiale))
    volet.value?.fermer()
  } catch (e) {
    console.error(e)
    erreur.value = "La suppression a échoué, rien n'a changé. Réessaie."
  } finally {
    envoi.value = false
  }
}

async function enregistrer() {
  if (envoi.value) return
  if (!lu.value) {
    erreur.value = initiale ? 'Écris un montant, par exemple 12,50.' : 'Écris un montant, par exemple 12,50 courses.'
    champ.value?.focus()
    return
  }
  const f = frequence.value
  if (!estJour(date.value)) erreur.value = 'Choisis une date.'
  else if (f && !(Number.isInteger(f.pas) && f.pas > 0)) erreur.value = "L'intervalle doit être un nombre entier, à partir de 1."
  else if (f && fin.value && fin.value < date.value) erreur.value = 'La dernière date doit suivre la première.'
  if (erreur.value) return
  envoi.value = true
  try {
    const { montant } = lu.value
    const o = { type: type.value, montant, nom: nom.value, categorieId: categorieId.value, objectifId: (epargne.value && livretId.value) || undefined, date: date.value, description: description.value.trim() || undefined }
    if (initiale) {
      const id = await base.enregistrerOperation({ ...initiale, ...o })
      emit('fait', `${o.nom}, ${montrer(montant)} : c'est ${future.value ? 'reporté' : 'modifié'}.`, async () => {
        if (id !== initiale.id) await base.supprimerProgramme(id)
        await base.restaurerOperation(initiale)
      })
    } else {
      const { operationId, programmeId } = await base.ajouter(o, { frequence: f && { ...f }, fin: (f && fin.value) || undefined, auto: (!!f || future.value) && auto.value })
      emit('fait', `${o.nom}, ${montrer(montant)} : c'est ${future.value ? 'programmé' : 'ajouté'}.`, async () => {
        if (operationId) await base.supprimerOperation(operationId)
        if (programmeId) await base.supprimerProgramme(programmeId)
      })
    }
    volet.value?.fermer()
  } catch (e) {
    console.error(e)
    erreur.value = "L'enregistrement a échoué, rien n'a changé. Vérifie l'espace libre de ton appareil, puis réessaie."
  } finally {
    envoi.value = false
  }
}
</script>

<template>
  <Volet ref="volet" :titre="initiale ? 'Modifier' : 'Ajouter'" @fermer="emit('fermer')">
    <form novalidate class="grid gap-5" @submit.prevent="enregistrer">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Type d'opération">
        <button type="button" class="puce" :aria-pressed="type === 'depense'" @click="type = 'depense'">Dépense</button>
        <button type="button" class="puce" :aria-pressed="type === 'revenu'" @click="type = 'revenu'">Revenu</button>
        <button type="button" class="puce" :aria-pressed="epargne" @click="type = 'versement'">Épargne</button>
      </div>
      <div v-if="epargne" class="flex flex-wrap gap-2" role="group" aria-label="Sens">
        <button type="button" class="puce" :aria-pressed="type === 'versement'" @click="type = 'versement'">Mettre de côté</button>
        <button type="button" class="puce" :aria-pressed="type === 'retrait'" @click="type = 'retrait'">Récupérer</button>
      </div>
      <label v-if="epargne && livrets?.length" class="grid gap-1 font-bold">Livret
        <select v-model="livretId" class="champ"><option v-for="l in livrets" :key="l.id" :value="l.id">{{ l.nom }}</option><option value="">Sans livret</option></select>
      </label>
      <template v-if="initiale">
        <label class="grid gap-1 font-bold">Montant<input ref="champ" v-model="montantSaisi" inputmode="decimal" autocomplete="off" aria-describedby="erreur-ajout" :aria-invalid="!!erreur && !lu" class="champ min-h-16 text-2xl" /></label>
        <label class="grid gap-1 font-bold">Nom<input v-model="nomSaisi" autocomplete="off" class="champ" /></label>
      </template>
      <label v-else class="grid gap-1 font-bold">Montant et nom
        <input ref="champ" v-model="saisie" autofocus autocomplete="off" enterkeyhint="done" :placeholder="epargne ? '200,00' : '12,50 courses'" aria-describedby="erreur-ajout" :aria-invalid="!!erreur && !lu" class="champ min-h-16 text-2xl" />
      </label>
      <div v-if="!initiale" class="min-h-14" aria-live="polite">
        <LigneOperation v-if="lu" :operation="{ type, montant: lu.montant, nom }" :categorie="categorie" :detail="categorie?.nom ?? 'Épargne'" />
        <p v-else class="opacity-80">{{ epargne ? 'Écris le montant, et un nom si tu veux.' : 'Écris un montant et un mot, la catégorie se remplit toute seule.' }}</p>
      </div>
      <label v-if="!epargne" class="grid gap-1 font-bold">Catégorie
        <select v-model="categorieId" class="champ"><option v-for="c in possibles" :key="c.id" :value="c.id">{{ c.nom }}</option></select>
      </label>
      <label class="grid gap-1 font-bold">Date<input v-model="date" type="date" class="champ" /></label>
      <ChampsRepetition v-if="!initiale" v-model:frequence="frequence" v-model:fin="fin" v-model:auto="auto" :programmee="!!frequence || future" :min="date" />
      <label class="grid gap-1 font-bold">Description facultative<input v-model="description" autocomplete="off" maxlength="200" class="champ" /></label>
      <p v-if="avertissement" class="feuille-5 bg-panneau px-5 py-3" role="status">{{ avertissement }}</p>
      <p id="erreur-ajout" class="font-bold empty:hidden" role="alert">{{ erreur }}</p>
      <button type="submit" :disabled="envoi" class="feuille-6 min-h-13 cursor-pointer bg-accent px-8 font-bold text-sur-accent hover:underline disabled:opacity-60">{{ initiale ? 'Enregistrer' : BOUTONS[type] }}</button>
      <button v-if="initiale" type="button" :disabled="envoi" class="min-h-11 cursor-pointer font-bold underline underline-offset-4" @click="supprimer">Supprimer cette opération</button>
    </form>
  </Volet>
</template>
