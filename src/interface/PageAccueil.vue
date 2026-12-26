<script setup lang="ts">
import { computed } from 'vue'
import { budgetsDuMois, prevision, resume, soldes } from '../coeur/calculs'
import { ajouterJours, ecrireJour, finDuMois } from '../coeur/dates'
import { aVenir } from '../coeur/echeances'
import type { Echeance, Operation, Reglages } from '../coeur/types'
import { jour, useBudgets, useCategories, useOperations, useProgrammes } from '../donnees'
import { montrer } from './affichage'
import CourbeSolde from './CourbeSolde.vue'
import Jauge from './Jauge.vue'
import LigneOperation from './LigneOperation.vue'
import Montant from './Montant.vue'

const props = defineProps<{ reglages: Reglages }>()
const emit = defineEmits<{ modifier: [o: Operation]; echeance: [e: Echeance] }>()

const operations = useOperations()
const comptes = computed(() => operations.value && soldes(props.reglages.depart, operations.value))
const mois = computed(() => resume(operations.value ?? [], `${jour.value.slice(0, 7)}-01`, finDuMois(jour.value)))
const nomDuMois = computed(() => ecrireJour(jour.value, { month: 'long' }))

const categories = useCategories()
const programmes = useProgrammes()
const budgets = useBudgets()
const alertes = computed(() => (categories.value ? budgetsDuMois(budgets.value ?? [], categories.value, operations.value ?? [], jour.value) : []).filter((b) => b.etat !== 'normal'))
const fin = computed(() => finDuMois(jour.value))
const prevu = computed(() => prevision(comptes.value?.courant ?? 0, programmes.value ? aVenir(...programmes.value, fin.value) : []))
const prochaines = computed(() => (programmes.value ? aVenir(...programmes.value, ajouterJours(jour.value, 30)) : []).slice(0, 3))
const quand = (e: Echeance) => (e.date < jour.value ? 'En retard, prévu le ' : '') + (e.date === jour.value ? "Aujourd'hui" : ecrireJour(e.date, { weekday: 'long', day: 'numeric', month: 'long' }))
const dernieres = computed(() => (operations.value ?? []).slice(0, 3))
</script>

<template>
  <div v-if="comptes && programmes" class="mx-auto grid max-w-md grid-cols-1 gap-6 pc:min-h-full pc:max-w-6xl pc:grid-cols-2 pc:content-center pc:items-center pc:gap-14">
    <div class="contents pc:grid pc:gap-6">
      <Jauge class="mx-auto w-full max-w-[min(27rem,calc(100dvh-18rem))] px-3 max-pc:max-w-none pc:px-0" :solde="comptes.courant" :reglages="reglages" />
      <dl class="grid grid-cols-2 gap-4 border-y-2 border-trait py-4 text-2xl pc:text-3xl">
        <div><dt class="text-base">Épargne</dt><dd><a href="#/livrets" :aria-label="`${montrer(comptes.epargne)}, voir mes livrets`" class="inline-block hover:underline"><Montant :valeur="comptes.epargne" /><span class="block text-[15px] underline underline-offset-4">Mes livrets</span></a></dd></div>
        <div><dt class="text-base">Total</dt><dd><Montant :valeur="comptes.courant + comptes.epargne" /></dd></div>
      </dl>
      <dl class="grid grid-cols-2 gap-4 text-2xl max-pc:order-2 pc:text-3xl">
        <div><dt class="text-base">Revenus en {{ nomDuMois }}</dt><dd><Montant :valeur="mois.revenus" /></dd></div>
        <div><dt class="text-base">Dépenses en {{ nomDuMois }}</dt><dd><Montant :valeur="mois.depenses" /></dd></div>
      </dl>
    </div>
    <div class="contents pc:grid pc:gap-5">
      <a v-if="alertes.length" href="#/budgets" class="feuille-5 grid gap-1 border-2 border-encre px-5 py-3 hover:underline max-pc:order-1">
        <span v-for="a in alertes.slice(0, 3)" :key="a.budget.id"><strong>{{ a.categorie ? `Budget ${a.categorie.nom}` : 'Budget du mois' }}</strong> : {{ a.etat === 'depasse' ? `dépassé de ${montrer(-a.reste)}` : `plus que ${montrer(a.reste)}` }}</span>
        <span v-if="alertes.length > 3">Et {{ alertes.length - 3 }} autre{{ alertes.length > 4 ? 's' : '' }}</span>
      </a>
      <section class="feuille-9 bg-panneau px-6 py-5 max-pc:order-1 pc:feuille-14 pc:px-8 pc:py-6">
        <a href="#/a-venir" class="block hover:underline">
          <h2>Il te restera fin {{ nomDuMois }}</h2>
          <Montant :valeur="prevu.final" class="text-4xl pc:text-5xl" />
        </a>
        <CourbeSolde class="mt-3 max-pc:hidden" :solde="comptes.courant" :points="prevu.points" :du="jour" :au="fin" :hauteur="110" />
      </section>
      <section v-if="prochaines.length" class="max-pc:order-3">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold">Prochaines échéances</h2>
          <a href="#/a-venir" aria-label="Tout voir : échéances" class="grid min-h-11 place-items-center font-bold underline underline-offset-4">Tout voir</a>
        </div>
        <ul>
          <li v-for="e in prochaines" :key="e.id"><button type="button" class="ligne" @click="emit('echeance', e)"><LigneOperation :operation="{ type: e.programme.type, montant: e.montant, nom: e.nom }" :categorie="categories?.get(e.programme.categorieId ?? '')" :detail="quand(e)" /></button></li>
        </ul>
      </section>
      <section class="max-pc:order-4">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold">Dernières opérations</h2>
          <a v-if="dernieres.length" href="#/operations" aria-label="Tout voir : opérations" class="grid min-h-11 place-items-center font-bold underline underline-offset-4">Tout voir</a>
        </div>
        <ul v-if="dernieres.length">
          <li v-for="o in dernieres" :key="o.id"><button type="button" class="ligne" @click="emit('modifier', o)"><LigneOperation :operation="o" :categorie="categories?.get(o.categorieId ?? '')" :detail="ecrireJour(o.date, { weekday: 'long', day: 'numeric', month: 'long' })" /></button></li>
        </ul>
        <p v-else class="mt-1">Ajoute ta première opération avec le bouton Ajouter.</p>
      </section>
    </div>
  </div>
</template>
