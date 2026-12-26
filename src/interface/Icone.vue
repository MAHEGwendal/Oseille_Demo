<script lang="ts">
export const ICONES = {
  accueil: 'M12 2 2 11v11h20V11z',
  operations: 'M2 4h20v4H2zM2 10h20v4H2zM2 16h13v4H2z',
  'a-venir': 'M2 4h20v5H2zM2 11h9v10H2zM13 11h9v10h-9z',
  analyses: 'M2 13h5v9H2zM9 7h6v15H9zM17 2h5v20h-5z',
  budgets: 'M10 3v11h11A10 10 0 1 1 10 3zM13 1a10 10 0 0 1 10 10H13z',
  parametres: 'M2 5h9v3H2zM17 5h5v3h-5zM12 3h4v7h-4zM2 16h4v3H2zM12 16h10v3H12zM7 14h4v7H7z',
  oeil: 'M12 5C5 5 1 12 1 12s4 7 11 7 11-7 11-7-4-7-11-7zm0 3a4 4 0 1 1-.1 0z',
  cache: 'M3 2l19 19-2 1-4-4c-9 3-15-6-15-6s2-3 5-5L2 4zM9 5c9-2 14 7 14 7s-1 2-4 4z',
  precedent: 'M16 3v18L6 12z',
  suivant: 'M8 3v18l10-9z',
  loupe: 'M10 2a8 8 0 1 0 4.9 14.3L20.6 22 22 20.6l-5.7-5.7A8 8 0 0 0 10 2zm0 3a5 5 0 1 1-.1 0z',
  croix: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',
  panier: 'M7 9l4-7 2 1-3 6h4l-3-6 2-1 4 7h5l-3 12H5L2 9z',
  maison: 'M12 2 2 11v11h7v-7h6v7h7V11z',
  bus: 'M4 3h16v15h-2v3h-4v-3h-4v3H6v-3H4zM6 5v6h12V5z',
  auto: 'M5 4h14l3 8v8h-4v-3H6v3H2v-8zM7 7l-2 5h14l-2-5z',
  etoile: 'M12 2l3 7 7 .6-5.4 4.7L18.5 22 12 17.6 5.5 22l1.9-7.7L2 9.6 9 9z',
  coeur: 'M12 21C2 14 2 9 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 1 0 6-10 13z',
  sac: 'M8 7a4 4 0 0 1 8 0h4l1 15H3L4 7zm2 0h4a2 2 0 0 0-4 0z',
  boucle: 'M12 3a9 9 0 0 1 8 5l2-1v7h-7l2-2a5 5 0 1 0-1 4l3 2A9 9 0 1 1 12 3z',
  bouclier: 'M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5z',
  feuille: 'M3 21V12C3 5 9 3 21 3v7c0 8-6 11-18 11z',
  rond: 'M12 5a7 7 0 1 0 .1 0z',
  piece: 'M12 2a10 10 0 1 0 .1 0zM11 6h2v12h-2z',
  couverts: 'M4 2h2v6h1V2h2v6h1V2h2v8l-3 2v10H7V12l-3-2zM15 2c4 1 5 5 5 11h-2v9h-3z',
  cafe: 'M3 6h14v3h5v7h-5v4H3zM17 11v3h3v-3z',
  outil: 'M3 3h14l4 4v2h-7v13h-4V9H3z',
  avion: 'M11 2h2l1 7 8 5v2l-8-2-1 5 3 2v1H8v-1l3-2-1-5-8 2v-2l8-5z',
  musique: 'M8 3h13v14a4 4 0 1 1-3-4V7h-7v11a4 4 0 1 1-3-4z',
  livre: 'M2 4l9 2v15l-9-2zM22 4l-9 2v15l9-2z',
  ecole: 'M12 3l11 6-11 6L1 9zM5 13l7 4 7-4v5l-7 4-7-4z',
  patte: 'M12 11c4 0 7 5 7 8s-3 3-7 3-7 0-7-3 3-8 7-8zM4 7a2.5 2.5 0 1 0 .1 0zM9 2a2.5 2.5 0 1 0 .1 0zM15 2a2.5 2.5 0 1 0 .1 0zM20 7a2.5 2.5 0 1 0 .1 0z',
  telephone: 'M6 2h12v20H6zM8 5v11h8V5zM11 18v2h2v-2z',
  ordinateur: 'M3 4h18v12H3zM1 18h22v3H1z',
  cadeau: 'M2 7h9v5H2zM13 7h9v5h-9zM3 14h8v8H3zM13 14h8v8h-8zM12 6 6 2v4zM12 6l6-4v4z',
}
</script>

<script setup lang="ts">
defineProps<{ nom: keyof typeof ICONES }>()
</script>

<template>
  <svg viewBox="0 0 24 24" class="size-6 shrink-0" fill="currentColor" aria-hidden="true"><path :d="ICONES[nom]" /></svg>
</template>
