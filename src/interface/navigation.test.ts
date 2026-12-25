import { expect, it } from 'vitest'
import { lirePage } from './navigation'

it('retrouve la page depuis l’adresse et revient à l’accueil si elle est inconnue', () => {
  expect(['#/a-venir', '#analyses', '', '#/', '#/inconnue', '#/toString'].map(lirePage)).toEqual(['a-venir', 'analyses', 'accueil', 'accueil', 'accueil', 'accueil'])
})
