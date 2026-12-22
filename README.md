# PITWALL — Toute la Formule 1

Pitwall est un site francophone pour suivre les Grands Prix et jouer entre amis. Il fonctionne en HTML, CSS et JavaScript sans compilation. Les services sociaux utilisent la configuration Supabase existante.

## Jouer et suivre sa progression

- **Mon paddock** regroupe les pilotes et écuries suivis, trois succès épinglés et la reprise des parties. Retrouvez les sujets suivis dans Paddock Wire. Dans Notifications, sélectionnez les catégories qui comptent dans la pastille et marquez les alertes du jour comme lues. L’analyse des paris comptabilise chaque ticket une seule fois.
- **En course**, ouvrez le bouton de stratégie dans la barre des vitesses pour suspendre la simulation, choisir un rival et comparer deux fenêtres d’arrêt. La projection suppose des écarts qui évoluent selon les trois derniers tours, sans nouvel incident. Après la course, parcourez huit courbes, les arrêts et les décisions. Les rapports restent dans les trente dernières courses de chaque mode. Une ancienne course conserve son résumé.
- **Bureau de l’écurie** donne accès aux finances et aux débriefings. Les outils des onglets R&D et Bureau aéro simulent deux configurations sur trois courses chacune. Planifier des pièces et faire des essais est gratuit. Appliquer les curseurs ne fabrique aucune pièce. Huit réglages peuvent être conservés par circuit. Dans Muret, une séance coûte 25 PC et ajoute un dixième de niveau au membre du personnel, dans la limite de cinq séances.
- **Carrière** permet de négocier une prime de résultat au début de la saison. Une promesse publique se joue sur trois courses du même Grand Prix. Une réussite rapporte deux points de popularité, quatre pour le top 5. Un échec en coûte un. Le dossier rassemble les entretiens, les engagements et les résultats.
- **Communauté** propose des duels de stratégie et des quiz asynchrones. Le lien contient les choix du joueur. Partagez-le uniquement après avoir joué si vous souhaitez éviter de révéler vos réponses. Les scores sont recalculés dans le navigateur, sans récompense officielle. Le championnat parallèle applique une période et un barème aux grilles disponibles dans une ligue. Les droits d’accès existants restent en vigueur.

Les préférences et historiques amicaux restent dans le navigateur sous `pitwall:activity:v1`. Les données de gestion et de course font partie des sauvegardes distinctes de Manager et Carrière. Aucune migration Supabase n’est requise.

## Découvrir le site

- **Accueil** — prochain Grand Prix, compte à rebours, dernières actualités et classements pilotes et constructeurs. La loupe du bandeau Flash info et la touche `/` ouvrent la recherche. Les menus d’origine restent accessibles en haut de page et dans la barre mobile.
- **Calendrier et archives** — choisissez une saison sur `#/calendrier`, filtrez les week-ends sprint et ouvrez un Grand Prix pour consulter les séances dans votre fuseau horaire, exporter un calendrier iCalendar ou retrouver les résultats. Les horaires estimés sont signalés dans la fiche et dans le fichier exporté.
- **Pilotes et écuries** — explorez les fiches, comparez deux pilotes de la même saison avec `#/duel` et partagez le lien du comparatif. Consulter une archive ne change pas la saison des jeux.
- **Communauté** — retrouvez les ligues, les pronostics, les amis, les messages et les modes de jeu sur `#/communaute`. Les cinq questions de `#/quiz` se renouvellent chaque jour. La progression du quiz et les articles de `#/favoris` sont conservés dans le navigateur de l’appareil.

## Intersaison, communauté et fidélité

- **Intersaison** (`#/intersaison`) : dix semaines de championnat d'hiver, un circuit par lundi dans le F1 Manager, dix meilleures courses comptées, un Pass toutes les deux semaines. Dates des présentations et résultats des essais : `data/hiver.json`.
- **Pronostics de saison** (`#/pronos-saison`), **clubs et duels** (`#/clubs`), **bilans à partager** (`#/bilan`), **direct** (`#/direct`), **Et si ?** (`#/et-si`).
- **Paramètres** : installation, rappels, sauvegarde en ligne par code secret, mesure d'audience anonyme.

Mise en service, une seule fois :

1. Exécuter `supabase/migration-fidelite.sql` dans Supabase (SQL Editor), après les autres migrations. Sans elle, tout reste jouable sur l'appareil, sans classement en ligne.
2. Pour les rappels, créer deux secrets dans GitHub (Settings, Secrets and variables, Actions) : `SUPABASE_SERVICE_KEY` (clé secrète Supabase, à ne jamais mettre dans le code) et `VAPID_PRIVATE_KEY` (clé privée associée à `pushKey` dans `js/config.js`).
3. Audience : `select * from public.audience;` dans l'éditeur SQL.

Les rappels partent toutes les 30 minutes avec `scripts/rappels.mjs`, qui masque aussi les chronos impossibles du GP Hebdo. Avant chaque nouvelle saison, ajouter une ligne dans `season_locks`.

## Fonctionnalités

- **Données live** : calendrier, résultats, qualifs, sprints et classements viennent de l'[API Jolpica](https://github.com/jolpica/jolpica-f1) (le successeur d'Ergast). Le site s'actualise tout seul après chaque Grand Prix.
- **Moteur de cotes** : 20 000 simulations Monte-Carlo de chaque course (modèle de Plackett-Luce). Il prend en compte :
  - les points par course du pilote ;
  - les points de son écurie ;
  - sa forme récente, avec une décroissance exponentielle ;
  - la grille de départ, dès que les qualifs sont disputées ;
  - la météo prévue (Open-Meteo), car la pluie augmente l'aléa.
- **Plus de 35 marchés par GP** :
  - victoire, podium, top 6, points, meilleur tour, pole, abandon, vainqueur du sprint ;
  - écurie gagnante, doublé, les deux voitures dans les points ;
  - duels entre coéquipiers et entre rivaux au championnat ;
  - nombre de voitures classées, écart du vainqueur, victoire du poleman, position de départ du vainqueur ;
  - **tiercé** dans l'ordre ou dans le désordre (formule de Harville) ;
  - **cote boostée** du week-end ;
  - champions pilotes et constructeurs, obtenus en simulant la fin de saison.
- **Ticket** de paris simples ou combinés. Les sélections liées entre elles sont détectées et interdites dans un même combiné.
- **Règlement automatique** des paris dès que les résultats officiels sont publiés, avec confettis 🎉.
- **Portefeuille** : 1 000 jetons au départ, une prime à chaque Grand Prix, un ravitaillement si le solde tombe à zéro, 9 succès à débloquer et des statistiques (ROI, taux de réussite, courbe du solde).
- **Pages** : calendrier, classements (avec un graphique d'évolution interactif), résultats détaillés de chaque GP.
- **Sauvegarde** : export/import d'un code, pour passer d'un appareil à l'autre.

## Mode manager (page « Écurie »)
- **PitCoins (PC)** : c'est une seconde monnaie, séparée des jetons de paris. On démarre avec 300 PC, sans pilote ni voiture.
  - **Les PitCoins ne se gagnent qu'en mode manager** : chaque course rapporte selon la position et la ligue (même en fond de grille), ainsi que les objectifs du jour. Les paris ne rapportent que des jetons.
- **Marché des pilotes** : la note de chaque pilote combine un talent de base (`TALENT` dans `js/manager.js`) et sa **forme réelle** de la saison. La note et le prix sont donc mis à jour chaque semaine (de 35 PC pour un rookie à 180 PC pour Verstappen). Chaque pilote a trois caractéristiques : Rythme, Combativité, Régularité.
- **Châssis** : de 60 à 250 PC, selon le niveau réel de l'écurie. Chacun a son profil de Vitesse de pointe, Appui aérodynamique et Fiabilité (`TEAM_PROFILE`).
- **Transferts** : un pilote ou un châssis se revend à 70 % de sa valeur. Changer de châssis remet la R&D à zéro, mais rembourse 50 % de l'argent investi.
- **R&D pièce par pièce** (onglet R&D, inspiré des jeux F1) :
  - **5 catégories** : Aérodynamique, Châssis, Chaîne motrice, Durabilité, Stratégie & équipe.
  - **Niveaux Mk I → Mk V** : chaque pièce se développe 5 fois (190 améliorations au total). Les gains diminuent et les coûts augmentent (×1,55 par niveau).
  - **Stratégie & équipe** : 6 pièces qui agissent pendant la course : embrayage de départ, gestion des pneus (usure en fin de relais), mode dépassement (5 derniers tours), équipe de stand (arrêts plus courts, moins d'arrêts ratés), ingénieur de course (coup stratégique sous voiture de sécurité), simulateur pilote.
  - **Packages** : quand toutes les pièces d'une branche atteignent un niveau, la branche donne un bonus supplémentaire.
  - **Pari soufflerie** : développer à moitié prix avec 55 % de réussite ; chaque échec augmente les chances suivantes (+12 points, jusqu'à 85 %).
  - **Objectifs du jour** : 3 défis tirés chaque jour (podium, places gagnées, meilleur tour, R&D…) qui rapportent des PitCoins.
  - **65 pièces en 16 branches** (325 niveaux) : groupe propulseur détaillé (plenum, échangeur, injection, collecteurs, soupape de décharge, embrayage, rapports, arbres de transmission, lubrification, récupération d'énergie…), flux aérodynamiques, liaisons au sol, fluides et sécurité.
  - **Groupe propulseur en vue éclatée** (`mountPU` dans `js/car3d.js`) : V6, collecteurs, turbo, plenum carbone, batterie, MGU-K, boîte et différentiel modélisés en 3D, avec étiquettes cliquables.
  - Détail historique : **38 pièces en 10 branches** à l'origine (`RD_PARTS` dans `js/manager.js`) : aileron avant, volet Gurney, fond plat, diffuseur, rétroviseurs, jantes, aileron arrière actif, suspensions, freins, V6 turbo, MGU-K, batterie, radiateurs…
  - Les 65 pièces sont visibles dès le départ. Pour les **débloquer**, suivez l’ordre de chaque branche.
  - **Effets** : chaque pièce ajoute des points de Vitesse, d'Appui ou de Fiabilité.
  - **Conseil** : la pièce au meilleur rapport gain/prix pour le prochain GP est signalée.
  - **Voiture 3D** : votre monoplace s'affiche en haut de la page. Quand on sélectionne une pièce, la caméra zoome dessus (point `focus` de chaque pièce), avec un repère lumineux.
  - **Comparaison** : vos caractéristiques sont comparées à la moyenne des managers de votre ligue.
- **Muret des stands** (onglet Muret) : 5 postes (team principal, directeur technique, ingénieur de course, stratège, chef mécanicien), 5 candidats fictifs par poste. Chaque recrue apporte des bonus (PitCoins, coût de R&D, pneus, stratégie, arrêts au stand). `STAFF_ROLES` et `STAFF` dans `js/manager.js`.
- **Bureau aéro**. La soufflerie reprend le modèle et la livrée de la voiture équipée. Les flux sont illustratifs. Le curseur modifie le réglage de la pièce sélectionnée et l’enregistre pour le prochain circuit. La bande verte et le centrage utilisent la fenêtre de l’ingénieur recruté. Sans WebGL, le profil SVG et les réglages restent accessibles.
- **Marquages**. Les 14 partenaires ont une signature large et un emblème compact issus des mêmes tracés que leurs cartes. Le Garage propose les vues Trois quarts, Profil, Pontons et Aileron. Ouvrir Livrées et boutique pour charger les variantes du Pass.
- **Garage** (onglet Garage) : 20 équipements à 5 niveaux en 4 zones (voie des stands, box et mécaniciens, ingénierie, usine). Les équipements installés et les mécaniciens apparaissent dans la scène du garage. `GARAGE` dans `js/manager.js`.
- **Expérience des pilotes** : chaque pilote a son âge réel (`BIRTH` dans `js/manager.js`) et gagne de l'XP à chaque course terminée avec votre écurie. Jusqu'à 21 ans : XP ×2 et jusqu'à +12 points ; 22-23 ans : ×1,6 et +10 ; 24-27 ans : ×1,1 et +6 ; 28-32 ans : ×0,6 et +3 ; au-delà : progression quasi nulle. La progression est conservée par pilote (`drvXp` dans la sauvegarde).
- **3 courses gratuites toutes les 5 heures** (`RACES_PER_DAY`, `REFILL_H`). Ensuite, des courses supplémentaires se paient en jetons (la monnaie des paris) : 100, puis 150, 200… ; le tarif repart à 100 à chaque nouvelle fenêtre. Gains de PitCoins et d'XP au barème d'origine.
- **Pneus** (`TYRES` dans `js/manager.js`) : Tendres, Mediums, Durs, Intermédiaires, Pluie. Chaque voiture a une usure de 0 à 100 % ; au-delà de 75 % le rythme s'effondre. Un composé inadapté à l'état de la piste (sèche, humide, trempée) coûte plusieurs secondes par tour. Le joueur choisit ses pneus de départ, sans conseil.
- **Météo par circuit** (`CLIMATE`) : probabilité de pluie et température propres à chaque tracé (Spa 50 %, Bahreïn 2 %…). Un bulletin est affiché avant la course ; c'est une prévision, pas une certitude.
- **Stratégie et muret des stands** : avant la course, frise météo tour par tour (`forecastLaps`, à ± 2 tours près), pneus de départ et plan d'un ou deux arrêts (tour et composé). En course, le panneau « muret » affiche composé, usure, température et performance, et permet de changer de rythme (Attaque / Équilibré / Économie, `MODES`), de choisir le prochain train et d'appeler la voiture au stand. Un ordre donné avant l'entrée des stands s'applique au tour en cours : le tour est recalculé (`redoLap`).
- **Duels et imprévus** : rattraper une voiture ne suffit pas, il faut réussir le dépassement (combativité des deux pilotes, écart d'usure des pneus, rythme, longueur des lignes droites), sinon on reste bloqué derrière. S'y ajoutent les tours canon, blocages de roue, soucis électriques passagers, crevaisons sur débris, accrochages du premier virage, arrêts au stand plus irréguliers et une voiture de sécurité une course sur deux. La forme du jour pèse davantage et la hiérarchie est resserrée.
- **Règle des 2 composés** (`ruleOk`) : sur course sèche, joueur et IA doivent utiliser deux composés secs différents, sinon +30 s à l'arrivée. La règle saute si des Intermédiaires ou des pneus Pluie ont servi.
- **Radio stand** (`RADIO`) : à 25 %, 55 % et 80 % de la course, la course se fige et propose une opportunité tactique parmi 16 scénarios (voiture de sécurité, VSC, undercut, undercut adverse à couvrir, surchauffe, attaque, défense…). 15 secondes pour répondre, sinon le choix prudent s'applique. Le moteur de course avance tour par tour (`createRace`, `stepLap`, `applyChoice`) : chaque décision modifie la suite.
- **Circuit en course** — la vue 3D de F1 Manager, Carrière et du GP hebdomadaire reprend les maquettes du calendrier. Les positions des concurrents, les arrêts au stand, les abandons et la voiture de sécurité dépendent de la même horloge dans les trois vues. Les modes « Animée » et « 2D épurée » restent disponibles pendant la course et dans les paramètres. Une carte animée prend le relais si WebGL est indisponible.
- **Météo en direct** : pluie et humidité de la piste évoluent tour par tour (`weatherTimeline`), à partir de la prévision réelle du prochain Grand Prix quand elle est disponible. Pneus pluie ou slicks : le stratège et la station météo décident de la vitesse de réaction. Un radar affiche les tours à venir.
- **Stratégie** :
  - Chaque circuit a un profil (`CIRCUIT`) : Monza demande de la vitesse, Monaco de l'appui, Singapour de la fiabilité…
  - Les courses se disputent sur le circuit du **prochain Grand Prix réel**.
  - Un **réglage aéro** (faible ou fort appui) s'ajuste avant chaque course.
  - Aucun conseil n'est donné : le site décrit seulement le tracé (lignes droites, virages lents, contraintes mécaniques).
- **Durée et équilibrage des courses** : une course dure environ 8 minutes en vitesse ×1 (×2, ×4 et ×8 disponibles), quel que soit le nombre de tours.
  L'usure par tour donne des relais réalistes (environ 19 tours en tendres, 27 en mediums, 35 en durs). Les écarts de rythme sont ramenés
  à l'échelle d'une course de 20 tours, pour que la hiérarchie ne pèse pas 3 fois plus que les imprévus ; les pertes ponctuelles
  (départ, accrochages, arrêts) restent en secondes réelles.
- **Carte de course** (`js/racemap.js`) : vue du dessus stricte, chaque voiture placée d'après ses propres temps au tour. Les arrêts se font
  dans une voie des stands parallèle à la ligne droite des stands, entre 95 % du tour et 5 % du tour suivant. Deux styles : « Animée » et
  « 2D épurée ». L'écran de course tient sur un seul écran sur PC (carte, classement compact, muret des stands).
- **Mode config basse** (bouton dans l'écran de course et en pied de page) : plus de flou, d'ombres ni d'animations décoratives, carte à 24 images/s.
- **Grille tarifaire R&D et garage** (`VALUE`, `TARIF` dans `js/manager.js`) : chaque bonus vaut un nombre de points de performance, et le prix
  de chaque niveau est proportionnel au gain apporté par ce niveau (80 PitCoins par point). Un gain plus grand coûte donc toujours plus cher.
  Chaque niveau Mk rapporte un peu plus que le précédent (`LV_GAIN`), et coûte donc un peu plus cher.
- **Équilibrage du marché et de la progression** :
  - XP des pilotes divisée par 3,75 (`XP_DIV`) : un point de progression demande environ 7 courses à un pilote de 20 ans, une vingtaine à un pilote à maturité.
  - Valeur marchande d'un pilote (`driverValue`) : 80 % sur sa note actuelle, progression acquise comprise, en exponentielle au-dessus de 80 ; 20 % sur sa marge de progression restante, pondérée par l'âge. C'est son prix sur le marché ; sa revente vaut 78 % de cette valeur (`RESALE_K`) : former un jeune et le revendre au sommet rapporte une plus-value.
  - Prix des châssis de 25 PC (fond de grille) à 500 PC (meilleure écurie), sans changer leurs performances. Revente au plus bas entre le prix payé et le prix actuel.
  - Points de ligue par ligue (`lpScale`) : aucune perte en Bronze, pertes réintroduites en Argent puis en Or, barème complet à partir de Platine.
  - Onglet R&D aux couleurs de l'écurie du joueur.
- **Sponsors** (onglet Sponsors du QG, `SPONSORS` dans `js/manager.js`) : 10 entreprises fictives en 3 paliers (locales dès Bronze, internationales dès Argent,
  prestige dès Or). Un contrat = un objectif sur un nombre de courses (ex. « Finir 2 fois dans le top 10 lors des 6 prochaines courses ») :
  prime de signature, prime si l'objectif est atteint, pénalité s'il ne l'est pas à l'échéance. Deux emplacements : principal (pontons et nez)
  et secondaire (aileron arrière, prime et pénalité ×0,6). Les sponsors sous contrat sont projetés sur la carrosserie 3D (`applySponsor` dans `js/car3d.js`).
- **Débriefing d'après-course** : classement final avec écarts et stratégies de pneus, progression du pilote (barre d'XP animée, hausses de caractéristiques),
  bilan PitCoins / points de ligue, avancement des objectifs sponsors, puis « Retourner au QG ».
- **Moteur de course** : le vrai nombre de tours de chaque Grand Prix (`RACE_LAPS` : 78 à Monaco, 44 à Spa, 53 à Monza…) contre 19 managers IA. La performance combine le niveau du pilote, les caractéristiques de la voiture avec les améliorations et la compatibilité avec le circuit, plus une part d'aléa :
  - la forme du jour ;
  - les qualifications, puis l'écart sur la grille au départ ;
  - les casses mécaniques, plus fréquentes avec une faible fiabilité ;
  - les accidents et les tête-à-queue, plus fréquents avec une faible régularité ;
  - une éventuelle voiture de sécurité.

  La course est animée tour par tour, avec une tour de classement et le fil des faits de course. 
- **Ligues** : Bronze (0 LP), Argent (100), Or (250), Platine (450), Diamant (700), Légende (1000).
  - Les points de ligue (LP) vont de +30 pour une victoire à −10 pour la dernière place, et −8 pour un abandon.
  - Plus la ligue est haute, plus les adversaires IA sont forts, et plus les gains sont multipliés (×1 à ×4).
- **Classement mondial des managers** : il est disponible si Supabase est configuré. Il faut exécuter **une fois** `supabase/migration-manager.sql` dans le SQL Editor de Supabase.

## Système d'amis
La page **Amis** permet de :
- rechercher un joueur par son pseudo ;
- lui envoyer une demande d'ami, puis accepter ou refuser les demandes reçues ;
- partager un lien d'invitation ;
- comparer ses résultats dans un **classement entre amis** (solde, bénéfice, réussite, meilleure cote, succès).

Un badge rouge dans la barre du haut signale les nouvelles demandes.

### Activer le système d'amis (une seule fois, environ 5 minutes, gratuit)
1. Créez un compte et un projet gratuit sur [supabase.com](https://supabase.com) (bouton *New project*, région Europe).
2. Ouvrez **SQL Editor → New query**, collez le contenu de `supabase/schema.sql`, puis cliquez sur **Run**.
3. Allez dans **Authentication → Sign In / Providers** et activez **Allow anonymous sign-ins**.
4. Allez dans **Project Settings → API**. Copiez la *Project URL* et la clé *anon public* dans `js/config.js`.
5. Commitez et poussez `js/config.js` sur GitHub : c'est en ligne.

La clé *anon* est **publique par conception** : vous pouvez la mettre dans le site sans risque. La sécurité repose sur les règles (RLS) de `schema.sql` :
- chacun ne peut modifier que son propre profil ;
- seuls les deux joueurs concernés voient une demande d'ami ;
- seul le destinataire peut l'accepter.

Ne mettez **jamais** la clé *service_role* dans le site.

### Limites à connaître
- **Le profil joueur est lié au navigateur** (compte anonyme, sans email). Si on vide les données du navigateur ou qu'on change d'appareil, on repart avec un nouveau profil.
- **Les statistiques du classement sont déclarées par chaque navigateur** : c'est un jeu entre amis, pas une compétition protégée contre la triche.
- **Seuls le pseudo, l'écurie favorite et les statistiques de jeu sont publics.**

## Identité visuelle et feux de départ

La [page de l’identité visuelle](identite/index.html) est accessible depuis le pied de page. Le [kit de Pitwall](assets/brand/pitwall-kit.zip) regroupe les logos sur fond transparent, les quatre pictogrammes, les fichiers de police et leur licence, la palette, un guide et les formats pour les réseaux sociaux. Les SVG contiennent les tracés du lettrage.

Les sources vectorielles se trouvent dans `scripts/brand.mjs`. Pour régénérer les SVG, les PNG et le ZIP, lancer `node scripts/export-brand.cjs` avec Playwright, Chromium et `zip` installés. Les fichiers générés sont prêts à servir sur GitHub Pages.

À l’ouverture du site, cinq colonnes de feux s’allument puis s’éteignent ensemble. Un clic ou la touche Échap passe l’introduction. Elle est raccourcie au rechargement du même onglet et reste statique avec l’option de réduction des animations. La navigation interne garde la page ouverte. Le calcul des cotes au démarrage utilise un Web Worker pour laisser l’animation fluide. Si le navigateur le bloque, le moteur effectue les mêmes calculs localement sur le fil principal.

## Scènes 3D et raccourcis

La bannière reprend le circuit du Grand Prix affiché. La caméra alterne entre les tribunes, un monument local et le suivi de la première monoplace. Les 22 voitures utilisent le profil de vitesse du tracé. Cette animation de présentation ne lance aucune course. Le bouton de pause et la préférence système de réduction des animations s’appliquent aussi au muret. Une image fixe prend le relais sans WebGL.

Le muret affiche cinq postes. Les tenues grises désignent les postes vacants, celles aux couleurs de l’écurie les postes occupés. Les écrans reprennent les données du dernier débriefing disponible ou le plan du circuit. Les filtres de la page Sponsors affichent les conditions du contrat principal ou secondaire et peuvent limiter la liste aux offres signables.

Les actualités conservent les photos des éditeurs et les crédits restent accessibles en pied de page.

Le bouton **Raccourcis** ou **Alt + K** ouvre les cinq rubriques du site. Une étoile ajoute un accès direct sur l’accueil, dans la limite de cinq. Le navigateur mémorise les raccourcis et l’état du bilan de l’équipe. La police [Silkscreen](assets/hub/Silkscreen-OFL.txt) accompagne les libellés de l’atelier et du garage.

## Comparer les pièces de R&D

- Ouvrez `#/manager/rd`, ou le bureau d’études après signature en Carrière. Le catalogue de l’atelier affiche les 65 pièces, même sans écurie. Sur téléphone, ouvrez **Voir les 65 pièces**. La recherche couvre les cinq catégories. Les filtres permettent de retrouver les pièces à développer ou celles déjà équipées.
- Consultez librement les maquettes, y compris les pièces verrouillées. Un bouton indique quelle pièce développer en premier et ouvre directement sa fiche. Les règles d’achat et les coûts restent identiques.
- Dans **Pièces 3D**, choisissez un composant et un niveau de série à Mk V. Le banc affiche les bonus cumulés de la pièce, le tarif de développement sûr avec la remise de l’équipe et le temps de fabrication cumulé. La prévisualisation ne dépense aucun PitCoin. Le développement se fait niveau par niveau sous la maquette.
- Faites glisser la pièce ou utilisez les flèches du clavier pour tourner les deux vues ensemble. **Comparer** masque ou rétablit la référence. **Vue éclatée** sépare les éléments, **Agrandir** ouvre une vue verticale sur téléphone. Le catalogue reste accessible dans la vue agrandie. Un changement de pièce conserve le cadrage et la vue éclatée. Les vues Monoplace et Moteur éclaté restent disponibles avec une équipe.
- Les maquettes s’inspirent de plusieurs générations de F1, notamment pour l’aileron inférieur. Leurs dimensions et les évolutions Mk sont des interprétations pour le jeu. Elles ne reproduisent pas les plans d’une écurie ni un règlement précis. Pour la cartographie et le mode dépassement, l’atelier montre les commandes correspondantes au volant.
- `js/components.js` choisit le modèle dans `js/parts/`. Les profils d’ailes, conduits, engrenages et autres sous-ensembles changent de forme selon le niveau. `js/parts/kit.js` regroupe les géométries par matériau et par élément mobile. `js/workshop.js` partage la caméra et l’éclairage entre les deux vues dans un seul contexte WebGL. Le catalogue, la soufflerie et le mode sans WebGL reprennent les rendus précalculés de ces modèles.

## Circuits et illustrations

La galerie `#/circuits` réunit les 24 manches du calendrier Pitwall 2027. Barcelone, Zandvoort, Imola et Sepang restent accessibles dans les archives ou en jeu. Le tracé en plan vient de `js/circuits.js`, adapté de [f1-circuits de Tomislav Bacinger](https://github.com/bacinger/f1-circuits) sous licence MIT. Les dénivelés, les bâtiments et les paysages sont des interprétations stylisées à l’échelle de la miniature. Certains monuments de la région ont été rapprochés du circuit.

- Le bouton 3D ouvre la maquette. Glissez pour tourner, utilisez la molette ou pincez pour zoomer. Les flèches du clavier, + et − fonctionnent aussi lorsque la vue a le focus.
- Sélectionnez le nom du monument pour vous en approcher. « Tour de piste » lance une voiture de démonstration. La cible active ou désactive le suivi et la flèche circulaire rétablit le cadrage.
- La caméra « Voir les stands » cadre les garages, les mécaniciens, le muret et la grille. Les cinq paires de feux du portique suivent le décompte au départ. Les dégagements et les fanions reprennent les couleurs locales.
- Dans le muret, utilisez les interrupteurs pour confier séparément le carburant, l’ERS, le refroidissement, le rythme et les arrêts à l’ingénieur. Choisir un réglage rend la main sur ce réglage. Ces choix en course ne modifient pas les préférences de la grille de départ.
- Ouvrez « Radar » pour lire les prévisions tour par tour selon la portée de la station météo. Sur piste mouillée, une flèche signale la gomme conseillée. Sélectionnez un train puis « BOX » pour confirmer le composé. L’arrêt reste annulable avant l’entrée des stands.
- Les maquettes reposent sur une table quadrillée. À Sakhir, Djeddah, Singapour, Las Vegas, Lusail et Yas Marina, les projecteurs éclairent le circuit de nuit. Les vitrines et les monuments ont leur propre éclairage.
- Dans la fiche 3D, choisissez « Soleil » ou « Nuit claire », « Nuages » ou « Pluie » pour comparer les rendus. La sélection suit les flèches de navigation entre circuits. Elle ne modifie aucune course.
- En course, la vue 3D et le muret suivent la météo simulée du jeu, interpolée entre deux tours. Les nuages et la pluie se déplacent avec le vent. Après une averse, les reflets du bitume et les projections derrière les voitures diminuent à mesure que la piste sèche. Sans WebGL, le jeu repasse en vue animée 2D.
- Les cartes utilisent des aperçus WebP calculés avec la même scène et la même caméra que la vue interactive. Cela évite de créer un contexte WebGL pour chaque carte. La galerie reste consultable sans accélération graphique.
- Les trois affiches d’origine, fournies par le propriétaire du site, se trouvent dans `assets/modes/`. Les PNG de 1 672 × 941 pixels sont conservés sans recadrage.
- Le moteur [Three.js 0.160.0](assets/vendor/three.LICENSE) et ses modules sont servis depuis `assets/vendor/`. Le chargeur GLB inclut [Meshoptimizer](assets/vendor/meshoptimizer.LICENSE). Les monoplaces du garage gardent leurs modèles dédiés. Des versions miniatures légères sont utilisées pour afficher le peloton.

## Pilotes et monoplaces
- Les 25 portraits de `assets/grid/` sont des rendus de bustes stylisés. Depuis la racine avec le serveur local lancé, `node scripts/render-drivers.cjs` les reconstruit à partir de `scripts/driver-models.js`. Les photos d’archives proviennent de Wikimedia Commons. Les crédits et les licences figurent en pied de page, dans `data/portraits.json` et, pour les copies locales, dans [assets/portraits/credits.json](assets/portraits/credits.json).
- Les photos de course de `assets/photos/` proviennent de Wikimedia Commons et sont sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr). Les miniatures de Lukas Raich, Liauzh, Gzzz, Steffen Prößdorf et Jason Puddephatt sont recadrées à l’affichage. Les liens vers chaque original sont dans `js/hub.js` et dans « Crédits et licences » en pied de page.
- La police Archivo est hébergée localement sous [licence OFL](assets/hub/Archivo-OFL.txt). Les drapeaux proviennent de [flag-icons](https://github.com/lipis/flag-icons) sous [licence MIT](assets/flags/LICENSE).
- **Monoplaces 3D** : il s'agit du modèle « F1 2026 concept polygon model » (`assets/f1-2026.glb`), affiché avec Three.js.
  Ferrari (SF-26), McLaren (MCL40), Aston Martin (AM26), Racing Bulls, Red Bull (RB22), Williams, Alpine, Audi (R26), Cadillac (MAC-26) et Mercedes (W17) ont leur propre modèle (`assets/f1/*.glb`, correspondance `F1_MODEL` dans `js/car3d.js`), chargé à la demande, avec sa livrée d'origine. Les décalcomanies (sponsors, numéros) et l'habitacle ont été retirés à la conversion ; même repère et mêmes essieux que le modèle générique, donc l'atelier R&D fonctionne à l'identique. Vérifiez la licence de chaque modèle avant diffusion.
  - **Conversion** : le fichier USDZ d'origine (1,16 million de triangles) a été converti en GLB, puis segmenté en zones de livrée (carrosserie, couleur secondaire, dessous de caisse, carbone, pneus, jantes).
  - **Allègement** : le modèle a été simplifié à environ 530 000 triangles et compressé avec meshopt (1,4 Mo).
  - **Peinture** : chaque écurie reçoit sa **livrée 2026** (couleurs, dégradés, découpes et filets d'après l'affiche officielle des monoplaces, sans les logos de sponsors). Ce sont les fonctions `LIVERY3D` de `js/visuals.js`, qui colorent chaque sommet selon sa position sur la voiture (avant/arrière, hauteur, côté).
  - La section **La grille** de l’accueil, les fiches écuries et le garage permettent de faire pivoter la monoplace à la souris ou au doigt. La galerie `#/ecuries` affiche les vues de profil générées par le moteur 3D. Ces modèles se chargent à l’approche de l’écran. Haas utilise le modèle commun avec sa propre livrée.
  - Sur les fiches, dans les classements et dans le comparateur, les numéros reprennent les tracés de `js/numbers.js` et `js/numbers-teams.js` avec l’écurie du pilote.
  - **Repli** : si WebGL est indisponible, des illustrations vectorielles prennent le relais.
  - ⚠️ Vérifiez la licence du modèle sur sa page d'origine. Si c'est une licence Creative Commons BY, ajoutez le crédit de l'auteur dans le pied de page.
## Saisons multiples (2026 → 2027)
- `js/season2027.js` contient le **calendrier officiel 2027** : 24 GP et 10 Sprints. Le Portugal et la Turquie reviennent, la Turquie étant encore « à confirmer ». Il contient aussi la grille provisoire, où les baquets non officialisés sont marqués « à confirmer ». Les horaires sont estimés.
- Tant que 2026 se dispute :
  - la page d'accueil présente la saison 2027 ;
  - le calendrier 2027 est consultable (sélecteur 2026/2027 sur la page Calendrier) ;
  - les paris **Champion 2027** sont déjà ouverts (onglet Paris → Saison).
- Dès que le dernier GP 2026 est passé, le site **bascule automatiquement** sur 2027 : les paris ouvrent sur Bahreïn, une prime de nouvelle saison de 500 jetons est offerte et le champion 2026 est rappelé.
- Les cotes d'avant-saison partent de la hiérarchie 2026 (points par voiture et par course, régressés vers la moyenne). Elles intègrent aussi une incertitude par écurie qui diminue au fil des courses.
- Dès que l'API publie les horaires et la grille officiels 2027, ils remplacent automatiquement les données intégrées.
- Les paris d'une saison sont réglés avec les données de cette saison, même après la bascule.
- Pour préparer 2028 : copiez `season2027.js` en `season2028.js`, mettez à jour les tableaux et ajoutez la balise `<script>` dans `index.html`.

## Publier gratuitement

### Option A : GitHub Pages (recommandée, active la mise à jour hebdo)
1. Créez un compte sur github.com, puis un dépôt public (par exemple `pitwall`).
2. Envoyez-y tout le contenu de ce dossier (bouton « Add file » puis « Upload files »). Le dossier `.github` doit bien être inclus ; avec l'interface web, glissez-déposez le dossier entier.
3. Allez dans **Settings → Pages**, choisissez **Deploy from a branch**, puis `main` et `/ (root)`, et enregistrez.
4. Au bout d'une minute, le site est en ligne sur `https://VOTRE-PSEUDO.github.io/pitwall/`.
5. Allez dans **Actions**, activez les workflows, puis lancez une première fois **« Mise à jour hebdomadaire des données F1 »** avec *Run workflow*.

### Option B : Netlify / Cloudflare Pages
Glissez-déposez le dossier sur [app.netlify.com/drop](https://app.netlify.com/drop) et c'est en ligne. Le site lit l'API live directement : la GitHub Action n'est qu'un filet de sécurité.

## Comment se fait l'actualisation
Les données sont actualisées sur deux niveaux :

1. **Temps réel.** À chaque visite, le navigateur interroge l'API live, avec un cache de 20 minutes. Le site couvre :
   - le calendrier ;
   - les résultats, les qualifications et les sprints ;
   - les classements pilotes et constructeurs ;
   - la météo (Open-Meteo) ;
   - les cotes et le règlement des paris.
2. **Automatisation GitHub** (`.github/workflows/update-data.yml`). Elle régénère `data/seasons/<année>.json` pour les saisons précédente, en cours et suivante, ainsi que `data/snapshot.json` et `data/meta.json`. Elle passe :
   - le samedi soir, pour les qualifs et le sprint ;
   - le dimanche, toutes les 6 heures, pour la course ;
   - le lundi, pour les classements officiels ;
   - le mercredi, pour les pénalités et les corrections.

   Elle ne commite que si les données ont changé. Le lundi, elle commite quand même, ce qui sert de battement hebdomadaire : GitHub désactive une tâche planifiée après 60 jours sans activité, et ce commit l'en empêche pendant l'intersaison.
3. **Ordre de repli.** Si l'API est en panne, chaque saison retombe sur son fichier hebdomadaire. En dernier recours, le site utilise le calendrier et la grille intégrés (`js/fallback.js`, `js/season2027.js`).

Le pied de page indique la source utilisée et la date de la dernière vérification automatique. Pour forcer une mise à jour, va dans **Actions**, puis « Mise à jour des données F1 », puis *Run workflow*.

## Tester en local

Depuis la racine du dépôt, lancez le serveur puis ouvrez [Pitwall](http://localhost:3000/).

```bash
python3 -m http.server 3000
```

Pour exécuter les tests facultatifs, ouvrez un deuxième terminal à la racine du dépôt avec Node.js et npm.

```bash
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node scripts/test-hub.cjs
node scripts/test-activity.cjs
node scripts/test-tracks.cjs
node scripts/test-incidents.cjs
node scripts/test-lighting.cjs
node scripts/test-arcade.cjs
node scripts/test-manager.cjs
node scripts/test-career.cjs
```

### Vérifier les abandons en 3D

Ouvrez [la scène d’essai](scripts/incidents.html) depuis le serveur local. Choisissez un circuit et un motif, puis **Rejouer l’arrêt**. L’essai utilise deux voitures fictives et la même carte 3D que la course. La maquette ne lit ni ne modifie les sauvegardes. Les réglages de météo et de signalisation y sont indépendants pour reproduire des cas précis.

- **Moteur** produit de la fumée au capot. **Moteur (surchauffe)** ajoute une lueur orange.
- **Freins** allume les disques et produit de la fumée aux roues. Le motif générique « Surchauffe » utilise cette même représentation.
- **Accident** fait pivoter la monoplace, détache l’aileron avant et laisse des débris.
- **Crevaison** et **Suspension** inclinent la roue avant. Les crevaisons réparables du jeu continuent à déclencher un passage aux stands. Ces deux motifs d’abandon sont disponibles dans l’essai.
- **Hydraulique**, **Électronique** et **Panne sèche** activent le clignotant arrière. En mouvement réduit, le signal reste fixe.

Touchez ou survolez le repère AB pour vérifier le pilote, l’écurie, le tour et le motif. Essayez les panneaux jaunes, verts, SC et VSC. En course, seuls les événements de la simulation commandent les neutralisations. La position de l’arrêt est interpolée car le moteur fournit le tour et la cause, sans coordonnées exactes. Les voitures restent en place jusqu’à la fermeture de la vue. Les panneaux 150, 100 et 50 matérialisent des distances approximatives sur les miniatures.

Le test des circuits lance une course à Sakhir et une à Spa, puis essaie le muret sans WebGL. Pour tester uniquement les commandes, lancez `PITWALL_CONTROLS_ONLY=1 node scripts/test-tracks.cjs`. Le test d’éclairage compare les pixels des 28 maquettes pendant les transitions entre temps clair, nuages, asphalte mouillé et pluie. Il vérifie aussi l’allumage progressif des cinq paires de feux.

Avec Node.js 22.15 ou plus récent, `node scripts/test-parts.mjs` vérifie les 390 géométries sans navigateur. Il contrôle les coordonnées, les indices des triangles, la différence de forme entre niveaux et le retour en position après une vue éclatée.

Le test `node scripts/test-atelier.cjs` vérifie la Mercedes, les réglages et les marquages avec et sans WebGL. Le test `node scripts/test-studio.cjs` couvre les caméras, le muret et les contrats sur un profil temporaire. Le test Arcade vérifie les raccourcis, le garage, le circuit d’accueil et le changement de niveau sur des profils locaux avec et sans WebGL. Pour régénérer les six vues de chaque pièce avec Playwright, lancez `node scripts/render-parts.cjs`. La commande accepte aussi des identifiants tels que `node scripts/render-parts.cjs fw_main turbo`.

Le test des circuits vérifie les 24 cartes du calendrier, les 28 géométries, les projecteurs et le sélecteur météo. Deux courses locales à Sakhir et à Spa passent du sec à la pluie puis à la piste humide. Un essai sans WebGL vérifie le retour à la vue 2D. Pour mettre à jour les aperçus après une modification de la géométrie ou de l’éclairage, exécutez `node scripts/render-tracks.cjs` avec le serveur en marche. Ajoutez un ou plusieurs identifiants pour limiter le travail, par exemple `node scripts/render-tracks.cjs spa monaco`.

Si Chromium est déjà installé, vous pouvez définir `CHROMIUM_PATH` au lieu de télécharger le navigateur. La variable `PITWALL_URL` permet de changer l’adresse du serveur. Le test du site fixe la date pendant l’intersaison 2026–2027, charge les archives locales, bloque les requêtes externes et vérifie les parcours sur trois largeurs d’écran. Aucun test ne crée de compte ni de message en production.

## Structure
| Fichier | Rôle |
|---|---|
| `js/hub.js` | Navigation, recherche, pages F1, favoris et quiz |
| `js/atlas.js` | Fiches des circuits et dialogue de navigation |
| `js/diorama.js`, `js/trackview.js` | Géométrie, décors, caméra et rendu des courses |
| `js/atmosphere.js` | Table, éclairage, nuages, pluie, reflets et projections d’eau |
| `css/paddock.css` | Menus, cartes, sous-menus et commandes des maquettes |
| `css/hub.css` | Identité visuelle, grilles et navigation mobile |
| `scripts/test-hub.cjs` | Parcours de régression dans Chromium avec Playwright |
| `js/season2027.js` | Calendrier et grille 2027 intégrés |
| `js/arcade.js`, `css/arcade.css` | Raccourcis, garage et bilan repliable |
| `js/components.js`, `js/parts/`, `js/lab.js`, `js/workshop.js` | Géométrie, comparateur et rendu 3D de la R&D |
| `js/car3d.js` | Rendu 3D des monoplaces (Three.js, modèle GLB) |
| `assets/f1-2026.glb` | Modèle 3D de la monoplace |
| `assets/f1/*.glb` | Monoplaces dédiées (toutes les écuries sauf Haas) avec leur livrée d'origine |
| `js/visuals.js` | Monoplaces SVG (livrées) et portraits des pilotes |
| `js/social.js` | Système d'amis (Supabase) |
| `js/config.js` | Configuration Supabase (URL + clé anon) |
| `supabase/schema.sql` | Tables et règles de sécurité du système d'amis |
| `js/manager.js` | Mode manager : marché, R&D, circuits, moteur de course, ligues |
| `supabase/migration-manager.sql` | Colonnes du classement des ligues |
| `js/data.js` | Appels API, cache, normalisation, couleurs des écuries, drapeaux |
| `js/model.js` | Simulation Monte-Carlo, conversion probabilité → cote |
| `js/markets.js` | Définition des marchés et règles de règlement |
| `js/store.js` | Portefeuille, paris, succès (localStorage) |
| `js/app.js` | Interface : pages, ticket, graphiques, animations |
| `js/wec.js` | Championnat WEC : calendrier, plateau Hypercar, lecture des résultats (`data/wec/<année>.json`) |
| `js/circuits.js` | Tracés réels des circuits (données f1-circuits, licence MIT) |
| `js/racemap.js` | Course manager en vue 2D : tracé du circuit et un point par voiture (canvas) |

Pour ajuster le modèle : `TEAM_PRIOR` (niveau supposé des écuries en début de saison) se trouve dans `data.js`, et les exposants et l'effet de la grille dans `model.js`. La marge du « bookmaker » se règle par marché dans `markets.js` (`margin`).

## Championnat WEC (endurance)

Un sélecteur en haut de l'accueil bascule tout le site entre la **Formule 1** et le **WEC**. Le moteur de cotes, le ticket, les combinés, le tiercé et le règlement automatique sont les mêmes ; en WEC on parie sur une **voiture Hypercar** (son équipage) au lieu d'un pilote.

- **Marchés** : vainqueur, podium, top 6, top 10, meilleur tour, abandon, Hyperpole, constructeur vainqueur, doublé, duels entre voitures, nombre d'Hypercars classées, écart du vainqueur (10, 30, 60 s), marque victorieuse en LMGT3, titres pilotes et constructeurs.
- **Barème** : points doublés au Mans, ×1,5 au Qatar et à Bahreïn, +1 point pour la pole ; le titre constructeurs compte la meilleure voiture de chaque marque.
- **Données** : le WEC n'a pas d'API publique gratuite. Le calendrier 2027 et le plateau (provisoire tant que la liste officielle des engagés n'est pas publiée) sont dans `js/wec.js`.
- **Résultats** : après chaque course, complétez `data/wec/2027.json` (le format est décrit dans le fichier). Les paris se règlent alors automatiquement à la prochaine visite. Exemple :

```json
"rounds": { "1": { "hypercar": ["8", "51", "7"], "dnf": ["12"], "pole": "50", "fastest": "8", "margin": 12.4, "lmgt3": "bmw" } }
```

- Les jetons, les succès et le classement entre amis sont communs aux deux championnats. Le mode manager reste basé sur la F1.
- **Prototypes 3D** : `assets/wec/*.glb` (Ferrari 499P, Cadillac V-Series.R, Peugeot 9X8, BMW M Hybrid V8, Toyota GR010 Hybrid, Aston Martin Valkyrie, Genesis GMR-001, Porsche 963), convertis depuis les modèles fournis, sans leurs textures (donc sans livrée d'origine ni sponsor) et peints aux couleurs du constructeur. Les constructeurs sans modèle (McLaren, Ford) utilisent la Porsche 963 à leurs couleurs. Correspondance dans `WEC_MODEL` (`js/car3d.js`). Vérifiez la licence de chaque modèle avant diffusion.
- Les pictogrammes du sélecteur sont des dessins originaux, pas les logos officiels (marques déposées).

## Avertissement
Ce jeu est gratuit, sans argent réel ni gain matériel. C'est un site de fans non officiel, sans lien avec la Formula One Group, la FIA ou les écuries.

### Mes ligues : pronostics podium entre amis

L'onglet **Mes ligues** (à côté de Paris) permet de créer une ligue privée (code d'invitation unique `PIT-XXXX`, lien de partage)
ou d'en rejoindre une avec un code. Chaque week-end, chaque joueur pronostique le **podium des qualifications et de la course** ;
ses pronostics valent pour toutes ses ligues et se verrouillent au début de chaque session.

- Points de ligue uniquement (aucune monnaie du jeu) : course 25 / 18 / 15 pour la bonne marche, +5 pour un pilote sur le podium
  à une autre marche, +15 pour le podium parfait ; qualifications 10 / 8 / 6, +3, +5. Barème dans `PODIUM` (`js/app.js`).
- Classement de la ligue : total de la saison, points du dernier GP, et comparaison des pronostics de chacun une fois la session verrouillée.
- Sans base de données, les pronostics restent sur l'appareil (localStorage `pitwall:podium`).

Activation (une seule fois, dans Supabase → SQL Editor → New query → Run), dans cet ordre :
1. `supabase/migration-bet-leagues.sql` (ligues et codes d'invitation) ;
2. `supabase/migration-podium.sql` (pronostics). Le serveur horodate chaque pronostic, refuse toute modification après le début
   de la session, et ne montre les pronostics des autres qu'aux membres d'une même ligue, une fois la session commencée.
   Le site ne compte pas un pronostic modifié après l'heure officielle de la session.

### Grand Prix Hebdomadaire (F1 Manager en ligne)

Onglet **GP Hebdo** du QG, en parallèle de la campagne et avec le même garage (pilote, châssis, R&D, livrée sponsor).
- Chaque semaine (lundi 00 h 00 → dimanche 23 h 59, heure de Paris), un seul Grand Prix pour tout le monde : la semaine ISO sert de graine
  (`weeklyEvent` dans `js/manager.js`) pour le circuit, la météo tour par tour, les managers IA (tirés de tables fixes) et les dilemmes radio.
  Bandeau avec le Grand Prix, la météo prévue et le compte à rebours de clôture.
- 2 tentatives par semaine ; la course se joue comme en campagne (muret, arrêts, radio). Le temps total de course est enregistré au
  millième (ex. `1 h 25 m 14,382 s`) avec la position et la configuration ; abandon ou règle des 2 composés non respectée = DNF / non classé.
  Seul le meilleur temps compte.
- Ne consomme pas les courses gratuites de la campagne ; les contrats sponsors sont en pause ; petit bonus d'XP de participation.
- Classement général et filtre par ligue privée (ligues de « Mes ligues ») avec les écarts au leader.
- Récompenses : +50 PC au premier chrono de la semaine ; à la clôture, prime selon le rang (1er 600, 2e 450, 3e 350, top 10 200,
  top 25 % 120, classé 60) et trophée pour un top 10, versés à la visite suivante du F1 Manager.
- Sauvegarde : `manager.weeklyGP` = { weekId, attemptsUsed, bestTime, bestPosition, bestConfig, rewardClaimed, firstPrime },
  `manager.weeklyPast` (semaine en attente de prime) et `manager.trophies`. Les anciennes sauvegardes ne sont pas modifiées.

Activation du classement : exécuter une fois `supabase/migration-weekly.sql` dans Supabase (SQL Editor → New query → Run).
Le serveur compte les tentatives, n'accepte que la semaine en cours et garde le meilleur temps.


## Paddock Wire (actualité F1 et moteur d'impact)

Page `#/paddock`, accessible par le bouton « Paddock Wire » de l'en-tête et par le bloc de l'accueil.

- **Relevé toutes les 30 min** : `.github/workflows/news.yml` reste actif ~5 h 40 et lance `scripts/update-news.mjs` toutes les 30 min, puis se relance lui-même (le planificateur de GitHub, peu fiable pour les tâches fréquentes, ne sert que de filet de sécurité toutes les heures). Lancement manuel (Actions → Paddock Wire → Run workflow) pour relever tout de suite.
- **Sources** : flux RSS francophones (Motorsport.com, Nextgen-Auto, F1i, AutoHebdo) ; Motorsport.com en anglais seulement en secours. Seuls le titre, un extrait court et le lien vers l'article sont repris.
- **Analyse** (`scripts/news-analyze.mjs`, règles par mots-clés FR/EN) : écuries, motoristes et pilotes cités, sujet (moteur, aéro, fiabilité, pilote, règlement, météo) et tonalité → catégorie `TECHNIQUE | PADDOCK | RÈGLEMENT | MÉTÉO` et `impact { targetType, targetIds, managerModifiers { powerUnit, aero, reliability }, bettingOddsMultiplier, impactLabel }`. Transferts, contrats et rumeurs n'ont pas d'impact.
- **Effets** (`js/news.js`) : moteur → vitesse de pointe, aéro → appui, fiabilité → risque de casse, pour l'écurie visée dans les courses de campagne F1 Manager ; cotes des pilotes et écuries visés multipliées dans les Paris (inversé pour le marché « Abandon »). Plein effet 48 h, puis dégressif jusqu'à 7 jours ; une même info reprise par plusieurs médias ne compte qu'une fois. Le GP Hebdomadaire n'est pas affecté (même course pour tous).
- **Synchro** : le site recharge `data/news.json` dès qu'un relevé est attendu ; le bouton « Forcer la synchro » le recharge immédiatement et réapplique les impacts.

## F1 Manager : télémétrie de course (carburant, ERS, températures)

Écran de course en plein écran (API Fullscreen si le navigateur l'accepte, sinon toute la fenêtre), avec une fine barre supérieure.

- **Grille** : charge de carburant choisie avant les feux (Sous-chargé 95 % de la consommation standard, Standard 102 %, Surchargé 106 %). Le poids coûte 3 s par tour réservoir plein (`FUEL_W`).
- **Mélange** Économie / Standard / Attaque (consommation ×0,88 / ×1 / ×1,1, rythme +0,3 / 0 / −0,28 s). Jauge en kg et marge en tours (`fuelDelta`). Réservoir vide : mode dégradé (+14 s par tour), puis panne sèche.
- **ERS** Recharge / Équilibré / Dépassement / Tour de qualif : batterie 0–100 %, le déploiement donne du rythme et un bonus en duel ; sans charge, plus d'effet.
- **Températures** : pneus (fenêtre 90–105 °C ; au-delà usure et chrono dégradés) et moteur (critique au-delà de 115 °C : perte de puissance, puis risque de casse qui grandit avec la durée). Elles montent avec les modes agressifs et l'air sale (moins d'1 s derrière une voiture).
- **Consignes** : Tenter un dépassement (écart < 1,0 s ; batterie −18 %, chauffe, risque de blocage si la batterie ou les pneus ne sont pas prêts), Défendre la position, Air propre / Refroidir.
- **IA** : chaque voiture gère aussi son carburant, sa batterie et ses températures. Tous les débits sont ramenés à la longueur de la course (÷ K) comme le reste du moteur.
- **Classement** : écarts au leader ou intervalles, interpolés toutes les 250 ms ; nombre d'arrêts de chaque voiture.
- **Radio du pilote** : messages tirés de l'état réel de la voiture (surchauffe, batterie vide, carburant, issue d'une attaque ou d'une défense), dans un encart aux couleurs de l'écurie.

## Pictogrammes

Les emojis du site sont remplacés à l'affichage par un jeu d'icônes vectorielles originales (`js/icons.js` : trait 1,7 px sur une grille de 24, couleur héritée du texte, teintes sémantiques pour alerte, validation, médailles, météo…). Dans le code, les emojis servent de noms lisibles ; un `MutationObserver` les convertit partout (pages, fenêtres, messages, fil de course). `F1.icon(nom)` renvoie directement une icône.

## F1 Manager : plateau fictif de 22 voitures

11 écuries aux noms dérivés (Red Bul Racing, Scuderia Ferari, MacLaren, Mercedez, Astin Martin, Alpinne, Wiliams, Audii, Haass, Racing Buls, Cadilac) et 22 pilotes aux noms dérivés (`GRID` dans `js/manager.js`). Chaque pilote garde le talent, l'âge et la forme de son modèle réel. En course : le joueur + 21 pilotes IA (celui que le joueur emploie n'est pas dupliqué) ; la note des pilotes IA est ramenée à la fourchette de la ligue, hiérarchie conservée. Deux réservistes (Yuki Tsunodda, Rafael Camarra) restent au marché pour les anciennes sauvegardes. Les photos des pilotes sont conservées.

## F1 Manager : poste de pilotage, télémétrie live, météo vivante

- Panneau de gestion façon volant F1 : rampe de LED (régime), jauges à segments, touches à témoin, bouton BOX façon limiteur.
- Télémétrie live (bouton « Télémétrie » en haut à gauche de la carte) : vitesse tirée du profil de courbure du tracé (freinage / accélération lissés), rapport, régime, accélérateur / frein, état ERS, DRS, trace de vitesse.
- Gestion automatique choisie sur la grille (ERS, mélange, refroidissement, rythme pneus, arrêts) ; toucher une commande rend la main.
- Météo : température de l'air et de la piste qui dérivent pendant la course, nuages de passage (ombre sur la piste, la piste refroidit), vent ; ils agissent sur les températures moteur et pneus. Sur la carte : soleil (lune pour les courses de nuit), nuages qui défilent avec le vent, pluie inclinée par le vent.

## Équipe, coéquipier, succès et profil

- **F1 Manager · Équipe** : le choix du châssis devient le choix de l'équipe (stats, livrée, pilotes officiels, modificateurs Paddock Wire du moment).
- **F1 Manager · Transferts** : recrutement d'un coéquipier en PitCoins ; prix et cote de performance suivent l'actualité Paddock Wire (`newsForm`, `mateValue`). Le coéquipier court la seconde voiture de l'équipe (22 voitures au total) et rapporte la moitié du barème de PitCoins selon sa position.
- **F1 Manager · Ligues** : classement détaillé des managers (équipe, coéquipier, victoires, podiums, meilleure position, courses, points au barème F1). Nécessite `supabase/migration-profile-v2.sql`.
- **Mes ligues (Paris)** : liste épurée des ligues ; le classement complet et les pronostics s'ouvrent avec « Voir le classement de la ligue ».
- **Succès** : onglet dédié (à la place d'Amis, toujours accessible depuis l'en-tête), 39 succès sur tout le site avec progression, récompense en jetons à réclamer.
- **Profil** (`#/profil`, clic sur l'avatar) : tableau de bord F1 Manager et Paris, activité récente, succès à la une, galerie d'avatars (`assets/avatars/`).

## F1 Manager : soufflerie en temps réel, Passe de saison, rotation des sponsors

- **Soufflerie (R&D)** : chaque développement, même au plein tarif, est fabriqué en soufflerie : Mk I immédiat, Mk II 15 à 30 min (selon la pièce), Mk III 4 h, Mk IV 5 h, Mk V 6 h.
  - L'heure de fin est enregistrée : le chrono continue même site fermé.
  - Un emplacement de fabrication ; un deuxième se débloque pour 1 500 PitCoins.
  - La carte « Soufflerie en cours » affiche la barre de progression et le compte à rebours (05h 42m 10s), puis le bouton « Installer la pièce ». C'est à l'installation que le pari soufflerie est tranché.
  - « Terminer maintenant » coûte des jetons (1 jeton par minute restante, 10 au minimum).
- **Passe de saison** (onglet « Passe ») : 24 paliers de 125 XP. Une course de campagne rapporte +100 XP, une tentative au GP Hebdo +150 XP. Récompenses :
  - coffres de PitCoins (25, 60 ou 150 PC) ;
  - jetons de tentative aux paliers 6, 12 et 18 (une 3ᵉ tentative au GP Hebdo, une fois par semaine) ;
  - livrées spéciales aux paliers 8, 16 et 24 : Carbone Nu, Nuit / Néon, Championne Or & Blanc.
  
  Les livrées s'équipent dans le Garage, et les logos des sponsors restent par-dessus. Une fois les 24 paliers réclamés, « Commencer la saison suivante » ajoute un badge « Saison N complétée » au profil.
- **Sponsors** : un contrat terminé (réussi ou raté) bloque ce sponsor pendant 9 courses, en principal comme en secondaire. Pour que la rotation reste possible, le catalogue passe de 10 à 14 partenaires (Brûlerie Lumen, Rivio, Stratos Énergie, Meridian Bank). Les objectifs et les primes de Garage Dumas, Valcourt, Orbital, Synapse et TORQ ont été rééquilibrés.

## Numéros des pilotes dans le dessin de chaque écurie

- `js/numbers.js` contient les tracés vectoriels des 22 numéros officiels 2026 (fichiers fournis). Ils sont coloriés à la volée.
- Ils sont affichés dans les classements, les marchés de paris, les cartes favoris de l'accueil, la voiture vue de profil, les photos du F1 Manager (pilotes, transferts, QG), la tour de classement et la radio en course.
- Numéro du joueur (F1 Manager) : en rejoignant une écurie, on choisit son numéro de 1 à 99. Il n'est pas possible de prendre le numéro d'un autre pilote de la grille. On peut le changer depuis l'onglet Équipe.
  - Aperçu en direct dans la typographie de l'écurie : un numéro quelconque n'a pas de dessin officiel, donc il est composé avec une police Google Fonts proche du style de chaque écurie (chargée à la demande).
  - Le numéro choisi est peint sur la monoplace, affiché en course (tour, radio) et sur le profil.

## F1 Manager : grille sans doublon, économie des pilotes, coffres mystères

- **Un seul bouton de course** : celui du bandeau en haut du QG. Le bouton du panneau « Grille de départ » et celui du débrief ont été retirés.
- **Rail** :
  - ordre QG → Équipe → Pilotes → Transferts → Muret → R&D → Garage → Sponsors → GP Hebdo → Ligues → Passe ;
  - compteurs : objectifs du jour à récupérer, pièces prêtes en soufflerie, paliers du Passe, contrats sponsors terminés pas encore vus, prime du GP Hebdo.
- **Grille IA** (`aiLineup` dans `js/manager.js`) : 2 baquets par écurie. L'écurie du joueur ne garde que les places laissées libres par le joueur et son coéquipier. Les pilotes recrutés quittent le plateau, et les baquets vides sont comblés par les pilotes évincés, puis par les réservistes. Ni doublon, ni plus de 2 voitures par écurie (campagne et GP Hebdo).
- **Coéquipier** : aucune XP. Sa note et son prix ne dépendent que de sa cote de base et de l'actualité Paddock Wire.
- **Prix des pilotes** (`PRICE_PTS`) : environ ×2,3 à ×3. Pour les sauvegardes existantes, la revente des pilotes achetés avant la hausse reste calée sur l'ancien barème (facteur `k`), donc pas de plus-value gratuite.
- **Passe de saison** :
  - coffres Standard (15–40 PC), Avancé (40–90 PC) et Prestige (110–200 PC) ;
  - contenu tiré à l'ouverture, avec une animation d'ouverture ;
  - nouveau rendu 3D isométrique graphite.

## F1 Manager : marché dynamique sans perte, accès par ligue, QG compacté

- **Prix des pilotes** (titulaire et coéquipier) : valeur du jour × effet de l'actualité Paddock Wire (`driverPrice`, `mateValue`). La revente vaut le prix du jour : une mauvaise actualité fait perdre un peu (10 % du prix d'achat au plus), une bonne fait gagner. Un seul changement de coéquipier par jour.
- **Accès par ligue** (`driverLeagueReq`) : les 3 meilleurs pilotes du marché signent dès la ligue Platine, les 4e à 6e dès Or, les 7e à 10e dès Argent, les autres dès Bronze. Valable pour le titulaire comme pour le coéquipier ; les pilotes déjà sous contrat restent.
- **QG** :
  - « Préparation du week-end » sur toute la largeur, en 3 colonnes (météo | circuit et réglage | stratégie) ;
  - le journal de course affiche les 5 dernières courses.
- **Bonus** (« Pilote +24 % », « Pneus +36 % »…) : une infobulle explique l'effet concret en course.
- « Passe » devient « Pass ».
- **Pari soufflerie** : un seul pari toutes les 2 heures (`TUNNEL_BET_CD`). Le bouton affiche le temps restant.

## Numéros dans la typographie de l'écurie où court le pilote

- `js/numbers-teams.js` contient les 22 numéros 2026 redessinés dans le style de 10 écuries (fichiers fournis), et les jeux de chiffres 0–8 quand ils se découpent proprement : Alpine, Astin Martin, Cadilac, Haass, MacLaren, Wiliams, Racing Buls.
- Ordre de priorité (`F1.num.glyph`) :
  1. numéro officiel du pilote dans son écurie réelle ;
  2. numéro redessiné dans l'écurie où il court (pilote transféré en F1 Manager, pilote du joueur, coéquipier) ;
  3. numéro composé chiffre à chiffre (numéro choisi par le joueur) ;
  4. police de remplacement (chiffre 9, ou Ferrari, Red Bull, Mercedes et Audi pour un numéro hors grille).

## F1 Manager : rééquilibrage de la progression

- **Gains de course +50 %** (`PC_TABLE`).
- **Coffres du Pass** réduits : Standard 8–22, Avancé 22–48, Prestige 55–105 PC.
- **Un Pass par mois** : une fois les 24 paliers réclamés, le suivant ouvre le 1er du mois suivant.
- **Sponsors** : primes de signature et d'objectif divisées par 2, pénalités ×0,6.
- **Changement d'écurie** : chaque pièce de R&D garde la moitié de ses niveaux (arrondi inférieur). Le départ rapporte 70 % du prix de l'écurie.
- **QG** : suggestion de pilote dans le panneau « Pilote » (« Il vous manque X PC pour Y (+N de note) », pilote recrutable tout de suite, ou ligue requise).
- **Saison mensuelle** (`seasonRoll`) :
  - au changement de mois, prime selon la ligue de fin de mois (`SEASON_PRIZE`, 150 à 2 200 PC) ;
  - puis les LP repartent à 60 % ;
  - un bilan s'affiche une fois ; l'historique est dans l'onglet Ligues.
- **Sponsors** : un contrat court toujours jusqu'à son échéance, même si l'objectif est rempli avant. La prime est versée à la fin, ce qui ralentit la cadence des signatures.

## Photo de profil importée

- Dans le profil, la tuile « Ma photo » ouvre le sélecteur de fichier. L'image est recadrée en carré au centre et compressée en JPEG dans le navigateur : 256 px pour l'affichage, environ 25 Ko, gardée sur l'appareil ; 128 px pour le serveur, environ 8 Ko.
- Pour que les autres joueurs la voient (classements, ligues), exécuter `supabase/migration-avatar-upload.sql`. Sans la migration, la photo reste locale et la synchronisation continue normalement.

## Paddock Wire : refonte

- **Bandeau du haut** conservé, avec en dessous un fil « En direct » qui défile (les 14 dernières dépêches ; il s'arrête au survol).
- **Alerte « Breaking »** pleine largeur pour la dépêche la plus importante des dernières 72 h (`pwScore`). Le score tient compte de l'impact sur le jeu, des mots-clés forts (transfert, sanction, départ, contrat…), de la fraîcheur et des pilotes cités. Visuel : couleur de l'écurie, découpe en diagonale, photo de l'article ou portrait du pilote, numéro du pilote en filigrane.
- **« À la une »** : les 3 dépêches suivantes, en cartes illustrées.
- **Fil chronologique** groupé par jour :
  - recherche plein texte ;
  - filtres par catégorie et par écurie ;
  - badge « Nouveau » pour les dépêches arrivées depuis la visite précédente ;
  - étiquettes pilotes (avec leur numéro) et écuries détectées.
- `scripts/update-news.mjs` relève maintenant l'image de chaque article (`<enclosure>`, `<media:content>` ou première `<img>`), dans le champ `image`.

## Mes ligues : refonte

- **Tableau de bord de la saison** :
  - points de ligue, dernier et meilleur GP, % de pilotes à la bonne marche, % de pilotes montés sur le podium, podiums parfaits ;
  - meilleur classement parmi ses ligues ;
  - graphique des points par Grand Prix.

  Calculé avec les pronostics enregistrés sur le serveur, ou sur cet appareil.
- **Pronostics** affichés en podium (P2 · P1 · P3).
- **« Mes 5 derniers Grands Prix »** : pronostic de qualifications et de course face au résultat officiel (vert : bonne marche, jaune : sur le podium), points obtenus.
- **Cartes de ligue** : mon rang, mes points, avance ou retard sur le leader, podium de la ligue avec avatars.

## Économie : ligues hautes, coéquipier, R&D

- **Multiplicateurs de gains** : Diamant ×2,4 (au lieu de ×3), Légende ×2,8 (au lieu de ×4).
- **Prime du coéquipier** plafonnée à 45 PC par course (`MATE_PC_CAP`).
- **Coût de la R&D** par niveau (`LV_COST_K`) : Mk I et Mk II inchangés, Mk III ×2, Mk IV ×4, Mk V ×7.
- **Durée des courses** : environ 8 minutes en ×1 (deux fois plus lent qu'avant), avec ×2, ×4 et ×8.
- **Pass de saison progressif** (`passCost`) : 250 XP pour le 1er palier, +19 XP par palier (687 XP pour le 24e), 11 244 XP en tout. Joueur régulier (6 courses/jour) : Pass terminé vers le 18e jour ; occasionnel (3/jour) : environ 22 paliers sur le mois ; assidu (9/jour) : vers le 12e jour.
- **Choix du championnat** : interrupteur compact dans le haut du hero (`seriesTabs`), pictogramme du F1 Manager pour la Formule 1 et Hypercar pour l'Endurance (marquée « bientôt » tant qu'elle est verrouillée).
- **Solde négatif** : une pénalité de sponsor est prélevée en entier, même si le solde de PitCoins passe sous zéro. Tant qu'il est négatif, les achats sont bloqués, et un bandeau au QG ainsi que le solde en rouge le signalent.
- **Lieux emblématiques** (`LANDMARKS`) : sur le tracé du hero, virages peints (Eau Rouge, Maggotts-Becketts, S de Senna, le Strip en néon…), tunnel de Monaco, monuments dessinés (Casino, grande roue de Suzuka, Marina Bay Sands, Sphere, Yas Hotel, taureau du Red Bull Ring, Foro Sol…) et étiquettes des virages célèbres. Positions en fraction du tour depuis la ligne de départ.

## Menu du compte (avatar)

Un clic sur l'avatar en haut à droite ouvre un menu déroulant : Mon profil, Messagerie, Notifications, Circuits, Amis et Paramètres. Une pastille rouge sur l'avatar compte ce qui attend le joueur.

- **Messagerie** (`#/messagerie`) : discussion privée entre amis, rafraîchie toutes les 8 s, accusé « lu ». Nécessite `supabase/migration-messages.sql` (table `messages`, RLS : on n'écrit qu'à un ami accepté, seul le destinataire peut marquer lu).
- **Notifications** (`#/notifications`) : demandes d'ami (accepter / refuser), messages non lus, succès à réclamer, prime du week-end, actions du F1 Manager (R&D prête, Pass, sponsors, GP hebdo), solde PC négatif.
- **Circuits** (`#/circuits`) : les tracés de la saison avec leur décor, lien vers chaque Grand Prix.
- **Paramètres** (`#/parametres`) : pseudo, photo, préférences d'affichage des courses, sauvegarde et réinitialisation.

## Mise à jour automatique

`index.html` embarque son numéro de version (`BUILD`) et lit `version.txt` sans cache au chargement : si la version en ligne est plus récente (page gardée par le navigateur ou le CDN de GitHub Pages), la page se recharge une fois avec `?v=<version>`. À chaque publication, mettre à jour les trois ensemble :

```bash
V=$(date -u +%Y%m%d%H%M) && sed -i -E "s#\?v=[0-9]+\"#?v=$V\"#g; s#var BUILD = '[^']*'#var BUILD = '$V'#" index.html && echo $V > version.txt
```

## Avatar numéro

Dans la galerie de photos du profil, la tuile « Mon numéro » ouvre un atelier : numéro (0 à 99), typographie d'une des 11 écuries et style (Plaque argentée inclinée, Néon, Couleur), couleur du fond et couleur de la plaque (préréglages ou couleur libre). L'encre réelle du numéro est mesurée dans un canvas annexe : la plaque est toujours centrée sur le chiffre, à sa taille, puis l'ensemble est réduit pour tenir dans le cercle de l'avatar. Le rendu est dessiné dans un canvas (`js/numavatar.js`) à partir des tracés de `numbers.js` / `numbers-teams.js` (police de l'écurie pour un numéro sans dessin), puis enregistré comme photo de profil (JPEG 256 px, 128 px pour le profil en ligne). Le dernier réglage est mémorisé dans le navigateur.

## F1 Manager et quartier général

`#/manager` ouvre le QG. Avant de signer les deux premiers contrats, les flèches permettent de parcourir les onze monoplaces. Une fois le pilote et le châssis choisis, le QG affiche la voiture de l’écurie, le Grand Prix à venir, les pilotes, les objectifs et la préparation de course. Sur mobile, le bouton en grille ouvre les onze rubriques.

- `js/teamdesk.js` et `css/teamdesk.css` regroupent les composants du QG classique, les marchés et la navigation. Les prix, les achats, les prévisions et les sauvegardes utilisent les règles existantes du jeu.
- Dans Équipe, Pilotes et Transferts, la recherche, le tri et le filtre « Accessibles » réduisent la liste des contrats. « Comparer » ouvre deux fiches modifiables. Les notes des monoplaces portent sur le modèle de base. Les barres de performances tiennent compte de Paddock Wire.
- Dans la préparation du week-end, déplacez le curseur ou utilisez les flèches du clavier pour lire le risque de pluie et la gomme prévue à chaque tour. Les boutons d’arrêt positionnent le curseur à la fin du relais.
- La caméra interactive se trouve dans `js/car3d.js`. Pour recréer les vues fixes de `assets/showroom/` à partir des modèles du dépôt, lancez le serveur de test et exécutez `node scripts/render-showroom.cjs`. Vous pouvez limiter le rendu à une écurie avec `node scripts/render-showroom.cjs mercedes`.
- `scripts/test-manager.cjs` vérifie les contrats, les marchés, la préparation et les onze rubriques de 320 à 1 440 px. Les essais utilisent un profil temporaire et bloquent les requêtes externes.

## Icônes de la R&D

`js/rdart.js` : un croquis technique par pièce (67), sur une grille 80 × 70 : silhouette au trait 2,2, détails au trait fin atténué, flux d'air en pointillés. Pignons générés à dents réelles (`gear()`), perçages et roulements en couronne (`ring()`). `rdIcon(id)` utilise ce croquis, sinon le pictogramme de la famille (`RD_ICON`).

## Système visuel commun

`css/site.css` (chargé avant `manager.css`) : titres de page dans la voix de l'accueil avec vibreur rouge et blanc, sections à trait incliné, onglets soulignés, tableaux en tour de chronométrage, boutons principaux en plaque inclinée, chips à contour, échelle 12–40 px, graisses 400/500/600, pas de flou ni de dégradé sur les boutons, vibreur sur le pied de page.

## Anneau de ligue

Chaque photo de profil est entourée d'un anneau à la couleur de la ligue du F1 Manager (Bronze, Argent, Or, Platine, Diamant, Légende ; lueur légère pour la Légende) : bouton du compte, menu, profil, amis, classements, ligues de pronostics, GP Hebdo. Sa propre ligue vient de l'appareil ; celle des autres joueurs, de la colonne `league` des profils (`migration-manager.sql`).

## Bandeau du QG, garage et muret (illustrations)

`js/scenes.js` : garage en perspective (plafond à poutre et rampes LED, panneau de l'écurie, sol époxy avec marquage du box, équipements dessinés en détail, mécaniciens en combinaison avec trois postures) ; le niveau de chaque équipement s'affiche en jauge de 5 segments. Muret : auvent aux couleurs de l'écurie, bureau et ingénieur au casque radio à chaque poste (chaise vide si le poste est vacant), allée des stands en décor. Bandeau du QG : panneau de livrée incliné à gauche, scène éclairée à droite avec le numéro en contour derrière la monoplace.

## Carrière (F1 Manager)

La page `#/carriere` s’ouvre sur le recrutement si un contrat manque. Une écurie complète retrouve directement son week-end. Les dix rubriques de `js/careerdesk.js` et `css/career.css` partagent le studio 3D, la préparation et le comparateur du Manager (`js/teamdesk.js`). Sur mobile, le bouton à quatre cases déplie le menu.

- **Contrats**. Comparez les écuries, le titulaire et le coéquipier, filtrez les offres accessibles et vérifiez le solde après signature. En saison 1, le marché compte quatre écuries et sept pilotes. Deux écuries et trois pilotes supplémentaires le rejoignent à chaque saison jusqu’à l’ouverture du plateau complet. Les contrats sont modifiables avant la première course et à la fin de chaque saison.
- **Week-end**. Faites tourner la monoplace, explorez le circuit et consultez la météo tour par tour. Chaque Grand Prix commence par trois questions de la presse en une minute. Les réponses influencent la popularité et la forme. Un tour de qualification détermine ensuite la grille de chacune des trois courses (`RUNS_PER_GP`).
- **Championnat et Duel**. Le classement cumule les points des dix premiers de chaque course. Filtrez les Grands Prix du calendrier 3D par avancement et retrouvez les résultats face au coéquipier. En fin de saison, le palmarès conserve le classement et la nouvelle saison reprend l’écurie et ses développements.
- **Presse**. Les dépêches fictives suivent les déclarations, les qualifications et les résultats. Le journal conserve jusqu’à 80 articles (`career.cal.news`) et signale les nouveautés à la première lecture.
- **Écurie**. Le bureau d’études, le garage, le muret, le bureau aéro et les sponsors utilisent la partie active sélectionnée par `F1.store.setMode()`. La Carrière (`state.career`) garde ses propres contrats, PitCoins, améliorations et courses gratuites. Le GP Hebdo et les ligues en ligne restent propres au mode classique.

`scripts/test-career.cjs` utilise un profil temporaire et bloque les requêtes externes. Il couvre le recrutement, les qualifications, le départ, le passage au débriefing par « Passer » et le retour au week-end. Des résultats de test permettent ensuite de contrôler les filtres et le changement de saison. Les dix rubriques sont vérifiées de 320 à 1 440 px.

## Décor des circuits en course

La carte 2D de course (`js/racemap.js`, option `scene`) affiche sous la piste le décor du circuit de la page d'accueil (`trackSvg`) : paysage (désert, ville, mer, forêt, montagne, nuit), lieux emblématiques peints ou dessinés. Le SVG est recalé sur la transformation du canvas à chaque redimensionnement (`viewBox` calculé depuis l'échelle et le décalage de la piste) ; les étiquettes des lieux sont sur un calque au-dessus des voitures. Valable pour le F1 Manager classique, la Carrière et le GP Hebdo ; masqué en style « 2D épurée ».
