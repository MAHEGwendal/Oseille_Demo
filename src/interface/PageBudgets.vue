<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { budgetsDuMois, type SuiviBudget } from '../coeur/calculs'
import { ecrireJour } from '../coeur/dates'
import type { Budget } from '../coeur/types'
import { jour, useBudgets, useCategories, useOperations } from '../donnees'
import { montrer } from './affichage'
import EditionBudget from './EditionBudget.vue'
import Montant from './Montant.vue'
import Tuile from './Tuile.vue'

const emit = defineEmits<{ fait: [texte: string, annuler?: () => Promise<void>] }>()

const COULEURS = { normal: 'bg-vert', proche: 'bg-orange', depasse: 'bg-rouge' }

const budgets = useBudgets()
const categories = useCategories()
const operations = useOperations()
const edition = shallowRef<{ budget?: Budget }>()

const suivis = computed(() => budgets.value && categories.value && operations.value && budgetsDuMois(budgets.value, categories.value, operations.value, jour.value))
const global = computed(() => suivis.value?.find((s) => !s.categorie))
const parCategorie = computed(() => suivis.value?.filter((s) => s.categorie) ?? [])
const libres = computed(() => [...(categories.value?.values() ?? [])].filter((c) => c.type === 'depense' && !parCategorie.value.some((s) => s.categorie === c)))
const complet = computed(() => !!global.value && !libres.value.length)

const mois = computed(() => ecrireJour(jour.value, { month: 'long' }))
const bilan = (s: SuiviBudget) => (s.etat === 'depasse' ? 'Dépassé de' : s.etat === 'proche' ? 'Plus que' : 'Reste')
</script>

<template>
  <div v-if="suivis" class="mt-4 max-w-4xl">
    <button v-if="global" type="button" class="feuille-9 block w-full cursor-pointer bg-panneau px-6 py-5 text-left hover:underline pc:feuille-14 pc:px-8 pc:py-7" @click="edition = { budget: global.budget }">
      <span class="block">{{ global.etat === 'depasse' ? 'Budget du mois dépassé de' : `Il te reste pour ${mois}` }}</span>
      <Montant :valeur="Math.abs(global.reste)" class="text-4xl pc:text-5xl" />
      <span class="piste feuille-3 mt-3 block h-5 overflow-hidden bg-fond"><span class="barre feuille-3 block h-full transition-[width] duration-300" :class="COULEURS[global.etat]" :style="{ width: `${global.part * 100}%` }"></span></span>
      <span class="mt-2 block">{{ montrer(global.consomme) }} dépensés sur {{ montrer(global.budget.montant) }}</span>
    </button>

    <p v-if="!suivis.length" class="max-w-prose">Fixe un montant à ne pas dépasser chaque mois, pour toutes tes dépenses ou pour une catégorie. L'accueil te prévient à partir de 80 %.</p>
    <section v-if="parCategorie.length" class="mt-6">
      <h2 class="border-b-2 border-trait pb-1 text-xl font-extrabold">Par catégorie</h2>
      <ul class="mt-2 pc:grid pc:grid-cols-2 pc:gap-x-10">
        <li v-for="s in parCategorie" :key="s.budget.id">
          <button type="button" class="ligne flex items-center gap-3 py-3" @click="edition = { budget: s.budget }">
            <Tuile :categorie="s.categorie" />
            <span class="min-w-0 flex-1">
              <span class="flex justify-between gap-3"><span class="min-w-0 truncate font-bold">{{ s.categorie!.nom }}</span><span class="whitespace-nowrap">{{ bilan(s) }} <strong>{{ montrer(Math.abs(s.reste)) }}</strong></span></span>
              <span class="piste feuille-2 mt-1 block h-3 overflow-hidden bg-trait"><span class="barre feuille-2 block h-full transition-[width] duration-300" :class="COULEURS[s.etat]" :style="{ width: `${s.part * 100}%` }"></span></span>
              <span class="mt-1 block text-[15px]">{{ montrer(s.consomme) }} sur {{ montrer(s.budget.montant) }}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>
    <button v-if="!complet" type="button" class="puce mt-5" @click="edition = {}">Nouveau budget</button>

    <EditionBudget v-if="edition" :budget="edition.budget" :libres="libres" :global-libre="!global" @fermer="edition = undefined" @fait="(texte, annuler) => emit('fait', texte, annuler)" />
  </div>
</template>
