<script setup lang="ts">
import { computed, nextTick, reactive, ref, useTemplateRef } from 'vue'
import { enSaisie, lireSolde } from '../coeur/argent'
import type { Centimes } from '../coeur/types'
import ChampMontant from './ChampMontant.vue'

export interface Soldes {
  courant: Centimes
  epargne: Centimes
  reserve: Centimes
}

const props = defineProps<{ initial?: Soldes; bouton: string; enregistrer: (s: Soldes) => Promise<void> }>()

const texte = (c?: Centimes) => (c === undefined ? '' : enSaisie(c))
const saisie = reactive({ courant: texte(props.initial?.courant), epargne: texte(props.initial?.epargne), reserve: texte(props.initial?.reserve) })
const lu = computed(() => ({
  courant: lireSolde(saisie.courant),
  epargne: saisie.epargne.trim() ? lireSolde(saisie.epargne) : 0,
  reserve: lireSolde(saisie.reserve),
}))

const soumis = ref(false)
const envoi = ref(false)
const etat = ref('')
const formulaire = useTemplateRef('formulaire')

const erreurs = computed(() => {
  const { courant, epargne, reserve } = lu.value
  const illisible = 'Écris un montant, par exemple 1500 ou 1500,50.'
  return {
    courant: courant === null ? illisible : undefined,
    epargne: epargne === null ? illisible : epargne < 0 ? "L'épargne ne peut pas être négative." : undefined,
    reserve: reserve === null ? illisible : reserve <= 0 ? 'La réserve doit être supérieure à zéro.' : undefined,
  }
})

const apercu = computed(() => {
  const { courant, reserve } = lu.value
  if (courant === null || reserve === null || reserve <= 0) return ''
  return `Ta jauge sera remplie à ${Math.min(100, Math.max(0, Math.floor((courant * 100) / reserve)))} %.`
})

async function valider() {
  soumis.value = true
  etat.value = ''
  const { courant, epargne, reserve } = lu.value
  if (courant === null || epargne === null || reserve === null || Object.values(erreurs.value).some(Boolean)) {
    await nextTick()
    formulaire.value?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
    return
  }
  envoi.value = true
  try {
    await props.enregistrer({ courant, epargne, reserve })
    etat.value = 'Enregistré.'
  } catch (e) {
    console.error(e)
    etat.value = "L'enregistrement a échoué, rien n'a été modifié. Vérifie l'espace libre de ton appareil, puis réessaie."
  } finally {
    envoi.value = false
  }
}
</script>

<template>
  <form ref="formulaire" novalidate class="grid gap-6" @submit.prevent="valider" @input="etat = ''">
    <ChampMontant v-model="saisie.courant" label="Sur ton compte courant" aide="L'argent dont tu disposes pour tes dépenses." :erreur="soumis ? erreurs.courant : undefined" />
    <ChampMontant v-model="saisie.epargne" label="Sur ton épargne" aide="Laisse vide si tu n'en as pas." :erreur="soumis ? erreurs.epargne : undefined" />
    <ChampMontant v-model="saisie.reserve" label="Ta réserve idéale" aide="Le montant que tu aimerais garder sur ton compte courant. Il correspond à une jauge pleine." :erreur="soumis ? erreurs.reserve : undefined" />
    <p class="min-h-6" aria-live="polite">{{ apercu }}</p>
    <button type="submit" :disabled="envoi" class="feuille-6 min-h-13 cursor-pointer bg-accent px-8 font-bold text-sur-accent hover:underline disabled:opacity-60">{{ bouton }}</button>
    <p class="min-h-6 font-bold" role="status">{{ etat }}</p>
  </form>
</template>
