<script setup lang="ts">
import { theme, THEMES } from './affichage'
</script>

<template>
  <fieldset>
    <legend class="sr-only">Thème</legend>
    <div class="grid grid-cols-4 gap-2 pc:gap-3">
      <label v-for="(nom, cle) in THEMES" :key="cle" class="choix h-auto justify-items-stretch gap-1 pb-2 text-center">
        <input v-model="theme" type="radio" name="theme" :value="cle" class="sr-only" />
        <span :data-theme="cle" class="feuille-5 grid h-20 grid-cols-[1fr_2fr] overflow-hidden border-2 border-trait bg-fond" aria-hidden="true">
          <span class="bg-accent"></span>
          <span class="grid content-center justify-items-center gap-1.5"><span class="size-7 rounded-full border-[6px] border-vert"></span><span class="feuille-2 h-3 w-3/4 bg-panneau"></span></span>
        </span>
        <span :class="{ 'font-extrabold': theme === cle }">{{ nom }}</span>
      </label>
    </div>
  </fieldset>
</template>
