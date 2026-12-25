<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { Categorie } from '../coeur/types'
import { useCategories } from '../donnees'
import EditionCategorie from './EditionCategorie.vue'
import Tuile from './Tuile.vue'

const parId = useCategories()
const categories = computed(() => parId.value && [...parId.value.values()])
const groupes = computed(() => [
  { titre: 'Dépenses', liste: categories.value?.filter((c) => c.type === 'depense') },
  { titre: 'Revenus', liste: categories.value?.filter((c) => c.type === 'revenu') },
])
const edition = shallowRef<{ categorie?: Categorie }>()
</script>

<template>
  <section>
    <div class="flex items-center justify-between gap-3">
      <h2 class="text-xl font-extrabold">Catégories</h2>
      <button type="button" class="puce" @click="edition = {}">Nouvelle</button>
    </div>
    <div v-for="g in groupes" :key="g.titre" class="mt-4">
      <h3 class="border-b-2 border-trait pb-1 font-bold">{{ g.titre }}</h3>
      <ul class="mt-2 grid grid-cols-2 gap-x-4">
        <li v-for="c in g.liste" :key="c.id">
          <button type="button" class="ligne flex min-h-14 items-center gap-3" @click="edition = { categorie: c }"><Tuile :categorie="c" /><span class="min-w-0 truncate">{{ c.nom }}</span></button>
        </li>
      </ul>
    </div>
    <EditionCategorie v-if="edition && categories" :categorie="edition.categorie" :categories="categories" @fermer="edition = undefined" />
  </section>
</template>
