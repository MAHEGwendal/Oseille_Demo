<script setup lang="ts">
import { computed } from 'vue'
import type { Centimes } from '../coeur/types'
import { montrer } from './affichage'

const props = defineProps<{ valeur: Centimes }>()
const parties = computed(() => {
  const texte = montrer(props.valeur)
  const virgule = texte.search(/,|\u00a0€/)
  return [texte.slice(0, virgule), texte.slice(virgule)]
})
</script>

<template>
  <span class="leading-[1.1] font-extrabold tracking-tight whitespace-nowrap">{{ parties[0] }}<span class="text-[.5em] tracking-normal">{{ parties[1] }}</span></span>
</template>
