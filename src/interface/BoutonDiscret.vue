<script setup lang="ts">
import { discret } from './affichage'
import Icone from './Icone.vue'
</script>

<template>
  <button type="button" :aria-pressed="discret" aria-label="Masquer les montants" title="Masquer les montants" class="grid size-12 cursor-pointer place-items-center" @click="discret = !discret"><Icone :nom="discret ? 'cache' : 'oeil'" /></button>
</template>
