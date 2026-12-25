<script setup lang="ts">
import { discret } from './affichage'
import ChoixTheme from './ChoixTheme.vue'
</script>

<template>
  <section>
    <h2 class="text-xl font-extrabold">Apparence</h2>
    <ChoixTheme class="mt-3" />
    <label class="mt-4 flex cursor-pointer items-start gap-3">
      <input v-model="discret" type="checkbox" class="mt-0.5 size-6 shrink-0 accent-accent" />
      <span><strong>Mode discret</strong><br />Masque tous les montants. L'œil de l'accueil et du menu fait la même chose.</span>
    </label>
  </section>
</template>
