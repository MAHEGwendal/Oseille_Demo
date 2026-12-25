import type { Centimes } from '../coeur/types'

export interface Liquide {
  niveau: number
  vitesse: number
  agitation: number
  temps: number
  affiche: Centimes
}

export function avancer(l: Liquide, part: number, solde: Centimes, secondes: number): boolean {
  const dt = Math.min(0.032, Math.max(0, secondes))
  l.temps += dt
  l.vitesse += ((part - l.niveau) * 30 - l.vitesse * 5.5) * dt
  l.niveau += l.vitesse * dt
  const vagues = Math.min(13, Math.abs(l.vitesse) * 26)
  l.agitation += (vagues - l.agitation) * dt * (vagues > l.agitation ? 9 : 1.5)
  l.affiche += (solde - l.affiche) * Math.min(1, dt * 6)
  const repos = Math.abs(l.vitesse) < 0.0008 && Math.abs(part - l.niveau) < 0.0008 && l.agitation < 0.12 && Math.abs(solde - l.affiche) < 0.5
  if (repos) poser(l, part, solde)
  return repos
}

export function poser(l: Liquide, part: number, solde: Centimes) {
  Object.assign(l, { niveau: part, vitesse: 0, agitation: 0, affiche: solde })
}

export function surface(l: Liquide, decalage: number, sens: 1 | -1): string {
  if (l.niveau < 0.002 && l.agitation < 0.3) return ''
  let d = ''
  for (let x = 0; x <= 400; x += 8) {
    const vague = Math.sin((x / 64) * sens + l.temps * 7 + decalage) + 0.35 * Math.sin(x / 23 - l.temps * 10 + decalage)
    d += `${x ? 'L' : 'M'}${x} ${(390 - 380 * l.niveau + l.agitation * 1.4 * vague).toFixed(1)}`
  }
  return `${d}L400 400L0 400Z`
}
