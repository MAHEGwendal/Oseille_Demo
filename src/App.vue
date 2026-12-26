<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import type { Echeance, Operation } from './coeur/types'
import { base, jour, panne, useReglages } from './donnees'
import { discret } from './interface/affichage'
import AjoutOperation from './interface/AjoutOperation.vue'
import BoutonDiscret from './interface/BoutonDiscret.vue'
import EditionEcheance from './interface/EditionEcheance.vue'
import Icone from './interface/Icone.vue'
import Logo from './interface/Logo.vue'
import { page, PAGES, suivreAdresse } from './interface/navigation'
import PageAnalyses from './interface/PageAnalyses.vue'
import PageAccueil from './interface/PageAccueil.vue'
import PageAVenir from './interface/PageAVenir.vue'
import PageBudgets from './interface/PageBudgets.vue'
import PageLivrets from './interface/PageLivrets.vue'
import PageOperations from './interface/PageOperations.vue'
import PageParametres from './interface/PageParametres.vue'
import Presentation from './interface/Presentation.vue'

const ONGLETS = ['accueil', 'operations', 'a-venir', 'budgets', 'analyses'] as const
const SECTIONS = { budgets: 'Budgets', livrets: 'Livrets' }
const courante = (p: string) => (page.value === p || (p === 'budgets' && page.value === 'livrets') ? 'page' : undefined)

const reglages = useReglages()
const presentation = ref(false)

const ajoutOuvert = ref(false)
const enModification = shallowRef<Operation>()
const enEcheance = shallowRef<Echeance>()
const annonce = shallowRef<{ texte: string; annuler?: () => Promise<void> }>()
let minuteur = 0

function fermer() {
  ajoutOuvert.value = false
  enModification.value = undefined
  enEcheance.value = undefined
}
function annoncer(texte: string, annuler?: () => Promise<void>) {
  annonce.value = { texte, annuler }
  clearTimeout(minuteur)
  minuteur = setTimeout(() => (annonce.value = undefined), 8000)
}
async function annuler() {
  const a = annonce.value
  annonce.value = undefined
  await a?.annuler?.()
}

watch(discret, () => (annonce.value = undefined))

async function validerAutomatiques() {
  const nombre = await base.payerAutomatiques(jour.value)
  if (nombre) annoncer(nombre > 1 ? `${nombre} échéances validées automatiquement.` : '1 échéance validée automatiquement.')
}
watch(jour, validerAutomatiques, { immediate: true })

async function apresEcheance(texte: string, annuler?: () => Promise<void>) {
  annoncer(texte, annuler)
  await validerAutomatiques()
}

function entrer() {
  presentation.value = false
  location.hash = '#/accueil'
  scrollTo(0, 0)
}

suivreAdresse()
</script>

<template>
  <main v-if="panne" class="mx-auto grid min-h-dvh max-w-md content-center gap-3 px-6" role="alert">
    <h1 class="text-3xl font-extrabold">Impossible de lire tes données</h1>
    <p>Le navigateur bloque l'enregistrement sur cet appareil. Quitte la navigation privée ou libère de l'espace, puis recharge la page.</p>
  </main>
  <Presentation v-else-if="reglages === null || presentation" :configuree="!!reglages" @entrer="entrer" />
  <div v-else-if="reglages" class="flex h-dvh flex-col pc:flex-row">
    <nav aria-label="Navigation principale" class="hidden w-30 shrink-0 flex-col items-center gap-2 overflow-y-auto bg-accent py-6 text-[15px] text-sur-accent pc:flex">
      <a href="#/accueil" aria-label="Oseille, retour à l'accueil" class="mb-4 w-13 shrink-0 rounded-full"><Logo /></a>
      <button type="button" :class="{ invisible: page !== 'accueil' }" class="feuille-6 mb-2 min-h-12 w-24 shrink-0 cursor-pointer bg-sur-accent font-bold text-accent hover:underline" @click="ajoutOuvert = true">Ajouter</button>
      <a
        v-for="p in ONGLETS" :key="p" :href="`#/${p}`" :aria-current="courante(p)"
        class="feuille-5 grid min-h-12 w-26 place-items-center border-2 border-transparent hover:underline aria-[current]:border-current aria-[current]:font-extrabold"
      >{{ PAGES[p] }}</a>
      <a href="#/parametres" class="mt-auto grid min-h-11 shrink-0 place-items-center text-center text-sm hover:underline">Version démo</a>
      <BoutonDiscret class="shrink-0" />
      <a
        href="#/parametres" :aria-current="courante('parametres')"
        class="feuille-5 grid min-h-12 w-26 place-items-center border-2 border-transparent hover:underline aria-[current]:border-current aria-[current]:font-extrabold"
      >{{ PAGES.parametres }}</a>
    </nav>

    <main :key="page" class="relative min-h-0 flex-1 overflow-y-auto px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-6 pc:px-10 pc:py-8" :class="{ 'max-pc:pb-24': page === 'accueil' }">
      <h1 v-if="page === 'accueil'" class="sr-only">Accueil</h1>
      <header class="group/entete flex min-h-12 items-center justify-between gap-2" :class="{ 'justify-end pc:hidden': page === 'accueil' }">
        <h1 v-if="page !== 'accueil'" class="text-3xl font-extrabold tracking-tight pc:text-4xl max-pc:group-has-[.ouverte]/entete:sr-only">{{ PAGES[page] }}</h1>
        <div id="outils" class="flex flex-1 justify-end"></div>
        <a v-if="page === 'accueil'" href="#/parametres" class="mr-auto grid min-h-12 place-items-center text-sm font-semibold">Version démo</a>
        <BoutonDiscret v-if="page === 'accueil'" />
        <a href="#/parametres" aria-label="Paramètres" :aria-current="courante('parametres')" class="feuille-4 grid size-12 place-items-center aria-[current]:bg-panneau pc:hidden"><Icone nom="parametres" /></a>
      </header>
      <nav v-if="page in SECTIONS" aria-label="Budgets et livrets" class="mt-4 flex flex-wrap gap-2">
        <a v-for="(nom, cle) in SECTIONS" :key="cle" :href="`#/${cle}`" :aria-current="page === cle ? 'page' : undefined" class="puce grid place-items-center">{{ nom }}</a>
      </nav>
      <PageAccueil v-if="page === 'accueil'" :reglages="reglages" @modifier="enModification = $event" @echeance="enEcheance = $event" />
      <PageOperations v-else-if="page === 'operations'" @modifier="enModification = $event" />
      <PageAVenir v-else-if="page === 'a-venir'" :reglages="reglages" @modifier="enEcheance = $event" @fait="annoncer" />
      <PageAnalyses v-else-if="page === 'analyses'" :reglages="reglages" @modifier="enModification = $event" />
      <PageBudgets v-else-if="page === 'budgets'" @fait="annoncer" />
      <PageLivrets v-else-if="page === 'livrets'" :reglages="reglages" @fait="annoncer" />
      <PageParametres v-else :reglages="reglages" @presentation="presentation = true" />
    </main>

    <nav aria-label="Navigation principale" class="grid shrink-0 grid-cols-5 border-t-2 border-trait px-1 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[13px] pc:hidden">
      <a
        v-for="p in ONGLETS" :key="p" :href="`#/${p}`" :aria-current="courante(p)"
        class="group grid min-h-14 place-content-center justify-items-center gap-0.5 aria-[current]:font-extrabold"
      ><Icone :nom="p" class="opacity-65 group-aria-[current]:opacity-100" />{{ PAGES[p] }}</a>
    </nav>
    <button
      v-if="page === 'accueil'" type="button" data-flottant="ajout" aria-label="Ajouter une opération" @click="ajoutOuvert = true"
      class="feuille-8 fixed right-5 bottom-[calc(6rem+env(safe-area-inset-bottom))] grid size-16 cursor-pointer place-items-center bg-accent text-sur-accent outline-4 outline-fond pc:hidden"
    ><Icone nom="croix" class="rotate-45" /></button>

    <AjoutOperation v-if="ajoutOuvert || enModification" :reglages="reglages" :operation="enModification" @fermer="fermer" @fait="annoncer" />
    <EditionEcheance v-if="enEcheance" :echeance="enEcheance" @fermer="fermer" @fait="apresEcheance" />
    <div role="status" data-flottant="annonce" class="pointer-events-none fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] flex justify-center pc:bottom-8 pc:left-34" :class="{ 'max-pc:mb-20': page === 'accueil' }">
      <p v-if="annonce" class="feuille-5 pointer-events-auto flex min-w-0 items-center gap-4 bg-encre py-1 pr-2 pl-5 text-fond">
        <span class="min-w-0 truncate py-2.5 last:pr-3">{{ annonce.texte }}</span>
        <button v-if="annonce.annuler" type="button" class="min-h-11 cursor-pointer px-3 font-bold underline underline-offset-4" @click="annuler">Annuler</button>
      </p>
    </div>
  </div>
</template>
