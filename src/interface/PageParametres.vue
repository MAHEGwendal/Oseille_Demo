<script setup lang="ts">
import { ref } from 'vue'
import { ecrireJour } from '../coeur/dates'
import type { Reglages } from '../coeur/types'
import { base } from '../donnees'
import { discret } from './affichage'
import ChoixApparence from './ChoixApparence.vue'
import FormulaireSoldes, { type Soldes } from './FormulaireSoldes.vue'
import ListeCategories from './ListeCategories.vue'

const props = defineProps<{ reglages: Reglages }>()
const emit = defineEmits<{ presentation: [] }>()
const confirmation = ref(false)

const modifier = ({ courant, epargne, reserve }: Soldes) =>
  base.modifierReglages({ depart: { date: props.reglages.depart.date, courant, epargne }, reserve })
</script>

<template>
  <div class="mt-6 grid max-w-5xl grid-cols-1 gap-10 pc:grid-cols-2 pc:gap-16">
    <section>
      <h2 class="text-xl font-extrabold">Soldes de départ et réserve</h2>
      <p class="mt-1 mb-6">Ce que tu possédais le {{ ecrireJour(reglages.depart.date) }}. Les opérations ajoutées depuis s'appliquent par-dessus.</p>
      <button v-if="discret" type="button" class="puce" @click="discret = false">Afficher les montants pour les modifier</button>
      <FormulaireSoldes v-else :key="JSON.stringify(reglages)" :initial="{ ...reglages.depart, reserve: reglages.reserve }" bouton="Enregistrer" :enregistrer="modifier" />
    </section>
    <div class="grid content-start gap-10">
      <section>
        <h2 class="text-xl font-extrabold">Version démo</h2>
        <p class="mt-1">Tout ce que tu saisis reste dans ce navigateur, rien n'est envoyé.</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" class="puce" @click="emit('presentation')">Revoir la présentation</button>
          <button v-if="!confirmation" type="button" class="puce" @click="confirmation = true">Tout effacer</button>
        </div>
        <div v-if="confirmation" class="feuille-5 mt-3 bg-panneau px-5 py-4" role="alert">
          <p>Tes soldes, opérations, échéances et budgets seront supprimés pour de bon.</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button type="button" class="puce" @click="base.toutEffacer()">Effacer et recommencer</button>
            <button type="button" class="puce" @click="confirmation = false">Garder mes données</button>
          </div>
        </div>
      </section>
      <ChoixApparence />
      <ListeCategories />
    </div>
  </div>
</template>
