<script setup lang="ts">
import { computed } from 'vue'
import { effet } from '../coeur/calculs'
import type { Categorie, Operation } from '../coeur/types'
import { montrerSigne } from './affichage'
import Tuile from './Tuile.vue'

const props = defineProps<{ operation: Pick<Operation, 'type' | 'montant' | 'nom' | 'compte'>; categorie?: Categorie; detail: string }>()

const montant = computed(() => {
  const e = effet(props.operation)
  return montrerSigne(e.courant || e.epargne)
})
</script>

<template>
  <span class="flex min-h-14 items-center gap-3">
    <Tuile :categorie="categorie" />
    <span class="min-w-0 flex-1"><span class="block truncate font-bold">{{ operation.nom }}</span><span class="line-clamp-2 text-sm leading-tight opacity-80">{{ detail }}</span></span>
    <strong class="whitespace-nowrap">{{ montant }}</strong>
  </span>
</template>
