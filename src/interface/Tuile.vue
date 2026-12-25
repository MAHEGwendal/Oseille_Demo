<script setup lang="ts">
import { computed } from 'vue'
import type { Categorie } from '../coeur/types'
import Icone, { ICONES } from './Icone.vue'

const props = defineProps<{ categorie?: Pick<Categorie, 'icone' | 'couleur'> }>()
const icone = computed(() => {
  const nom = props.categorie?.icone ?? 'feuille'
  return (nom in ICONES ? nom : 'rond') as keyof typeof ICONES
})
</script>

<template>
  <span class="feuille-4 grid size-11 shrink-0 place-items-center text-[#fff]" :style="{ background: categorie?.couleur ?? '#7A5C99' }"><Icone :nom="icone" /></span>
</template>
