<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ label: string; aide?: string; erreur?: string }>()
const valeur = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div>
    <label :for="id" class="font-bold">{{ label }}</label>
    <p v-if="aide" :id="`${id}-aide`" class="text-[15px] opacity-80">{{ aide }}</p>
    <div class="feuille-5 mt-2 flex items-center border-2 border-encre bg-fond pr-5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-encre">
      <input
        :id="id" v-model="valeur" inputmode="decimal" autocomplete="off" placeholder="0,00"
        :aria-invalid="!!erreur" :aria-describedby="`${aide ? `${id}-aide` : ''} ${erreur ? `${id}-erreur` : ''}`.trim() || undefined"
        class="min-h-14 w-full min-w-0 bg-transparent pl-5 text-2xl font-bold outline-none placeholder:text-encre/60"
      />
      <span class="text-2xl font-bold" aria-hidden="true">€</span>
    </div>
    <p v-if="erreur" :id="`${id}-erreur`" class="mt-1 font-bold">{{ erreur }}</p>
  </div>
</template>
