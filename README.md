# Salle 03:12 — support d'exposé

Support interactif pour un exposé de 10 minutes sur **la santé et la sécurité au travail
dans une entreprise qui exploite un datacenter**.

Module SS — Santé et sécurité au travail · Hamza Bin Ramadan · BTS TSMM 326 ·
vendredi 04/12/2026.

## Ce que c'est

Huit sections, une idée par écran, navigables au clavier. Trois démonstrations
interactives :

| Section | Interaction |
|---|---|
| 03 · Risques | Vue 3D de la salle ; les pastilles 1 · 2 · 3 et les lignes de la liste sont synchronisées |
| 04 · Consignation | Les cinq gestes doivent être faits **dans l'ordre** ; un geste mal placé explique ce qu'il aurait provoqué |
| 05 · Incendie | CO2 ou FM-200 dans une salle occupée : la scène et la concentration réagissent |
| 06 · Travail isolé | Deux réglages (astreinte, PTI) et le délai avant découverte passe de 2 h 48 à 1 minute |

## Lancer

Ouvrir `site/index.html` dans un navigateur. Aucune installation, aucun serveur, **aucun
accès réseau** : polices, styles et scripts sont locaux.

Navigation : `←` `→`, `Espace`, `Page↑` / `Page↓`, `Home`, `End`, ou la colonne de gauche.

Sur un téléphone (< 900 px) les sections s'empilent et défilent normalement.

## Technique

- `index.html` — structure, huit `<section class="slide">`
- `styles.css` — système visuel complet (variables CSS, grille, `prefers-reduced-motion`)
- `app.js` — navigation, construction de la scène 3D en CSS `transform-style: preserve-3d`,
  machine à états de la consignation, projections des pastilles
- `fonts/` — Inter Display, Inter, JetBrains Mono, auto-hébergées (OFL)

Aucune bibliothèque. Pas de framework, pas de CDN, pas de build.

## Audit sécurité

Vérifié par analyse statique du code source :

- **0** clé d'API, jeton, mot de passe ou secret en dur
- **0** appel réseau (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`)
- **0** ressource distante (aucune URL `http`, aucun `@import`)
- **0** `eval`, `new Function`, `document.write`
- **0** `innerHTML` — tout le contenu dynamique passe par `textContent` ou des nœuds DOM
- **0** utilisation de `localStorage`, cookies ou `indexedDB`

Le site n'envoie ni ne stocke aucune donnée. Il fonctionne hors ligne, y compris en avion.

## Sources des faits cités

- Article 152 du code du travail tunisien — responsabilité de l'employeur (source ISST)
- Loi n° 94-28 du 21 février 1994, articles 62 à 64 — déclaration des accidents du travail
- Décret n° 75-503 du 28 juillet 1975 — protection contre les courants électriques
- Arrêté du 6 février 1992 — homologation des normes NT 87-41 à NT 87-50, NT 88-90
- Arrêté du 14 février 2007 — manutention des charges
- Loi n° 2009-11 du 2 mars 2009, articles 11 à 14 — moyens de lutte contre l'incendie
- Décret n° 96-206 du 7 mars 1996 — comité de santé et de sécurité

## Ce qui est une fiction

L'entreprise est un cas type, sans nom : colocation de baies, dix personnes, une seule en
astreinte la nuit, disponibilité « de l'ordre de 99,99 % ». Ces chiffres sont posés, pas
mesurés. Les risques, les textes de loi et les procédures sont réels.

## Licence

Code et design : usage personnel et scolaire. Polices sous SIL Open Font License.
