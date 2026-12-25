import { describe, expect, it } from 'vitest'
import { devinerCategorie, lireSaisie } from './saisie'
import type { Categorie, Operation } from './types'

describe('saisie éclair', () => {
  it.each([
    ['12,50 courses', 1250, 'Courses'],
    ['resto 24 €', 2400, 'Resto'],
    ['12€50 pain', 1250, 'Pain'],
    ['1 234,05 loyer', 123405, 'Loyer'],
    ['pack de 6 eaux 3,50', 350, 'Pack de 6 eaux'],
    ['2 places 18€ ciné', 1800, '2 places ciné'],
    ['iPhone15 800', 80000, 'IPhone15'],
    ['cadeau 2 enfants 40', 4000, 'Cadeau 2 enfants'],
    ['45', 4500, ''],
  ])('lit « %s »', (texte, montant, nom) => expect(lireSaisie(texte)).toEqual({ montant, nom }))
  it.each(['', 'courses', '0 courses', '-5 courses', '12,505 courses', '12.345,67'])('refuse « %s »', (t) => expect(lireSaisie(t)).toBeNull())
})

describe('catégorie proposée', () => {
  const cat = (id: string, type: 'depense' | 'revenu' = 'depense', supprime = false): Categorie => ({ id, type, nom: id, icone: 'rond', couleur: '#000', supprime })
  const cats = [cat('cat-alimentation'), cat('cat-logement'), cat('cat-shopping'), cat('cat-loisirs', 'depense', true), cat('cat-autre-depense'), cat('cat-cadeaux', 'revenu'), cat('cat-autre-revenu', 'revenu')]
  const op = (nom: string, categorieId: string): Operation => ({ id: nom, nom, categorieId, type: 'depense', montant: 1, date: '2026-12-01' })
  const d = (nom: string, type: 'depense' | 'revenu' = 'depense', ops: Operation[] = []) => devinerCategorie(nom, type, cats, ops)

  it('reconnaît les débuts de mots, avec ou sans accent', () => {
    expect([d('Marché'), d('facture eau'), d('Cadeau'), d('Cadeau', 'revenu'), d('Truc')]).toEqual(['cat-alimentation', 'cat-logement', 'cat-shopping', 'cat-cadeaux', 'cat-autre-depense'])
  })
  it('reconnaît le nom d’une catégorie créée par l’utilisateur', () => {
    const animaux = { ...cat('perso'), nom: 'Animaux' }
    expect(devinerCategorie('Croquettes animaux', 'depense', [...cats, animaux], [])).toBe('perso')
    expect(devinerCategorie('Animauxland', 'depense', [...cats, animaux], [])).toBe('cat-autre-depense')
  })
  it('retient le dernier choix, mais jamais une catégorie supprimée', () => {
    expect(d('courses', 'depense', [op('Courses', 'cat-shopping'), op('Courses', 'cat-alimentation')])).toBe('cat-shopping')
    expect([d('Resto'), d('Jeu', 'depense', [op('Jeu', 'cat-loisirs')])]).toEqual(['cat-autre-depense', 'cat-autre-depense'])
  })
})
