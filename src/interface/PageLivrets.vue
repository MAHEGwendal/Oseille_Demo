<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { effet, repartitionEpargne } from '../coeur/calculs'
import { ecrireJour } from '../coeur/dates'
import type { Livret, Reglages } from '../coeur/types'
import { jour, useLivrets, useOperations } from '../donnees'
import { montrer, montrerSigne } from './affichage'
import EditionLivret from './EditionLivret.vue'
import Montant from './Montant.vue'
import Tuile from './Tuile.vue'

const props = defineProps<{ reglages: Reglages }>()
const emit = defineEmits<{ fait: [texte: string, annuler?: () => Promise<void>] }>()

const livrets = useLivrets()
const operations = useOperations()
const edition = shallowRef<{ livret?: Livret }>()

const epargne = computed(() => livrets.value && operations.value && repartitionEpargne(props.reglages.depart, livrets.value, operations.value))
const solde = (l: Livret) => epargne.value?.parts.get(l.id) ?? 0
const part = (l: Livret) => Math.min(1, Math.max(0, solde(l) / l.cible!))
const duMois = computed(() => (operations.value ?? []).filter((o) => o.date.slice(0, 7) === jour.value.slice(0, 7)).reduce((total, o) => total + effet(o).epargne, 0))
</script>

<template>
  <div v-if="livrets && epargne" class="mt-4 max-w-4xl">
    <section class="feuille-9 bg-panneau px-6 py-5 pc:feuille-14 pc:px-8 pc:py-7">
      <h2>Ton épargne</h2>
      <Montant :valeur="epargne.total" class="text-4xl pc:text-5xl" />
      <p class="mt-2">{{ duMois ? `${montrerSigne(duMois)} en ${ecrireJour(jour, { month: 'long' })}` : `Aucun mouvement en ${ecrireJour(jour, { month: 'long' })}` }}</p>
    </section>

    <p v-if="!livrets.length" class="mt-6 max-w-prose">Ajoute tes livrets pour voir combien il y a sur chacun. Ensuite, quand tu mets de côté depuis l'accueil, tu choisis le livret.</p>
    <section v-else class="mt-6">
      <h2 class="border-b-2 border-trait pb-1 text-xl font-extrabold">Mes livrets</h2>
      <ul class="mt-2 pc:grid pc:grid-cols-2 pc:gap-x-10">
        <li v-for="l in livrets" :key="l.id">
          <button type="button" class="ligne flex min-h-16 items-center gap-3 py-3" @click="edition = { livret: l }">
            <Tuile />
            <span class="min-w-0 flex-1">
              <span class="flex justify-between gap-3"><span class="min-w-0 truncate font-bold">{{ l.nom }}</span><strong class="whitespace-nowrap">{{ montrer(solde(l)) }}</strong></span>
              <template v-if="l.cible">
                <span class="piste feuille-2 mt-1 block h-3 overflow-hidden bg-trait"><span class="barre feuille-2 block h-full bg-accent transition-[width] duration-300" :style="{ width: `${part(l) * 100}%` }"></span></span>
                <span class="mt-1 block text-[15px]">{{ Math.floor(part(l) * 100) }} % de {{ montrer(l.cible) }}</span>
              </template>
            </span>
          </button>
        </li>
      </ul>
      <p v-if="epargne.sansLivret > 0" class="mt-3 flex justify-between gap-3 border-t-2 border-trait pt-3"><span>Épargne sans livret</span><strong class="whitespace-nowrap">{{ montrer(epargne.sansLivret) }}</strong></p>
      <p v-else-if="epargne.sansLivret < 0" class="feuille-5 mt-3 border-2 border-encre px-5 py-3">Tes livrets dépassent ton épargne de {{ montrer(-epargne.sansLivret) }}. Corrige le solde de l'un d'eux.</p>
    </section>
    <button type="button" class="puce mt-5" @click="edition = {}">Nouveau livret</button>

    <EditionLivret v-if="edition" :livret="edition.livret" :solde="edition.livret ? solde(edition.livret) : 0" :sans-livret="epargne.sansLivret" :depart-epargne="reglages.depart.epargne" :livrets="livrets" @fermer="edition = undefined" @fait="(texte, annuler) => emit('fait', texte, annuler)" />
  </div>
</template>
