import { ref, watch } from 'vue'
import { formater } from '../coeur/argent'
import type { Centimes } from '../coeur/types'

export const THEMES = { fleur: 'Fleur', lin: 'Lin', brume: 'Brume', craie: 'Craie', prune: 'Prune', indigo: 'Indigo', ciel: 'Ciel', encre: 'Encre' } as const
export type Theme = keyof typeof THEMES

function lire(cle: string): string | null {
  try {
    return localStorage.getItem(cle)
  } catch {
    return null
  }
}
function garder(cle: string, valeur: string) {
  try {
    localStorage.setItem(cle, valeur)
  } catch (e) {
    console.error(e)
  }
}

const enregistre = lire('oseille-theme')
export const theme = ref<Theme>(enregistre && Object.hasOwn(THEMES, enregistre) ? (enregistre as Theme) : 'fleur')
export const discret = ref(lire('oseille-discret') === 'oui')

watch(
  theme,
  (t) => {
    document.documentElement.dataset.theme = t
    const fond = getComputedStyle(document.documentElement).getPropertyValue('--fond').trim()
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', fond)
    garder('oseille-theme', t)
  },
  { immediate: true },
)
watch(discret, (d) => garder('oseille-discret', d ? 'oui' : 'non'))

export const montrer = (c: Centimes) => (discret.value ? '••••\u00a0€' : formater(c))
export const montrerSigne = (c: Centimes) => (c > 0 && !discret.value ? '+' : '') + montrer(c)
