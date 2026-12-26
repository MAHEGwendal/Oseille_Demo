<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { enSaisie, lireMontant, lireSolde } from '../coeur/argent'
import { partPrise } from '../coeur/calculs'
import { simplifier } from '../coeur/saisie'
import type { Centimes, Livret } from '../coeur/types'
import { base } from '../donnees'
import { montrer } from './affichage'
import ChampMontant from './ChampMontant.vue'
import Volet from './Volet.vue'

const props = defineProps<{ livret?: Livret; solde: Centimes; sansLivret: Centimes; departEpargne: Centimes; livrets: Livret[] }>()
const emit = defineEmits<{ fermer: []; fait: [texte: string, annuler: () => Promise<void>] }>()

const initial = props.livret
const avant = props.solde
const nom = ref(initial?.nom ?? '')
const montant = ref(initial ? enSaisie(avant) : '')
const cible = ref(initial?.cible ? enSaisie(initial.cible) : '')
const prendre = ref(!initial)
const erreurs = ref<{ nom?: string; montant?: string; cible?: string }>({})
const echec = ref('')
const envoi = ref(false)
const volet = useTemplateRef('volet')
const formulaire = useTemplateRef('formulaire')

const lu = computed(() => (montant.value.trim() ? lireSolde(montant.value) : initial ? null : 0))
const ecart = computed(() => (lu.value ?? avant) - avant)
const ajout = computed(() => ecart.value - partPrise(ecart.value, props.sansLivret, prendre.value))
const effetSurTotal = computed(() => {
  if (!ecart.value) return ''
  if (!ajout.value) return 'Ton épargne totale ne change pas.'
  return `Ton épargne totale ${ajout.value > 0 ? 'augmente' : 'baisse'} de ${montrer(Math.abs(ajout.value))}, sans compter dans tes revenus ni tes dépenses.`
})
watch([nom, montant, cible, prendre], () => (erreurs.value = {}))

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
  const propre = nom.value.trim()
  const visee = cible.value.trim() ? lireMontant(cible.value) : undefined
  const solde = lu.value
  if (!propre) erreurs.value.nom = 'Donne un nom au livret.'
  else if (props.livrets.some((l) => l.id !== initial?.id && simplifier(l.nom) === simplifier(propre))) erreurs.value.nom = 'Un livret porte déjà ce nom.'
  if (solde === null || (solde < 0 && solde !== avant)) erreurs.value.montant = 'Écris un montant, par exemple 1500 ou 0.'
  else if (ajout.value < 0 && props.departEpargne + ajout.value < 0) erreurs.value.montant = "C'est plus bas que ce qui a été mis de côté dans l'appli. Pour sortir de l'argent, utilise Ajouter, Épargne, Récupérer."
  if (visee === null) erreurs.value.cible = 'Écris un montant, par exemple 5000.'
  if (Object.keys(erreurs.value).length || solde === null || visee === null) {
    await nextTick()
    formulaire.value?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
    return
  }
  void executer(() => base.enregistrerLivret({ id: initial?.id, nom: propre, cible: visee }, solde, prendre.value))
}

function supprimer() {
  if (!initial) return
  void executer(async () => {
    await base.enregistrer('objectifs', { ...initial, supprime: true })
    emit('fait', `${initial.nom} : livret supprimé.`, () => base.enregistrer('objectifs', initial))
  })
}
</script>

<template>
  <Volet ref="volet" :titre="initial ? 'Modifier le livret' : 'Nouveau livret'" @fermer="emit('fermer')">
    <form ref="formulaire" novalidate class="grid gap-5" @submit.prevent="enregistrer">
      <div>
        <label class="grid gap-1 font-bold">Nom<input v-model="nom" :autofocus="!initial" autocomplete="off" maxlength="40" placeholder="Livret A" aria-describedby="erreur-livret" :aria-invalid="!!erreurs.nom" class="champ" /></label>
        <p id="erreur-livret" class="mt-1 font-bold empty:hidden">{{ erreurs.nom }}</p>
      </div>
      <ChampMontant v-model="montant" :label="initial ? 'Solde actuel' : 'Déjà dessus'" :aide="initial ? 'À corriger si ta banque affiche autre chose, par exemple après les intérêts.' : 'Ce que ta banque affiche aujourd\'hui. Laisse vide si le livret est vide.'" :erreur="erreurs.montant" />
      <label v-if="sansLivret > 0 && ecart > 0" class="flex cursor-pointer items-start gap-3">
        <input v-model="prendre" type="checkbox" class="mt-0.5 size-6 shrink-0 accent-accent" />
        <span><strong>Prendre sur mon épargne sans livret</strong><br />Elle contient {{ montrer(sansLivret) }}.</span>
      </label>
      <p class="empty:hidden" aria-live="polite">{{ effetSurTotal }}</p>
      <ChampMontant v-model="cible" label="Objectif facultatif" aide="Un montant à atteindre, ou le plafond du livret." :erreur="erreurs.cible" />
      <p v-if="echec" role="alert" class="font-bold">{{ echec }}</p>
      <button type="submit" :disabled="envoi" class="feuille-6 min-h-13 cursor-pointer bg-accent px-8 font-bold text-sur-accent hover:underline disabled:opacity-60">{{ initial ? 'Enregistrer' : 'Créer le livret' }}</button>
      <template v-if="initial">
        <button type="button" :disabled="envoi" class="min-h-11 cursor-pointer font-bold underline underline-offset-4" @click="supprimer">Supprimer ce livret</button>
        <p class="text-[15px]">Son argent restera dans ton épargne, sans livret.</p>
      </template>
    </form>
  </Volet>
</template>
