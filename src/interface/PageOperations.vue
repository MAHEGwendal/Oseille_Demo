<script setup lang="ts">
import { computed, nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import { resume } from '../coeur/calculs'
import { ecrireJour } from '../coeur/dates'
import { filtrer, type Famille, type Filtres } from '../coeur/recherche'
import type { Operation } from '../coeur/types'
import { jour, useCategories, useLivrets, useOperations } from '../donnees'
import { montrer } from './affichage'
import Icone from './Icone.vue'
import LigneOperation from './LigneOperation.vue'

const emit = defineEmits<{ modifier: [o: Operation] }>()

const FAMILLES: Record<Famille, string> = { tout: 'Tout', depenses: 'Dépenses', revenus: 'Revenus', epargne: 'Épargne' }
const AUCUN: Filtres = { texte: '', famille: 'tout', categorieId: '', mois: '' }
const PAR_PAGE = 100

const operations = useOperations()
const categories = useCategories()
const livrets = useLivrets()

const filtres = reactive({ ...AUCUN })
const ouverte = ref(false)
const champ = useTemplateRef('champ')
const affichees = ref(PAR_PAGE)
watch(filtres, () => (affichees.value = PAR_PAGE))

const utilisees = computed(() => {
  const ids = new Set(operations.value?.map((o) => o.categorieId))
  return [...(categories.value?.values() ?? [])].filter((c) => ids.has(c.id))
})
const mois = computed(() => [...new Set(operations.value?.map((o) => o.date.slice(0, 7)))])
const trouvees = computed(() => filtrer(operations.value ?? [], filtres, (id) => categories.value?.get(id ?? '')?.nom))
const total = computed(() => resume(trouvees.value, '', '9999'))

const jours = computed(() => {
  const groupes: { date: string; operations: Operation[] }[] = []
  for (const o of trouvees.value.slice(0, affichees.value)) {
    const dernier = groupes.at(-1)
    if (dernier?.date === o.date) dernier.operations.push(o)
    else groupes.push({ date: o.date, operations: [o] })
  }
  return groupes
})
const titre = (date: string) => ecrireJour(date, { weekday: 'long', day: 'numeric', month: 'long', year: date.slice(0, 4) === jour.value.slice(0, 4) ? undefined : 'numeric' })
const detail = (o: Operation) => [categories.value?.get(o.categorieId ?? '')?.nom ?? 'Épargne', livrets.value?.find((l) => l.id === o.objectifId)?.nom, o.description].filter(Boolean).join(', ')

async function basculer() {
  ouverte.value = !ouverte.value
  if (!ouverte.value) filtres.texte = ''
  await nextTick()
  if (ouverte.value) champ.value?.focus()
}
function effacer() {
  Object.assign(filtres, AUCUN)
  ouverte.value = false
}
</script>

<template>
  <Teleport defer to="#outils">
    <div class="feuille-5 flex h-12 items-center border-2 transition-[width] duration-300 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2" :class="ouverte ? 'ouverte w-full border-encre pc:w-96' : 'w-12 border-transparent'" role="search">
      <button type="button" class="grid h-full w-11 shrink-0 cursor-pointer place-items-center" :aria-expanded="ouverte" :aria-label="ouverte ? 'Fermer la recherche' : 'Rechercher'" @click="basculer"><Icone :nom="ouverte ? 'croix' : 'loupe'" /></button>
      <input
        v-if="ouverte" ref="champ" v-model="filtres.texte" type="search" enterkeyhint="search" aria-label="Rechercher une opération" placeholder="Nom, montant, date…"
        class="h-full w-full min-w-0 bg-transparent pr-3 outline-none placeholder:text-encre/65 [&::-webkit-search-cancel-button]:hidden" @keydown.esc.prevent="basculer"
      />
    </div>
  </Teleport>

  <div v-if="operations" class="mt-4 max-w-4xl">
    <p v-if="!operations.length">Rien pour l'instant. Ajoute ta première opération depuis l'accueil.</p>
    <template v-else>
      <div class="grid gap-3 pc:flex pc:flex-wrap">
        <div class="flex flex-wrap gap-1.5 pc:gap-2" role="group" aria-label="Type d'opération">
          <button v-for="(nom, cle) in FAMILLES" :key="cle" type="button" class="puce flex-1 px-2 pc:flex-none pc:px-4" :aria-pressed="filtres.famille === cle" @click="filtres.famille = cle">{{ nom }}</button>
        </div>
        <div class="grid grid-cols-2 gap-1.5 pc:w-96 pc:gap-2">
          <select v-model="filtres.categorieId" class="champ px-3" aria-label="Catégorie">
            <option value="">Catégories</option>
            <option v-for="c in utilisees" :key="c.id" :value="c.id">{{ c.nom }}</option>
          </select>
          <select v-model="filtres.mois" class="champ px-3" aria-label="Mois">
            <option value="">Toutes les dates</option>
            <option v-for="m in mois" :key="m" :value="m">{{ ecrireJour(`${m}-01`, { month: 'long', year: 'numeric' }) }}</option>
          </select>
        </div>
      </div>

      <p class="mt-4" role="status">
        <template v-if="trouvees.length">{{ trouvees.length }} opération{{ trouvees.length > 1 ? 's' : '' }}. Dépenses <strong>{{ montrer(total.depenses) }}</strong>, revenus <strong>{{ montrer(total.revenus) }}</strong>.</template>
        <template v-else>Aucune opération ne correspond.</template>
      </p>
      <button v-if="!trouvees.length" type="button" class="puce mt-3" @click="effacer">Effacer la recherche et les filtres</button>

      <section v-for="j in jours" :key="j.date" class="mt-5">
        <h2 class="border-b-2 border-trait pb-1 font-bold first-letter:uppercase">{{ titre(j.date) }}</h2>
        <ul>
          <li v-for="o in j.operations" :key="o.id">
            <button type="button" class="ligne" @click="emit('modifier', o)"><LigneOperation :operation="o" :categorie="categories?.get(o.categorieId ?? '')" :detail="detail(o)" /></button>
          </li>
        </ul>
      </section>
      <button v-if="trouvees.length > affichees" type="button" class="puce mt-5" @click="affichees += PAR_PAGE">Afficher plus d'opérations</button>
    </template>
  </div>
</template>
