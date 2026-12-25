<script setup lang="ts">
import { computed, ref } from 'vue'
import { ecrireFrequence } from '../coeur/echeances'
import type { Frequence, Jour } from '../coeur/types'

defineProps<{ programmee: boolean; min: Jour }>()
const frequence = defineModel<Frequence>('frequence')
const fin = defineModel<Jour>('fin', { required: true })
const auto = defineModel<boolean>('auto', { required: true })

const PROPOSEES: Frequence[] = [{ unite: 'semaine', pas: 1 }, { unite: 'mois', pas: 1 }, { unite: 'mois', pas: 3 }, { unite: 'an', pas: 1 }]
const cle = (f: Frequence) => `${f.pas}-${f.unite}`

const personnalisee = ref(!!frequence.value && !PROPOSEES.some((f) => cle(f) === cle(frequence.value!)))
const choix = computed({
  get: () => (personnalisee.value ? 'autre' : frequence.value ? cle(frequence.value) : ''),
  set(v) {
    personnalisee.value = v === 'autre'
    frequence.value = v === 'autre' ? { unite: 'mois', pas: 2 } : PROPOSEES.find((f) => cle(f) === v)
  },
})
const pas = computed({ get: () => frequence.value?.pas ?? 1, set: (v) => (frequence.value = { unite: unite.value, pas: Number(v) }) })
const unite = computed({ get: () => frequence.value?.unite ?? 'mois', set: (v) => (frequence.value = { unite: v, pas: pas.value }) })
</script>

<template>
  <label class="grid gap-1 font-bold">Répétition
    <select v-model="choix" class="champ">
      <option value="">Jamais</option>
      <option v-for="f in PROPOSEES" :key="cle(f)" :value="cle(f)">{{ ecrireFrequence(f).replace(/^./, (l) => l.toUpperCase()) }}</option>
      <option value="autre">Autre fréquence</option>
    </select>
  </label>
  <div v-if="personnalisee" class="grid grid-cols-2 gap-3">
    <label class="grid gap-1 font-bold">Intervalle<input v-model="pas" type="number" inputmode="numeric" min="1" max="99" class="champ" /></label>
    <label class="grid gap-1 font-bold">Unité
      <select v-model="unite" class="champ"><option value="semaine">Semaines</option><option value="mois">Mois</option><option value="an">Années</option></select>
    </label>
  </div>
  <label v-if="frequence" class="grid gap-1 font-bold">Dernière date, facultative<input v-model="fin" type="date" :min="min" class="champ" /></label>
  <label v-if="programmee" class="flex cursor-pointer items-start gap-3">
    <input v-model="auto" type="checkbox" class="mt-0.5 size-6 shrink-0 accent-accent" />
    <span><strong>Valider toute seule à la date prévue</strong><br />Sinon, tu la valides toi-même dans « À venir ».</span>
  </label>
</template>
