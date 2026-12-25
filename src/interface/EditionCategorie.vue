<script lang="ts">
const ICONES_PROPOSEES = {
  panier: 'Panier', couverts: 'Couverts', cafe: 'Café', maison: 'Maison', outil: 'Outil', bus: 'Bus', auto: 'Voiture', avion: 'Avion',
  etoile: 'Étoile', musique: 'Musique', livre: 'Livre', ecole: 'École', coeur: 'Cœur', patte: 'Patte', sac: 'Sac', cadeau: 'Cadeau',
  telephone: 'Téléphone', ordinateur: 'Ordinateur', boucle: 'Boucle', bouclier: 'Bouclier', feuille: 'Feuille', piece: 'Pièce', rond: 'Rond',
} as const
const COULEURS = {
  '#7B52C7': 'Violet', '#B83A92': 'Magenta', '#A0457F': 'Framboise', '#7D4A6B': 'Prune', '#7A5C99': 'Lavande', '#5660A8': 'Indigo',
  '#2F6FD0': 'Bleu', '#3F7CA8': 'Acier', '#0E6F8F': 'Pétrole', '#0B7F93': 'Turquoise', '#4A5A8A': 'Ardoise', '#6A6F7A': 'Gris',
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { simplifier } from '../coeur/saisie'
import type { Categorie } from '../coeur/types'
import { base, useBudgets, useLecture } from '../donnees'
import Icone from './Icone.vue'
import Tuile from './Tuile.vue'
import Volet from './Volet.vue'

const props = defineProps<{ categorie?: Categorie; categories: Categorie[] }>()
const emit = defineEmits<{ fermer: [] }>()

const initiale = props.categorie
const nom = ref(initiale?.nom ?? '')
const type = ref(initiale?.type ?? 'depense')
const icone = ref(initiale?.icone ?? 'rond')
const couleur = ref(initiale?.couleur ?? '#7B52C7')
const erreur = ref('')
const envoi = ref(false)
const confirmation = ref(false)
const volet = useTemplateRef('volet')
const champ = useTemplateRef('champ')
const panneau = useTemplateRef('panneau')

const couleurs = computed(() => (initiale && !(initiale.couleur in COULEURS) ? { [initiale.couleur]: 'Actuelle', ...COULEURS } : COULEURS))
const autres = computed(() => props.categories.filter((c) => c.type === type.value && c.id !== initiale?.id))
const vers = ref(autres.value.find((c) => c.id === `cat-autre-${type.value}`)?.id ?? autres.value[0]?.id)
const usages = useLecture(() => (initiale ? base.compterUsages(initiale.id) : Promise.resolve(0)))

const budgets = useBudgets()
const aUnBudget = computed(() => budgets.value?.some((b) => b.categorieId === initiale?.id))

const blocage = computed(() => {
  if (initiale?.id === 'cat-epargne') return "Cette catégorie sert à l'argent que tu mets de côté : elle ne peut pas être supprimée."
  if (!autres.value.length) return "C'est ta seule catégorie de ce type : crées-en une autre avant de la supprimer."
  return ''
})

async function executer(action: () => Promise<void>) {
  if (envoi.value) return
  envoi.value = true
  erreur.value = ''
  try {
    await action()
    volet.value?.fermer()
  } catch (e) {
    console.error(e)
    erreur.value = "L'enregistrement a échoué, rien n'a changé. Réessaie."
  } finally {
    envoi.value = false
  }
}

function enregistrer() {
  const propre = nom.value.trim()
  const doublon = autres.value.some((c) => simplifier(c.nom) === simplifier(propre))
  if (!propre || doublon) {
    erreur.value = doublon ? 'Une catégorie porte déjà ce nom.' : 'Donne un nom à la catégorie.'
    champ.value?.focus()
    return
  }
  void executer(() => base.enregistrer('categories', { ...initiale, id: initiale?.id ?? crypto.randomUUID(), nom: propre, type: type.value, icone: icone.value, couleur: couleur.value }))
}

async function demander() {
  confirmation.value = true
  await nextTick()
  panneau.value?.scrollIntoView({ block: 'end' })
}

function supprimer() {
  const cible = vers.value
  if (initiale && cible) void executer(() => base.supprimerCategorie(initiale.id, cible))
}
</script>

<template>
  <Volet ref="volet" :titre="initiale ? 'Modifier la catégorie' : 'Nouvelle catégorie'" @fermer="emit('fermer')">
    <form novalidate class="grid gap-5" @submit.prevent="enregistrer">
      <div class="flex items-end gap-3">
        <Tuile :categorie="{ icone, couleur }" />
        <label class="grid flex-1 gap-1 font-bold">Nom<input ref="champ" v-model="nom" :autofocus="!initiale" autocomplete="off" maxlength="40" aria-describedby="erreur-categorie" :aria-invalid="!!erreur" class="champ" @input="erreur = ''" /></label>
      </div>
      <p id="erreur-categorie" class="font-bold empty:hidden" role="alert">{{ erreur }}</p>
      <div v-if="!initiale" class="flex gap-2" role="group" aria-label="Type">
        <button type="button" class="puce" :aria-pressed="type === 'depense'" @click="type = 'depense'">Dépense</button>
        <button type="button" class="puce" :aria-pressed="type === 'revenu'" @click="type = 'revenu'">Revenu</button>
      </div>
      <fieldset>
        <legend class="mb-2 font-bold">Couleur</legend>
        <div class="grid grid-cols-6 gap-2">
          <label v-for="(nomCouleur, code) in couleurs" :key="code" class="choix">
            <input v-model="couleur" type="radio" name="couleur" :value="code" :aria-label="nomCouleur" class="sr-only" />
            <span class="feuille-3 block size-full" :style="{ background: code }"></span>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend class="mb-2 font-bold">Icône</legend>
        <div class="grid grid-cols-6 gap-2">
          <label v-for="(nomIcone, cle) in ICONES_PROPOSEES" :key="cle" class="choix">
            <input v-model="icone" type="radio" name="icone" :value="cle" :aria-label="nomIcone" class="sr-only" />
            <Icone :nom="cle" />
          </label>
        </div>
      </fieldset>
      <button type="submit" :disabled="envoi" class="feuille-6 min-h-13 cursor-pointer bg-accent px-8 font-bold text-sur-accent hover:underline disabled:opacity-60">{{ initiale ? 'Enregistrer' : 'Créer la catégorie' }}</button>
    </form>

    <template v-if="initiale">
      <p v-if="blocage" class="text-[15px]">{{ blocage }}</p>
      <button v-else-if="!confirmation" type="button" class="min-h-11 cursor-pointer font-bold underline underline-offset-4" @click="demander">Supprimer cette catégorie</button>
      <section v-else ref="panneau" class="feuille-8 grid gap-4 bg-panneau px-6 py-5" aria-label="Confirmer la suppression">
        <label v-if="usages" class="grid gap-1 font-bold">
          {{ usages > 1 ? `${usages} opérations l'utilisent. Les déplacer vers` : "1 opération l'utilise. La déplacer vers" }}
          <select v-model="vers" class="champ"><option v-for="c in autres" :key="c.id" :value="c.id">{{ c.nom }}</option></select>
        </label>
        <p v-else>Aucune opération ne l'utilise.</p>
        <p v-if="aUnBudget">Son budget sera aussi supprimé.</p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="puce border-accent bg-accent text-sur-accent" :disabled="envoi || usages === undefined" @click="supprimer">Supprimer</button>
          <button type="button" class="puce" @click="confirmation = false">Garder</button>
        </div>
      </section>
    </template>
  </Volet>
</template>
