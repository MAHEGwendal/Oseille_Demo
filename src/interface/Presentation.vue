<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
import { aujourdhui } from '../coeur/dates'
import { devinerCategorie, lireSaisie } from '../coeur/saisie'
import { base } from '../donnees'
import { CATEGORIES_DEPART } from '../donnees/base'
import { montrer } from './affichage'
import ChoixTheme from './ChoixTheme.vue'
import FormulaireSoldes, { type Soldes } from './FormulaireSoldes.vue'
import Jauge from './Jauge.vue'
import LigneOperation from './LigneOperation.vue'
import Logo from './Logo.vue'
import Montant from './Montant.vue'

const props = defineProps<{ configuree: boolean }>()
const emit = defineEmits<{ entrer: [] }>()

const ETAPES = [
  { titre: 'Oseille', texte: "Ton argent en un coup d'œil : ce que tu as, ce qui va tomber et ce qu'il te restera." },
  { titre: 'Note tes dépenses', texte: "Un montant, un mot, et c'est tout. La catégorie se trouve toute seule et la jauge suit ton solde." },
  { titre: 'Annonce ce qui revient', texte: "Salaire, loyer, abonnements : tu les entres une fois. Oseille calcule ce qu'il te restera." },
  { titre: 'Fixe tes limites', texte: "Donne un budget à une catégorie. Tu es prévenu à 80 %, avant d'avoir trop dépensé." },
  { titre: 'Choisis ton ambiance', texte: "Huit thèmes, clairs ou sombres. Tu pourras en changer dans les paramètres." },
  { titre: 'À toi de jouer', texte: 'Pars de tes soldes, vrais ou inventés. Ils restent dans ce navigateur, rien n\'est envoyé.' },
]
const DERNIERE = props.configuree ? 4 : 5
const REGLAGES = { reserve: 250000, seuils: { vert: 0.5, orange: 0.2 } }
const EXEMPLES = ['12,50 courses', '58 essence', '34,90 restaurant']
const REGULIERS = [
  { nom: 'Salaire', montant: 192000 },
  { nom: 'Loyer', montant: -61000 },
  { nom: 'Assurance', montant: -4350 },
  { nom: 'Box internet', montant: -2999 },
]
const BUDGET = 15000

const etape = ref(0)
const titre = useTemplateRef('titre')
async function aller(n: number) {
  etape.value = n
  await nextTick()
  scrollTo(0, 0)
  titre.value?.focus({ preventScroll: true })
}

const ouvrir = () => (props.configuree ? emit('entrer') : aller(DERNIERE))
async function commencer({ courant, epargne, reserve }: Soldes) {
  await base.initialiser({ date: aujourdhui(), courant, epargne }, reserve)
  location.hash = '#/accueil'
  scrollTo(0, 0)
}

const solde = ref(186000)
const saisie = ref(EXEMPLES[0]!)
const derniere = shallowRef('')
const lu = computed(() => lireSaisie(saisie.value))
const categorie = computed(() => {
  const id = devinerCategorie(lu.value?.nom ?? '', 'depense', CATEGORIES_DEPART, [])
  return CATEGORIES_DEPART.find((c) => c.id === id)
})
const nom = computed(() => lu.value?.nom || categorie.value?.nom || '')
function depenser() {
  if (!lu.value) return
  solde.value -= lu.value.montant
  derniere.value = `${nom.value}, ${montrer(lu.value.montant)} : c'est noté.`
  saisie.value = ''
}

const actifs = ref(['Salaire', 'Loyer'])
const reste = computed(() => REGULIERS.reduce((total, r) => (actifs.value.includes(r.nom) ? total + r.montant : total), solde.value))
const basculer = (n: string) => (actifs.value = actifs.value.includes(n) ? actifs.value.filter((a) => a !== n) : [...actifs.value, n])

const sorties = ref(90)
const etatBudget = computed(() => {
  const consomme = sorties.value * 100
  if (consomme > BUDGET) return { couleur: 'bg-rouge', texte: `Dépassé de ${montrer(consomme - BUDGET)}` }
  return { couleur: consomme * 5 >= BUDGET * 4 ? 'bg-orange' : 'bg-vert', texte: `Il reste ${montrer(BUDGET - consomme)}` }
})
</script>

<template>
  <main class="flex min-h-dvh flex-col pc:grid pc:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] pc:grid-rows-[1fr_auto]">
    <header class="rounded-br-[3.5rem] bg-accent px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-7 text-sur-accent pc:grid pc:content-end pc:rounded-none pc:px-14 pc:pt-14 pc:pb-8">
      <Logo class="w-12 pc:w-20" :class="{ 'max-pc:hidden': etape }" />
      <h1 ref="titre" tabindex="-1" class="font-extrabold tracking-tight text-balance outline-none pc:mt-8" :class="etape ? 'text-4xl pc:text-6xl' : 'mt-4 text-6xl pc:text-8xl'">{{ ETAPES[etape]!.titre }}</h1>
      <p class="mt-3 max-w-md text-lg pc:min-h-28 pc:text-xl">{{ ETAPES[etape]!.texte }}</p>
    </header>

    <div class="grid flex-1 content-center justify-items-center gap-6 px-6 py-6 pc:col-start-2 pc:row-span-2 pc:row-start-1 pc:gap-8 pc:px-14">
      <Jauge v-if="etape < 5" :solde="solde" :reglages="REGLAGES" :sans-legende="etape > 0" class="w-full" :class="etape ? 'max-w-36 pc:max-w-72' : 'max-w-80 pc:max-w-md'" />

      <form v-if="etape === 1" novalidate class="grid w-full max-w-md gap-4" @submit.prevent="depenser">
        <label class="grid gap-1 font-bold">Montant et nom
          <input v-model="saisie" autocomplete="off" enterkeyhint="done" placeholder="12,50 courses" class="champ min-h-16 text-2xl" />
        </label>
        <div class="min-h-14" aria-live="polite">
          <LigneOperation v-if="lu" :operation="{ type: 'depense', montant: lu.montant, nom }" :categorie="categorie" :detail="categorie?.nom ?? ''" />
          <p v-else>{{ derniere || 'Écris un montant et un mot, ou prends un exemple.' }}</p>
        </div>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Exemples">
          <button v-for="e in EXEMPLES" :key="e" type="button" class="puce" @click="saisie = e">{{ e }}</button>
        </div>
        <button type="submit" :disabled="!lu" class="feuille-6 min-h-13 cursor-pointer bg-accent px-8 font-bold text-sur-accent hover:underline disabled:cursor-default disabled:opacity-60">Ajouter la dépense</button>
      </form>

      <div v-else-if="etape === 2" class="grid w-full max-w-md gap-5">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Opérations régulières">
          <button v-for="r in REGULIERS" :key="r.nom" type="button" class="puce" :aria-pressed="actifs.includes(r.nom)" @click="basculer(r.nom)">{{ r.nom }} {{ r.montant > 0 ? '+' : '' }}{{ montrer(r.montant) }}</button>
        </div>
        <p class="feuille-9 bg-panneau px-6 py-5" aria-live="polite" aria-atomic="true">Il te restera dans un mois<Montant :valeur="reste" class="block text-4xl pc:text-5xl" /></p>
      </div>

      <div v-else-if="etape === 3" class="feuille-9 grid w-full max-w-md gap-3 bg-panneau px-6 py-5">
        <p class="flex justify-between gap-3"><strong>Loisirs</strong><strong role="status">{{ etatBudget.texte }}</strong></p>
        <span class="piste feuille-3 block h-5 overflow-hidden bg-fond"><span class="barre feuille-3 block h-full" :class="etatBudget.couleur" :style="{ width: `${Math.min(100, (sorties * 10000) / BUDGET)}%` }"></span></span>
        <label class="grid gap-1">{{ montrer(sorties * 100) }} dépensés sur {{ montrer(BUDGET) }}
          <input v-model.number="sorties" type="range" min="0" max="200" step="5" :aria-valuetext="`${sorties} euros`" class="h-11 w-full cursor-pointer accent-accent" />
        </label>
        <p>Fais glisser pour dépenser.</p>
      </div>

      <ChoixTheme v-else-if="etape === 4" class="w-full max-w-lg" />

      <FormulaireSoldes v-else-if="etape === 5" class="w-full max-w-md" bouton="Commencer" :enregistrer="commencer" />
    </div>

    <nav aria-label="Présentation" class="sticky bottom-0 flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-trait bg-fond px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pc:static pc:col-start-1 pc:row-start-2 pc:border-0 pc:bg-accent pc:px-14 pc:pb-14 pc:text-sur-accent">
      <button v-if="etape < DERNIERE" type="button" class="feuille-6 min-h-13 cursor-pointer bg-accent px-7 font-bold text-sur-accent hover:underline pc:bg-sur-accent pc:text-accent" @click="aller(etape + 1)">{{ etape ? 'Suivant' : 'Comment ça marche' }}</button>
      <button v-else-if="configuree" type="button" class="feuille-6 min-h-13 cursor-pointer bg-accent px-7 font-bold text-sur-accent hover:underline pc:bg-sur-accent pc:text-accent" @click="ouvrir">Revenir à l'appli</button>
      <button v-if="etape" type="button" class="min-h-11 cursor-pointer font-bold underline underline-offset-4" @click="aller(etape - 1)">Retour</button>
      <button v-if="etape < DERNIERE" type="button" class="min-h-11 cursor-pointer font-bold underline underline-offset-4" @click="ouvrir">{{ etape ? 'Passer' : "Essayer l'appli" }}</button>
      <span v-if="etape" class="ml-auto">{{ etape }} sur {{ DERNIERE }}</span>
    </nav>
  </main>
</template>
