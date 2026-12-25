<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import Icone from './Icone.vue'

defineProps<{ titre: string }>()
const emit = defineEmits<{ fermer: [] }>()

const dialogue = useTemplateRef('dialogue')
const fermer = () => dialogue.value?.close()

onMounted(() => dialogue.value?.showModal())
defineExpose({ fermer })
</script>

<template>
  <dialog
    ref="dialogue" :aria-label="titre" @close="emit('fermer')" @click.self="fermer"
    class="volet fixed inset-x-0 top-auto bottom-0 max-h-[94dvh] w-full max-w-none overflow-y-auto rounded-tl-[3rem] bg-fond text-encre backdrop:bg-[#0006] pc:inset-y-0 pc:right-0 pc:left-auto pc:h-dvh pc:max-h-none pc:w-[28rem] pc:rounded-tl-[4.5rem]"
  >
    <div class="grid gap-5 px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pc:px-9 pc:pt-9">
      <header class="flex items-center justify-between">
        <h2 class="text-3xl font-extrabold tracking-tight">{{ titre }}</h2>
        <button type="button" aria-label="Fermer" class="grid size-12 cursor-pointer place-items-center" @click="fermer"><Icone nom="croix" /></button>
      </header>
      <slot />
    </div>
  </dialog>
</template>
