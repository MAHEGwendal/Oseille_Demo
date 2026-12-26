<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { enSaisie, lireMontant } from '../coeur/argent'
import { estJour } from '../coeur/dates'
import type { Echeance } from '../coeur/types'
import { base, useCategories, useLivrets } from '../donnees'
import { montrer } from './affichage'
import ChampsRepetition from './ChampsRepetition.vue'
import Volet from './Volet.vue'

const props = defineProps<{ echeance: Echeance }>()
const emit = defineEmits<{ fermer: []; fait: [texte: string, annuler?: () => Promise<void>] }>()

const e = props.echeance
const p = e.programme
const portee = ref<'seule' | 'suite'>(p.frequence ? 'seule' : 'suite')
const montant = ref(enSaisie(e.montant))
const nom = ref(e.nom)
const date = ref(e.date)
const categorieId = ref(p.categorieId)
const objectifId = ref(p.objectifId ?? '')
const frequence = ref(p.frequence)
const fin = ref(p.fin ?? '')
const auto = ref(p.auto)
const erreur = ref('')
const envoi = ref(false)
const volet = useTemplateRef('volet')

const categories = useCategories()
const livrets = useLivrets()
const epargne = p.type === 'versement' || p.type === 'retrait'
const possibles = computed(() => [...(categories.value?.values() ?? [])].filter((c) => c.type === p.type))
const suppression = computed(() => (!p.frequence ? 'Supprimer cette échéance' : portee.value === 'seule' ? 'Annuler cette échéance' : 'Arrêter à partir de celle-ci'))

watch([montant, nom, date, frequence, fin, portee], () => (erreur.value = ''))

async function executer(action: () => Promise<unknown>, texte: string, annuler?: () => Promise<void>) {
  if (envoi.value) return
  envoi.value = true
  try {
    await action()
    emit('fait', texte, annuler)
    volet.value?.fermer()
  } catch (cause) {
    console.error(cause)
    erreur.value = "L'enregistrement a échoué, rien n'a changé. Réessaie."
  } finally {
    envoi.value = false
  }
}

function enregistrer() {
  const lu = lireMontant(montant.value)
  const f = frequence.value
  if (!lu) erreur.value = 'Écris un montant, par exemple 12,50.'
  else if (!nom.value.trim()) erreur.value = "Donne un nom à l'échéance."
  else if (!estJour(date.value)) erreur.value = 'Choisis une date.'
  else if (portee.value === 'suite' && f && !(Number.isInteger(f.pas) && f.pas > 0)) erreur.value = "L'intervalle doit être un nombre entier, à partir de 1."
  else if (portee.value === 'suite' && f && fin.value && fin.value < date.value) erreur.value = 'La dernière date doit suivre la première.'
  if (erreur.value || !lu) return

  const commun = { montant: lu, nom: nom.value.trim() }
  const texte = `${commun.nom}, ${montrer(lu)} : c'est modifié.`
  if (portee.value === 'seule') {
    void executer(() => base.modifierEcheance(e, { ...commun, date: date.value }), texte)
    return
  }
  const autreRythme = f?.pas !== p.frequence?.pas || f?.unite !== p.frequence?.unite
  const debut = date.value !== e.date || autreRythme ? { debut: date.value } : {}
  void executer(() => base.modifierSuivantes(e, { ...commun, ...debut, categorieId: categorieId.value, objectifId: objectifId.value || undefined, frequence: f && { ...f }, fin: (f && fin.value) || undefined, auto: auto.value }), texte)
}

function supprimer() {
  if (portee.value === 'seule') void executer(() => base.annuler(e), `${e.nom} : échéance annulée.`, () => base.retablir(e))
  else void executer(() => base.arreter(e), `${e.nom} : c'est ${p.frequence ? 'arrêté' : 'supprimé'}.`, async () => void (await base.enregistrerProgramme(p)))
}
</script>

<template>
  <Volet ref="volet" titre="Modifier l'échéance" @fermer="emit('fermer')">
    <form novalidate class="grid gap-5" @submit.prevent="enregistrer">
      <div v-if="p.frequence" class="flex flex-wrap gap-2" role="group" aria-label="Échéances concernées">
        <button type="button" class="puce" :aria-pressed="portee === 'seule'" @click="portee = 'seule'">Celle-ci</button>
        <button type="button" class="puce" :aria-pressed="portee === 'suite'" @click="portee = 'suite'">Celle-ci et les suivantes</button>
      </div>
      <label class="grid gap-1 font-bold">Montant<input v-model="montant" inputmode="decimal" autocomplete="off" class="champ min-h-16 text-2xl" /></label>
      <label class="grid gap-1 font-bold">Nom<input v-model="nom" autocomplete="off" class="champ" /></label>
      <label class="grid gap-1 font-bold">Date<input v-model="date" type="date" class="champ" /></label>
      <template v-if="portee === 'suite'">
        <label v-if="epargne && livrets?.length" class="grid gap-1 font-bold">Livret
          <select v-model="objectifId" class="champ"><option v-for="l in livrets" :key="l.id" :value="l.id">{{ l.nom }}</option><option value="">Sans livret</option></select>
        </label>
        <label v-if="possibles?.length" class="grid gap-1 font-bold">Catégorie
          <select v-model="categorieId" class="champ"><option v-for="c in possibles" :key="c.id" :value="c.id">{{ c.nom }}</option></select>
        </label>
        <ChampsRepetition v-model:frequence="frequence" v-model:fin="fin" v-model:auto="auto" programmee :min="date" />
      </template>
      <p class="font-bold empty:hidden" role="alert">{{ erreur }}</p>
      <button type="submit" :disabled="envoi" class="feuille-6 min-h-13 cursor-pointer bg-accent px-8 font-bold text-sur-accent hover:underline disabled:opacity-60">Enregistrer</button>
      <button type="button" :disabled="envoi" class="min-h-11 cursor-pointer font-bold underline underline-offset-4" @click="supprimer">{{ suppression }}</button>
    </form>
  </Volet>
</template>
