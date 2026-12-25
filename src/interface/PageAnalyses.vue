<script lang="ts">
import { reactive, ref } from 'vue'
import type { TypePeriode } from '../coeur/analyses'

const PERIODES: Record<TypePeriode, string> = { semaine: 'Semaine', mois: 'Mois', trimestre: '3 mois', semestre: '6 mois', annee: 'Année', libre: 'Période' }
const type = ref<TypePeriode>('mois')
const recul = ref(0)
const libre = reactive({ du: '', au: '' })
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { ecrirePeriode, evolution, periode, plusGrosses, precedente, tranches } from '../coeur/analyses'
import { resume } from '../coeur/calculs'
import { ajouterJours, ecrireJour, estJour } from '../coeur/dates'
import type { Operation, Reglages } from '../coeur/types'
import { jour, useCategories, useOperations } from '../donnees'
import { montrer } from './affichage'
import CourbeSolde from './CourbeSolde.vue'
import Histogramme from './Histogramme.vue'
import Icone from './Icone.vue'
import LigneOperation from './LigneOperation.vue'
import Montant from './Montant.vue'
import Tuile from './Tuile.vue'

const props = defineProps<{ reglages: Reglages }>()
const emit = defineEmits<{ modifier: [o: Operation] }>()

const operations = useOperations()
const categories = useCategories()

function choisir(t: TypePeriode) {
  if (t === 'libre' && !libre.du) Object.assign(libre, { du: ajouterJours(jour.value, -29), au: jour.value })
  type.value = t
  recul.value = 0
}

const intervalle = computed(() => {
  if (type.value !== 'libre') return periode(type.value, jour.value, recul.value)
  return estJour(libre.du) && estJour(libre.au) && libre.du <= libre.au ? { ...libre } : undefined
})

const analyse = computed(() => {
  const p = intervalle.value
  const toutes = operations.value
  if (!p || !toutes) return undefined
  const { revenus, depenses, parCategorie } = resume(toutes, p.du, p.au)
  const avant = precedente(type.value, p, jour.value)
  return {
    revenus,
    depenses,
    vide: !toutes.some((o) => o.date >= p.du && o.date <= p.au),
    barres: tranches(type.value, p).map((t) => ({ ...t, ...resume(toutes, t.du, t.au) })),
    solde: evolution(props.reglages.depart, toutes, p, jour.value),
    parts: [...parCategorie].sort((a, b) => b[1] - a[1]).map(([id, montant]) => ({ id, montant, categorie: categories.value?.get(id ?? '') })),
    grosses: plusGrosses(toutes, p, 5),
    avant: toutes.some((o) => o.date >= avant.du && o.date <= avant.au) ? { ...avant, depenses: resume(toutes, avant.du, avant.au).depenses } : undefined,
  }
})

const comparaison = computed(() => {
  const a = analyse.value
  if (!a?.avant) return undefined
  const reference = {
    semaine: 'que la semaine précédente',
    mois: `qu'en ${ecrireJour(a.avant.du, { month: 'long' })}`,
    trimestre: 'que les 3 mois précédents',
    semestre: 'que les 6 mois précédents',
    annee: `qu'en ${a.avant.du.slice(0, 4)}`,
    libre: 'que sur la période précédente',
  }[type.value]
  const ecart = a.depenses - a.avant.depenses
  return { quantite: ecart ? `${montrer(Math.abs(ecart))} de ${ecart > 0 ? 'plus' : 'moins'}` : 'autant', suite: `${reference}${a.avant.partielle ? ' au même stade' : ''}` }
})

const pourcent = (montant: number, total: number) => (montant * 100 < total ? 'moins de 1 %' : `${Math.round((montant * 100) / total)} %`)
const quand = (o: Operation) => ecrireJour(o.date, { day: 'numeric', month: 'long', year: o.date.slice(0, 4) === jour.value.slice(0, 4) ? undefined : 'numeric' })
</script>

<template>
  <div v-if="operations" class="mt-4 max-w-6xl">
    <div class="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2 pc:flex" role="group" aria-label="Période">
      <button v-for="(nom, cle) in PERIODES" :key="cle" type="button" class="puce px-2 pc:px-4" :aria-pressed="type === cle" @click="choisir(cle)">{{ nom }}</button>
    </div>

    <div v-if="type === 'libre'" class="mt-4 grid max-w-md grid-cols-2 gap-3">
      <label class="grid gap-1"><span class="font-bold">Du</span><input v-model="libre.du" type="date" class="champ px-3" /></label>
      <label class="grid gap-1"><span class="font-bold">Au</span><input v-model="libre.au" type="date" class="champ px-3" /></label>
      <p v-if="!intervalle" class="col-span-2 font-bold" role="alert">La fin doit suivre le début.</p>
    </div>
    <div v-else-if="intervalle" class="mt-3 flex items-center gap-1 pc:max-w-md">
      <button type="button" aria-label="Période précédente" class="grid size-12 shrink-0 cursor-pointer place-items-center" @click="recul++"><Icone nom="precedent" /></button>
      <h2 class="flex-1 text-center text-lg font-extrabold first-letter:uppercase" aria-live="polite">{{ ecrirePeriode(intervalle) }}</h2>
      <button type="button" aria-label="Période suivante" :disabled="!recul" class="grid size-12 shrink-0 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-30" @click="recul--"><Icone nom="suivant" /></button>
    </div>

    <template v-if="analyse">
      <section class="feuille-9 mt-4 bg-panneau px-6 py-5 pc:feuille-14 pc:px-8 pc:py-7">
        <h2>Tu as dépensé</h2>
        <Montant :valeur="analyse.depenses" class="text-4xl pc:text-5xl" />
        <p v-if="comparaison" class="mt-1"><strong>{{ comparaison.quantite }}</strong> {{ comparaison.suite }}.</p>
        <p class="mt-1">Revenus : <strong>{{ montrer(analyse.revenus) }}</strong></p>
      </section>

      <div class="mt-8 grid gap-10 pc:grid-cols-2 pc:gap-x-14">
        <section class="min-w-0">
          <h2 class="mb-2 text-xl font-extrabold">Revenus et dépenses</h2>
          <Histogramme :barres="analyse.barres" />
        </section>
        <section class="min-w-0">
          <h2 class="mb-2 text-xl font-extrabold">Évolution du solde</h2>
          <CourbeSolde v-if="analyse.solde" :solde="analyse.solde.solde" :points="analyse.solde.points" :du="analyse.solde.du" :au="analyse.solde.au" :hauteur="212" />
          <p v-else>Ton solde est connu à partir du {{ ecrireJour(reglages.depart.date) }}.</p>
        </section>
        <p v-if="analyse.vide">Aucune opération sur cette période.</p>
        <template v-else-if="analyse.parts.length">
          <section class="min-w-0">
            <h2 class="mb-3 text-xl font-extrabold">Où part ton argent</h2>
            <ul class="grid gap-4">
              <li v-for="p in analyse.parts" :key="p.id ?? 'epargne'" class="flex items-center gap-3">
                <Tuile :categorie="p.categorie" />
                <div class="min-w-0 flex-1">
                  <p class="flex justify-between gap-3"><span class="min-w-0 truncate font-bold">{{ p.categorie?.nom ?? 'Épargne' }}</span><span class="whitespace-nowrap"><strong>{{ montrer(p.montant) }}</strong>, {{ pourcent(p.montant, analyse.depenses) }}</span></p>
                  <span class="piste feuille-2 mt-1 block h-3 overflow-hidden bg-trait"><span class="barre feuille-2 block h-full bg-accent transition-[width] duration-300" :style="{ width: `${(p.montant / analyse.depenses) * 100}%` }"></span></span>
                </div>
              </li>
            </ul>
          </section>
          <section class="min-w-0">
            <h2 class="mb-2 text-xl font-extrabold">Plus grosses dépenses</h2>
            <ul>
              <li v-for="o in analyse.grosses" :key="o.id"><button type="button" class="ligne" @click="emit('modifier', o)"><LigneOperation :operation="o" :categorie="categories?.get(o.categorieId ?? '')" :detail="quand(o)" /></button></li>
            </ul>
          </section>
        </template>
      </div>
    </template>
  </div>
</template>
