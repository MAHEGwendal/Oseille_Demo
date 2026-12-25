<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import type { Point } from '../coeur/calculs'
import { ecrireJour } from '../coeur/dates'
import type { Centimes, Jour } from '../coeur/types'
import { jour } from '../donnees'
import { montrer } from './affichage'

const props = defineProps<{ solde: Centimes; points: Point[]; du: Jour; au: Jour; hauteur: number }>()

const BORD = 6
const HAUT = 8
const PIED = 24

const cadre = useTemplateRef('cadre')
const largeur = ref(0)
const choisi = ref<number>()
const observateur = new ResizeObserver(([e]) => (largeur.value = Math.floor(e?.contentRect.width ?? 0)))
onMounted(() => {
  largeur.value = cadre.value!.clientWidth
  observateur.observe(cadre.value!)
})
onUnmounted(() => observateur.disconnect())

const paliers = computed(() => {
  const liste = [{ date: props.du, solde: props.solde, noms: [] as string[] }]
  for (const { date: prevue, solde, nom } of props.points) {
    const date = prevue < props.du ? props.du : prevue
    const dernier = liste.at(-1)!
    if (dernier.date === date) {
      dernier.solde = solde
      dernier.noms.push(nom)
    } else liste.push({ date, solde, noms: [nom] })
  }
  return liste
})
watch(paliers, () => (choisi.value = undefined))

const temps = (j: Jour) => Date.parse(j)
const trace = computed(() => {
  const soldes = [0, props.solde, ...paliers.value.map((p) => p.solde)]
  const max = Math.max(...soldes)
  const min = Math.min(...soldes)
  const droite = largeur.value - BORD
  const bas = props.hauteur - PIED
  const x = (j: Jour) => BORD + ((temps(j) - temps(props.du)) / (temps(props.au) - temps(props.du) || 1)) * (droite - BORD)
  const y = (c: Centimes) => HAUT + ((max - c) / (max - min || 1)) * (bas - HAUT)
  const marches = paliers.value.map((p) => ({ x: x(p.date), y: y(p.solde) }))
  const ligne = `M${BORD} ${y(props.solde)}${marches.map((m) => `H${m.x}V${m.y}`).join('')}H${droite}`
  return { droite, zero: y(0), marches, ligne, aire: `${ligne}V${y(0)}H${BORD}Z` }
})

const dater = (j: Jour, options: Intl.DateTimeFormatOptions) => (j === jour.value ? "Aujourd'hui" : ecrireJour(j, options))
const lecture = computed(() => {
  const p = paliers.value[choisi.value ?? (props.du === jour.value ? 0 : paliers.value.length - 1)]!
  const quand = dater(p.date, { day: 'numeric', month: 'long' })
  return { quand: p.noms.length ? `${quand}, après ${p.noms.join(', ')}` : quand, solde: montrer(p.solde) }
})

function viser(e: PointerEvent) {
  const x = e.clientX - cadre.value!.getBoundingClientRect().left
  choisi.value = Math.max(0, trace.value.marches.findLastIndex((m) => m.x <= x + 4))
}
</script>

<template>
  <div>
    <div ref="cadre" class="touch-pan-y" @pointermove="viser" @pointerdown="viser" @pointerleave="choisi = undefined">
      <svg v-if="largeur" :width="largeur" :height="hauteur" class="block" role="img" :aria-label="`Solde de ${montrer(solde)} le ${ecrireJour(du)} à ${montrer(paliers.at(-1)!.solde)} le ${ecrireJour(au)}`">
        <path :d="trace.aire" class="fill-accent opacity-15" />
        <path :d="`M${BORD} ${trace.zero}H${trace.droite}`" class="stroke-encre opacity-40" stroke-width="2" />
        <path v-if="choisi !== undefined" :d="`M${trace.marches[choisi]?.x} ${HAUT}V${hauteur - PIED}`" class="stroke-encre" stroke-width="2" stroke-dasharray="4 4" />
        <path :d="trace.ligne" fill="none" class="stroke-accent" stroke-width="3" stroke-linejoin="round" />
        <circle v-for="(m, i) in trace.marches" :key="i" :cx="m.x" :cy="m.y" :r="i === choisi ? 7 : trace.marches.length > 30 ? 0 : 4" class="fill-accent stroke-panneau" stroke-width="2" />
        <text :x="BORD" :y="hauteur - 5" class="fill-encre text-[13px]">{{ dater(du, { day: 'numeric', month: 'short' }) }}</text>
        <text :x="trace.droite" :y="hauteur - 5" text-anchor="end" class="fill-encre text-[13px]">{{ dater(au, { day: 'numeric', month: 'short' }) }}</text>
      </svg>
      <div v-else :style="{ height: `${hauteur}px` }"></div>
    </div>
    <p class="mt-1 flex justify-between gap-3 text-[15px]"><span class="min-w-0 truncate">{{ lecture.quand }}</span><strong class="whitespace-nowrap">{{ lecture.solde }}</strong></p>
  </div>
</template>
