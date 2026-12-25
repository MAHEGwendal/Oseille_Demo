import { expect, it } from 'vitest'
import { avancer, surface } from './liquide'

it('rejoint le solde exact puis s’arrête, à la hausse comme à la baisse', () => {
  const l = { niveau: 0, vitesse: 0, agitation: 0, temps: 0, affiche: 0 }
  for (const [part, solde] of [[0.6, 150050], [0, -8540], [1, 999999999]] as const) {
    let images = 0
    while (!avancer(l, part, solde, 1 / 60)) if (++images > 60 * 12) throw new Error('le liquide ne se calme pas')
    expect(images).toBeGreaterThan(10)
    expect([l.niveau, l.affiche, l.agitation]).toEqual([part, solde, 0])
  }
})
it('ne dessine rien quand la jauge est vide', () => {
  expect(surface({ niveau: 0, vitesse: 0, agitation: 0, temps: 3, affiche: 0 }, 0, 1)).toBe('')
})
