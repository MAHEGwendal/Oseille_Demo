<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Tranche } from '../coeur/analyses'
import type { Centimes } from '../coeur/types'
import { montrer } from './affichage'

export interface Barre extends Tranche {
  revenus: Centimes
  depenses: Centimes
}
const props = defineProps<{ barres: Barre[] }>()

const choisie = ref<number>()
watch(() => props.barres, () => (choisie.value = undefined))

const max = computed(() => Math.max(1, ...props.barres.flatMap((b) => [b.revenus, b.depenses])))
const hauteur = (c: Centimes) => ({ height: `${(c / max.value) * 100}%` })
const lue = computed(() => props.barres[choisie.value ?? props.barres.length - 1]!)
const pas = computed(() => Math.ceil(props.barres.length / 8))
</script>

<template>
  <div>
    <p class="flex gap-5 text-[15px]">
      <span class="flex items-center gap-2"><span class="barre feuille-2 size-4 bg-accent" aria-hidden="true"></span>Revenus</span>
      <span class="flex items-center gap-2"><span class="feuille-2 size-4 border-2 border-encre" aria-hidden="true"></span>Dépenses</span>
    </p>
    <div class="mt-3 flex" role="group" aria-label="Revenus et dépenses">
      <button
        v-for="(b, i) in barres" :key="b.du" type="button" class="group min-w-0 flex-1 cursor-pointer" :aria-pressed="lue === b"
        :aria-label="`${b.titre} : revenus ${montrer(b.revenus)}, dépenses ${montrer(b.depenses)}`" @click="choisie = i" @pointerenter="choisie = i"
      >
        <span class="flex h-40 items-end justify-center gap-0.5 border-b-2 border-encre/40 px-0.5 group-aria-pressed:bg-panneau">
          <span class="w-full max-w-7 barre rounded-tl-[0.5rem] bg-accent transition-[height] duration-300" :style="hauteur(b.revenus)"></span>
          <span class="w-full max-w-7 rounded-tl-[0.5rem] border-encre transition-[height] duration-300" :class="{ 'border-2 border-b-0': b.depenses }" :style="hauteur(b.depenses)"></span>
        </span>
      </button>
    </div>
    <div class="mt-1 flex h-5 text-center text-[13px]" aria-hidden="true">
      <span v-for="(b, i) in barres" :key="b.du" class="min-w-0 flex-1 whitespace-nowrap" :class="{ 'font-bold': lue === b }"><template v-if="(barres.length - 1 - i) % pas === 0">{{ b.court }}</template></span>
    </div>
    <p class="mt-1 text-[15px]"><span class="block first-letter:uppercase">{{ lue.titre }}</span>Revenus <strong>{{ montrer(lue.revenus) }}</strong>, dépenses <strong>{{ montrer(lue.depenses) }}</strong></p>
  </div>
</template>
