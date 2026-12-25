<script lang="ts">
import type { Liquide } from './liquide'

const liquide: Liquide = { niveau: 0, vitesse: 0, agitation: 0, temps: 0, affiche: 0 }
</script>

<script setup lang="ts">
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { jauge } from '../coeur/calculs'
import type { Centimes, Reglages } from '../coeur/types'
import { montrer } from './affichage'
import { avancer, poser, surface } from './liquide'
import Montant from './Montant.vue'

const props = defineProps<{ solde: Centimes; reglages: Pick<Reglages, 'reserve' | 'seuils'>; sansLegende?: boolean }>()

const COULEURS = { vert: 'fill-vert', orange: 'fill-orange', rouge: 'fill-rouge' }
const etat = computed(() => jauge(props.solde, props.reglages))
const legende = computed(() => (props.solde < 0 ? 'À découvert' : `${Math.floor((props.solde * 100) / props.reglages.reserve)} % de ta réserve`))

const dessin = shallowRef({ arriere: '', avant: '', affiche: 0 })
const dessiner = () => (dessin.value = { arriere: surface(liquide, 1.9, -1), avant: surface(liquide, 0, 1), affiche: Math.round(liquide.affiche) })
const taille = computed(() => `${Math.min(13, 62 / (montrer(props.solde).length * 0.55 - 1.4))}cqw`)

const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)')
let image = 0
let precedent = 0

function animer(instant: number) {
  const repos = avancer(liquide, etat.value.part, props.solde, (instant - precedent) / 1000)
  precedent = instant
  dessiner()
  image = repos ? 0 : requestAnimationFrame(animer)
}

watch(
  () => [etat.value.part, props.solde],
  () => {
    if (mouvementReduit.matches) poser(liquide, etat.value.part, props.solde)
    else if (!image) {
      precedent = performance.now()
      image = requestAnimationFrame(animer)
    }
    dessiner()
  },
  { immediate: true },
)
onUnmounted(() => cancelAnimationFrame(image))
</script>

<template>
  <div class="@container relative grid place-items-center" role="img" :aria-label="`Compte courant : ${montrer(solde)}. ${legende}. Réserve : ${montrer(reglages.reserve)}.`">
    <svg viewBox="0 0 400 400" class="block w-full">
      <clipPath id="anneau"><path clip-rule="evenodd" d="M200 10a190 190 0 1 0 .1 0zM200 60a140 140 0 1 0 .1 0z" /></clipPath>
      <circle cx="200" cy="200" r="165" fill="none" stroke-width="50" class="transition-[stroke] duration-400" :class="solde < 0 ? 'stroke-rouge' : 'stroke-trait'" />
      <g clip-path="url(#anneau)" class="transition-[fill] duration-500" :class="COULEURS[etat.etat]">
        <path :d="dessin.arriere" class="opacity-45" />
        <path :d="dessin.avant" />
      </g>
    </svg>
    <div class="absolute text-center">
      <Montant :valeur="dessin.affiche" :style="{ fontSize: taille }" />
      <p v-if="!sansLegende" class="mt-1 text-[min(1rem,5.5cqw)]">{{ legende }}</p>
    </div>
  </div>
</template>
