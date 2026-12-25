<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { enSaisie, lireMontant } from '../coeur/argent'
import type { Budget, Categorie } from '../coeur/types'
import { base, useCategories } from '../donnees'
import ChampMontant from './ChampMontant.vue'
import Volet from './Volet.vue'

const props = defineProps<{ budget?: Budget; libres: Categorie[]; globalLibre: boolean }>()
const emit = defineEmits<{ fermer: []; fait: [texte: string, annuler: () => Promise<void>] }>()

const GLOBAL = ''
const initial = props.budget
const choix = [...(props.globalLibre ? [{ id: GLOBAL, nom: 'Toutes les dépenses' }] : []), ...props.libres]
const cible = ref(initial ? (initial.categorieId ?? GLOBAL) : choix[0]!.id)
const montant = ref(initial ? enSaisie(initial.montant) : '')
const erreur = ref('')
const echec = ref('')
const envoi = ref(false)
const volet = useTemplateRef('volet')
const formulaire = useTemplateRef('formulaire')

const categories = useCategories()
const nom = computed(() => (cible.value === GLOBAL ? 'Toutes les dépenses' : (categories.value?.get(cible.value)?.nom ?? '')))
watch(montant, () => (erreur.value = ''))

async function executer(action: () => Promise<void>) {
  if (envoi.value) return
  envoi.value = true
  echec.value = ''
  try {
    await action()
    volet.value?.fermer()
  } catch (e) {
    console.error(e)
    echec.value = "L'enregistrement a échoué, rien n'a changé. Réessaie."
  } finally {
    envoi.value = false
  }
}

async function enregistrer() {
  const lu = lireMontant(montant.value)
  if (!lu) {
    erreur.value = 'Écris un montant, par exemple 200.'
    await nextTick()
    formulaire.value?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
    return
  }
  void executer(() => base.enregistrerBudget(cible.value || undefined, lu))
}

function supprimer() {
  if (!initial) return
  void executer(async () => {
    await base.enregistrer('budgets', { ...initial, supprime: true })
    emit('fait', `Budget supprimé : ${nom.value}.`, () => base.enregistrer('budgets', initial))
  })
}
</script>

<template>
  <Volet ref="volet" :titre="initial ? 'Modifier le budget' : 'Nouveau budget'" @fermer="emit('fermer')">
    <form ref="formulaire" novalidate class="grid gap-5" @submit.prevent="enregistrer">
      <p v-if="initial" class="text-lg font-bold">{{ nom }}</p>
      <label v-else class="grid gap-1 font-bold">Pour
        <select v-model="cible" class="champ"><option v-for="c in choix" :key="c.id" :value="c.id">{{ c.nom }}</option></select>
      </label>
      <ChampMontant v-model="montant" label="Montant par mois" aide="Le compteur repart à zéro le 1er de chaque mois." :erreur="erreur || undefined" />
      <p v-if="cible === GLOBAL" class="text-[15px]">L'argent mis de côté compte aussi dans ce budget.</p>
      <p v-if="echec" role="alert" class="font-bold">{{ echec }}</p>
      <button type="submit" :disabled="envoi" class="feuille-6 min-h-13 cursor-pointer bg-accent px-8 font-bold text-sur-accent hover:underline disabled:opacity-60">{{ initial ? 'Enregistrer' : 'Créer le budget' }}</button>
      <button v-if="initial" type="button" :disabled="envoi" class="min-h-11 cursor-pointer font-bold underline underline-offset-4" @click="supprimer">Supprimer ce budget</button>
    </form>
  </Volet>
</template>
