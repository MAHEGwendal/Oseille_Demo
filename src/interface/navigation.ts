import { nextTick, ref } from 'vue'

export const PAGES = {
  accueil: 'Accueil',
  operations: 'Opérations',
  'a-venir': 'À venir',
  budgets: 'Budgets',
  livrets: 'Livrets',
  analyses: 'Analyses',
  parametres: 'Paramètres',
} as const
export type Page = keyof typeof PAGES

export function lirePage(hash: string): Page {
  const nom = hash.replace(/^#\/?/, '')
  return Object.hasOwn(PAGES, nom) ? (nom as Page) : 'accueil'
}

export const page = ref<Page>('accueil')

function ouvrir(suivante: Page) {
  const changer = () => {
    page.value = suivante
    document.title = `${PAGES[suivante]} - Oseille`
  }
  if (suivante === page.value || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    changer()
    return
  }
  document.startViewTransition(async () => {
    changer()
    await nextTick()
    await nextTick()
  })
}

export function suivreAdresse() {
  page.value = lirePage(location.hash)
  ouvrir(page.value)
  addEventListener('hashchange', () => ouvrir(lirePage(location.hash)))
}
