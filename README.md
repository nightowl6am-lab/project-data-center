# Santé et sécurité au travail en centre de données

Support d'exposé — module SS, BTS TSMM 326 · Hamza Ben Romdhane · vendredi 04/12/2026.
Étude de cas : une entreprise de colocation de baies. Dix minutes de parole.

## Ce que c'est

Huit écrans, une idée par écran, quatre démonstrations manipulables en direct.

| Écran | Idée | Interaction |
|---|---|---|
| 01 · Ouverture | Le sujet et l'incident | — |
| 02 · L'entreprise | La fiche du site | — |
| 03 · Les risques | Trois risques, dont un permanent | Salle en perspective : chaque pastille cadre l'armoire concernée |
| 04 · La consignation | Cinq gestes, un seul ordre | Un geste mal placé explique ce qu'il aurait provoqué |
| 05 · L'incendie | Le piège du gaz | CO2 ou FM-200 : la salle et le technicien réagissent |
| 06 · Le travail isolé | Le risque est le délai | Deux réglages : le délai passe de 2 h 48 à 1 minute |
| 07 · La responsabilité | Article 152 et les délais | Les barres de délai se remplissent |
| 08 · Conclusion | Ce qui a manqué | — |

## Lancer

Ouvrir `index.html` dans un navigateur. Aucune installation, aucun serveur, **aucun accès
réseau** : polices, styles et scripts sont locaux. Fonctionne hors ligne.

| Touche | Effet |
|---|---|
| `←` `→` · `Espace` · `Page↑↓` | écran précédent / suivant |
| `1` … `8` | aller à l'écran |
| `Home` / `End` | premier / dernier |
| `F` | plein écran (utile en salle) |

Sous 900 px de large, les écrans s'empilent et défilent normalement.

## Technique

- `index.html` — huit `<section class="slide">`, contenu en HTML statique
- `styles.css` — système visuel : graphite neutre, encre os, rouge et vert uniquement
  sémantiques ; transitions et entrées décalées ; `prefers-reduced-motion` respecté
- `app.js` — navigation, **moteur de scène** (canvas 2D, projection perspective, éclairage
  lambertien, ombres de contact, reflets de sol, halos de LEDs), machine à états de la
  consignation, gaz, frise de délai
- `fonts/` — Inter Display, Inter, JetBrains Mono, auto-hébergées (OFL)

Aucune bibliothèque. Pas de framework, pas de CDN, pas de build. La scène ne tourne que
lorsque l'écran 03 est visible.

## Audit du code

Vérifié par analyse statique :

- **0** clé, jeton ou mot de passe en dur
- **0** appel réseau (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`)
- **0** ressource distante
- **0** `eval`, `new Function`, `document.write`
- **0** `innerHTML` — tout contenu dynamique passe par `textContent` ou des nœuds DOM
- **0** `localStorage`, cookie ou `indexedDB`
- Pins et commandes : vrais `<button>` avec `aria-pressed`, navigation clavier complète

Le site n'envoie ni ne stocke aucune donnée.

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
mesurés — et ils sont dits à l'oral, pas écrits sur les écrans. Les risques, les textes de
loi et les procédures sont réels.

## Licence

Code et design : usage personnel et scolaire. Polices sous SIL Open Font License.
