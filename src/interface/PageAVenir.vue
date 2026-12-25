<script lang="ts">
import { ref } from 'vue'

const HORIZONS = { mois: 'Fin du mois', trente: '30 jours', trimestre: '3 mois' }
const horizon = ref<keyof typeof HORIZONS>('mois')
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { prevision, soldes } from '../coeur/calculs'
import { ajouterJours, ajouterMois, ecrireJour, finDuMois } from '../coeur/dates'
import { aVenir, ecrireFrequence } from '../coeur/echeances'
import type { Echeance, Reglages } from '../coeur/types'
import { base, jour, useCategories, useOperations, useProgrammes } from '../donnees'
import { montrer, montrerSigne } from './affichage'
import CourbeSolde from './CourbeSolde.vue'
import LigneOperation from './LigneOperation.vue'
import Montant from './Montant.vue'

const props = defineProps<{ reglages: Reglages }>()
const emit = defineEmits<{ modifier: [e: Echeance]; fait: [texte: string, annuler?: () => Promise<void>] }>()

const VERBES = { depense: 'Payée', revenu: 'Reçu', versement: 'Fait', retrait: 'Fait' }

const operations = useOperations()
const programmes = useProgrammes()
const categories = useCategories()

const au = computed(() => ({ mois: finDuMois(jour.value), trente: ajouterJours(jour.value, 30), trimestre: ajouterMois(jour.value, 3) })[horizon.value])
const liste = computed(() => (programmes.value ? aVenir(...programmes.value, au.value) : []))
const courant = computed(() => operations.value && soldes(props.reglages.depart, operations.value).courant)
const prevu = computed(() => prevision(courant.value ?? 0, liste.value))
const ecart = computed(() => prevu.value.final - (courant.value ?? 0))
const decouvert = computed(() => ((courant.value ?? 0) >= 0 ? prevu.value.points.find((p) => p.solde < 0) : undefined))

const groupes = computed(() => {
  const parTitre = new Map<string, Echeance[]>()
  for (const e of liste.value) {
    const titre = e.date < jour.value ? 'En retard' : ecrireJour(e.date, { month: 'long', year: 'numeric' })
    parTitre.set(titre, [...(parTitre.get(titre) ?? []), e])
  }
  return parTitre
})

const quand = (date: string) => (date === jour.value ? "Aujourd'hui" : ecrireJour(date, { day: 'numeric', month: 'long' }))
const detail = (e: Echeance) => [quand(e.date), e.programme.frequence && ecrireFrequence(e.programme.frequence)].filter(Boolean).join(', ')

async function payer(e: Echeance) {
  await base.payer(e, e.date < jour.value ? e.date : jour.value)
  emit('fait', `${e.nom}, ${montrer(e.montant)} : c'est validé.`, () => base.annulerPaiement(e))
}
</script>

<template>
  <div v-if="courant !== undefined && programmes" class="mt-4 max-w-4xl">
    <div class="flex flex-wrap gap-2" role="group" aria-label="Période">
      <button v-for="(nom, cle) in HORIZONS" :key="cle" type="button" class="puce" :aria-pressed="horizon === cle" @click="horizon = cle">{{ nom }}</button>
    </div>

    <section class="feuille-9 mt-4 bg-panneau px-6 py-5 pc:feuille-14 pc:px-8 pc:py-7">
      <h2>Il te restera le {{ ecrireJour(au, { day: 'numeric', month: 'long' }) }}</h2>
      <Montant :valeur="prevu.final" class="text-4xl pc:text-5xl" />
      <p class="mt-1">{{ montrer(courant) }} aujourd'hui, puis <strong class="whitespace-nowrap">{{ montrerSigne(ecart) }}</strong> à venir.</p>
      <p v-if="decouvert" class="mt-2 font-bold" role="status">Attention, tu passerais à découvert le {{ ecrireJour(decouvert.date < jour ? jour : decouvert.date, { day: 'numeric', month: 'long' }) }} : {{ montrer(decouvert.solde) }}.</p>
      <CourbeSolde class="mt-4" :solde="courant" :points="prevu.points" :du="jour" :au="au" :hauteur="190" />
    </section>

    <p v-if="!liste.length" class="mt-6">Rien de prévu sur cette période. Depuis l'accueil, ajoute une opération avec une date future ou une répétition : loyer, salaire, abonnement…</p>
    <section v-for="[titre, echeances] in groupes" :key="titre" class="mt-6">
      <h2 class="border-b-2 border-trait pb-1 font-bold first-letter:uppercase">{{ titre }}</h2>
      <ul>
        <li v-for="e in echeances" :key="e.id" class="flex items-center gap-3">
          <button type="button" class="ligne min-w-0 flex-1" @click="emit('modifier', e)"><LigneOperation :operation="{ type: e.programme.type, montant: e.montant, nom: e.nom }" :categorie="categories?.get(e.programme.categorieId ?? '')" :detail="detail(e)" /></button>
          <span v-if="e.programme.auto" class="w-19 shrink-0 text-center text-[15px]">Auto</span>
          <button v-else type="button" class="puce w-19 shrink-0 px-0" :aria-label="`${VERBES[e.programme.type]} : ${e.nom}`" @click="payer(e)">{{ VERBES[e.programme.type] }}</button>
        </li>
      </ul>
    </section>
  </div>
</template>
