import { expect, it } from 'vitest'
import { lirePage } from './navigation'

it('retrouve la page depuis l’adresse et revient à l’accueil si elle est inconnue', () => {
  expect(['#/livrets', '#/a-venir', '#analyses', '', '#/', '#/inconnue', '#/toString'].map(lirePage)).toEqual(['livrets', 'a-venir', 'analyses', 'accueil', 'accueil', 'accueil', 'accueil'])
})
