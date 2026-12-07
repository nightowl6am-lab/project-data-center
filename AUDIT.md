# Audit — « Santé et sécurité au travail en centre de données »

Fichier de travail : `datacenter-3d-polish` · présentation hors-ligne de 8 sections.
Périmètre : `index.html`, `styles.css`, `app.js`, ce document. Aucun changement dans
`fonts/`, aucun réseau, aucune dépendance ajoutée.

## Base de départ

La présentation existait déjà sous forme d'un deck fixe avec rail de sections, pager,
navigation clavier, scène 03 en canvas, machine à états des risques, exercice de
consignation, comparateur de gaz, simulateur de travail isolé et rappel juridique.
Les points forts conservés : contenu factuel et références légales, ordre des sections,
identifiants et attributs utilisés par le JavaScript, polices locales, comportement
`prefers-reduced-motion`.

## Correctifs de robustesse

1. **Scène 03 sur mobile.** Sous la media query existante `(max-width: 900px)`, le deck
   défile et la scène n'était pilotée que par l'index de section. Un `IntersectionObserver`
   (seuil 0,3) active maintenant le rendu quand la section 03 entre dans le viewport et
   l'arrête quand elle en sort. Le changement de breakpoint est synchronisé avec
   `matchMedia` ; sans `IntersectionObserver`, la scène démarre directement. Le mode
   bureau reste piloté par la navigation. Au défilement, les blocs `.rise` et les jauges
   d'échéance de toutes les sections sont rendus visibles, l'animation d'entrée restant
   réservée à la section active sur bureau.
2. **Entrée / Espace sur un contrôle focalisé.** Le gestionnaire clavier global
   interceptait ces touches avant l'activation native d'un bouton. Il rend maintenant la
   main sur `button`, `a`, `[role="button"]`, `[role="link"]`, `summary` et `label`, ce qui
   évite une double activation ou un saut de section inattendu. Les raccourcis flèches,
   PageUp/PageDown, Home/End, 1–8 et F restent inchangés.

## Scène 03 — enrichissement

Le moteur canvas a été remplacé sans modifier les objets pilotés par les risques
ni les valeurs de `VIEWS`. La salle combine désormais murs, plafond, poutres, chemins de câbles,
luminaires, dalles techniques, allée, zébrures, armoires de froid, onduleur et baies
supplémentaires. Les volumes sont triés par profondeur, éclairés par facettes, avec
ombres de contact, occlusion approximée, reflets au sol, contour et balayage de la cible,
nappes de lumière volumétriques et poussière déterministe. Le rendu est plafonné à un DPR
de 2, ne tourne que lorsque la section est active et devient statique avec
`prefers-reduced-motion`. Les libellés et la pastille d'information sont décoratifs ; la
position des pastilles reste calculée sur le rectangle exact de `.scene`, sans padding
ni bordure ajoutés.

## Système visuel

Détails d'état : le cadenas reste affiché pour condamné, étiqueté et sûr, l'étiquette
pour étiqueté et sûr ; les verdicts gaz et travail isolé sont des régions live poli.
Sous `prefers-reduced-motion`, le comptage du gaz est immédiat ; les anneaux de focus
utilisent l'encre d'accent plus claire.

Les jetons graphite/acier, la hiérarchie typographique, les cadres, le diorama de la
section 01, l'armoire de consignation en perspective, la salle gaz, la timeline, les
échéances et la navigation ont été densifiés. Les états sémantiques disposent de variantes
d'encre plus lisibles (`--danger-ink`, `--safe-ink`) ; aucune couleur ne code un état
hors du rouge/vert prévu. Les styles `:focus-visible`, les cibles tactiles principales
(choix, étapes, pager, remise à zéro) à 44 px et les overrides
`prefers-reduced-motion` sont explicites. Aucune ressource distante, police
distante, image externe ou API de stockage n'est utilisée.

## Logique conservée

- Navigation par rail, pager, clavier et défilement mobile ; compteur et barre de progression.
- Risques : `elec → baie A`, `fire → batteries`, `lone → baie B`, mêmes textes et références.
- Consignation : ordre `couper → condamner → étiqueter → VAT → intervenir`, erreurs,
  journal, remise à zéro et états visuels.
- Gaz : CO₂ / FM-200, concentration animée, verdict et salle associée.
- Travail isolé : combinaisons 1/2 personnes × sans PTI/PTI, mêmes délais et verdicts.
- Échéances 48 h / 3 jours, mentions légales et conclusion.
- `VIEWS`, `PIN_ANCHORS`, `ORDER`, `DELAYS`, `VERDICTS` et le contenu des risques sont
  identiques à la version précédente.

## Vérifications effectuées

- `node --check app.js` : OK.
- Analyse statique : aucune requête réseau, API de stockage ou de cookie, évaluation
  dynamique, injection de balisage, import CSS ni URL distante dans les trois fichiers.
- Contrôle des identifiants, classes et attributs `data-*` utilisés par `app.js` :
  tous présents dans le HTML.
- Comparaison du texte visible et de l'ordre des blocs avec `HEAD` : aucun texte
  existant supprimé, aucun attribut ni identifiant retiré.
- Balises HTML et accolades CSS équilibrées.

## Limites

Aucune suite de tests automatisés n'existe dans ce dépôt et aucune porte
(`nyx_slop_check`, `nyx_verify_slice`) n'a été exécutée pour cette passe. Aucun rendu
navigateur, test de contraste instrumenté, mesure de performance réelle ou validation
WCAG n'a été effectué ici : ces contrôles doivent être faits par l'orchestrateur. Les
vérifications ci-dessus sont statiques et ne constituent ni une couverture de tests ni
un verdict de conformité.
