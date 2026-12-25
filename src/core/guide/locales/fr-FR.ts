import type { GuideLocaleBundle } from '../types';

export const GUIDE_FR_FR: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Centre d’aide',
    headerTitle: 'Centre d’aide et guides interactifs',
    headerSubtitle: '{topics} sujets de gestion du studio · {completed}/{total} guides interactifs terminés',
    closeBtn: 'Fermer',
    searchPlaceholder: 'Rechercher un sujet, token, studio...',
    emptySearch: 'Aucun sujet de guide correspondant.',
    walkthroughCompletedTooltip: 'Guide interactif terminé',
    walkthroughAvailableTooltip: 'Guide interactif disponible',
    startWalkthrough: 'Lancer le guide interactif',
    replayWalkthrough: 'Rejouer le guide interactif',
    watchConceptVideo: 'Voir la vidéo explicative',
    whatItDoesHeading: 'À quoi sert ce système ?',
    whyItMattersHeading: 'Pourquoi c’est important',
    stepsHeading: 'Étapes à suivre',
    rulesHeading: 'Règles essentielles',
    mistakesHeading: 'Erreurs fréquentes à éviter',
    relatedTopicsHeading: 'Sujets associés',
    walkthroughBadge: 'Guide interactif · Étape {step}/{total}',
    walkthroughExitTooltip: 'Quitter le guide (Échap)',
    walkthroughOpenTargetPanel: 'Ouvrir le panneau cible',
    walkthroughBack: 'Précédent',
    walkthroughNext: 'Suivant',
    walkthroughFinish: 'Terminer',
    hintGuideBtn: 'Guide',
    hintDismissTooltip: 'Masquer l’astuce',
    windowGuideBtn: 'Guide',
    windowGuideTooltip: 'Ouvrir le guide contextuel de ce panneau',
    objectiveLabel: 'Objectif',
    objectiveOpenGuideAria: 'Ouvrir le guide de l’objectif',
    glossaryExplainerBadge: 'Vidéo explicative 16:9',
    glossaryTakeawaysHeading: 'Points clés pour le studio',
  },
  windowHints: {
    work: 'Enchaînez quelques missions pour constituer votre capital initial, puis passez à des produits IA évolutifs.',
    development: 'Choisissez la portée du projet et un compte IA opérationnel : le pipeline déroule automatiquement les 10 étapes.',
    products: 'Analysez les notes publiques et les plaintes majeures pour planifier des mises à jour et campagnes rentables.',
    ai_agents: 'Suivez ici le quota 5 h, le pool hebdomadaire, le crédit API prépayé et le plafond mensuel : les projets en pause reprennent automatiquement.',
    studio: 'Développez l’espace physique, le studio virtuel, le matériel et l’hébergement à mesure que vos utilisateurs augmentent.',
    academy: 'Combinez votre XP pratique de studio avec 6 laboratoires interactifs et 15 vidéos explicatives.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Démo terminée — 2/2 produits lancés',
    demoCompleteDetail: 'Vous avez créé et lancé deux produits logiciels ! Consultez vos rapports ou ajoutez le jeu complet à votre liste de souhaits Steam.',
    demoCompleteCta: 'Voir produits et rapports',
    activeProduct1Title: 'Développer le produit n°1 : {title}',
    activeProduct2Title: 'Développer et lancer le produit n°2 : {title}',
    activeProductDetail: 'Pilotez la planification, l’UI/UX, l’implémentation, les correctifs QA et la validation jusqu’au lancement.',
    activeProductCta: 'Ouvrir le projet actif',
    firstProductTitle: 'Créer et lancer votre premier site web ou app mobile',
    firstProductDetail: 'Choisissez un concept de site ou d’application mobile, un compte IA et un modèle pour démarrer le produit n°1.',
    firstProductCta: 'Ouvrir les idées produits',
    academyLessonDetail: 'Terminez une leçon sélectionnée de l’Académie pour renforcer vos compétences Design, Technique, Produit, Business ou IA avant le produit n°2.',
    secondProductTitle: 'Créer et lancer votre deuxième site web ou app mobile',
    secondProductDetail: 'Mettez à profit l’expérience du produit n°1 pour lancer le second produit et terminer la démo.',
  },
  academyNav: {
    tabHub: '5 académies d’apprentissage',
    tabSkills: 'Profil de compétences & XP',
    tabLabs: 'Laboratoires interactifs (6)',
    tabGlossary: 'Vidéos du glossaire ({count})',
    lessonsCompleted: 'Leçons terminées',
    openPracticalAcademies: 'Ouvrir les 5 académies',
  },
  topics: {
    getting_started: {
      category: 'Boucle principale',
      title: 'Démarrage et boucle principale',
      summary: 'Comprenez comment missions quotidiennes, améliorations du studio, capacité IA et lancements bâtissent une startup IA viable.',
      whatItDoes: 'Vibe Code Simulator simule tout le parcours, du freelance solo au studio produit IA automatisé multi-agents.',
      whyItMatters: 'La trésorerie de départ finance votre premier forfait IA et vos ateliers, ouvrant la voie aux revenus récurrents.',
      steps: [
        'Acceptez des missions dans « Emplois » pour réunir un capital de départ tout en surveillant votre énergie.',
        'Activez un abonnement IA ou un compte API dans « IA & Ops » afin que vos projets puissent tourner.',
        'Lancez votre premier projet logiciel dans « Dév » puis livrez-le dans « Produits ».',
        'Suivez la trésorerie dans le « Grand livre financier » et réinvestissez vos bénéfices dans le studio et le marketing.',
      ],
      rules: [
        'Le travail manuel consomme de l’énergie ; reposez-vous ou dormez via le panneau horloge pour la restaurer.',
        'Les projets avancent en continu lorsque la vitesse de simulation est active (0,5x à 4x) et qu’un quota IA est disponible.',
        'Gardez un œil sur la barre supérieure : Trésorerie, Capacité IA et Énergie résument la santé du studio.',
      ],
      mistakes: [
        'Laisser la simulation en pause en attendant que les projets ou les revenus progressent.',
        'Publier un produit sans vérifier les défauts QA ni lancer d’acquisition marketing.',
      ],
    },
    physical_space: {
      category: 'Monde & Studio',
      title: 'Espace physique et carte du studio',
      summary: 'Votre studio 2.5D évolue d’un bureau de chambre exigu vers un campus complet à mesure que vous agrandissez vos locaux.',
      whatItDoes: 'L’espace physique définit le palier du studio, la capacité de postes de travail et l’environnement affiché sur la carte.',
      whyItMatters: 'Agrandir vos locaux lève les limites matérielles, renforce le prestige et débloque ateliers et infrastructures.',
      steps: [
        'Ouvrez « Studio » dans la barre inférieure puis l’onglet « Espace physique ».',
        'Vérifiez le budget et les jalons requis pour le palier immobilier suivant.',
        'Cliquez sur « Améliorer » : votre monde 2.5D se met à jour immédiatement.',
      ],
      rules: [
        'Les locaux plus vastes augmentent le loyer mensuel fixe dans le grand livre financier.',
        'Lorsque les fenêtres sont fermées, vous pouvez déplacer et zoomer librement sur la carte 2.5D.',
      ],
      mistakes: [
        'Passer à un bureau coûteux avant que les revenus récurrents des produits ne couvrent le loyer mensuel.',
      ],
    },
    jobs_daily_life: {
      category: 'Boucle principale',
      title: 'Emplois, énergie et vie quotidienne',
      summary: 'Générez un capital de départ fiable grâce aux petits boulots, missions freelance et à la gestion de l’énergie.',
      whatItDoes: 'Le panneau « Emplois » offre des tâches rémunérées immédiatement qui convertissent temps et énergie en cash et XP.',
      whyItMatters: 'Sans revenus récurrents — ou en cas de creux de trésorerie — ces missions évitent la faillite sans emprunt risqué.',
      steps: [
        'Ouvrez « Emplois » depuis la barre de navigation inférieure.',
        'Choisissez un poste ou un contrat freelance adapté à votre énergie et vos compétences.',
        'Surveillez votre jauge d’énergie en haut et utilisez « Dormir » dès qu’elle faiblit.',
      ],
      rules: [
        'Les tâches manuelles consomment de l’énergie ; dormir passe au lendemain matin et la restaure intégralement.',
        'Des contrats freelance mieux payés se débloquent à mesure que vos compétences et votre réputation grandissent.',
      ],
      mistakes: [
        'Continuer indéfiniment les missions manuelles au lieu de basculer vers des produits IA évolutifs.',
      ],
    },
    ai_factory_hq: {
      category: 'Monde & Studio',
      title: 'QG Vibe Studio et organisation',
      summary: 'Passez d’un bureau individuel à des départements IA coordonnés avec rôles dédiés et validation humaine.',
      whatItDoes: 'Le QG Vibe Studio réunit matériel physique, modules virtuels de départements et agents IA orchestrés dans une même chaîne.',
      whyItMatters: 'Des départements coordonnés livrent plus vite des produits plus soignés avec moins d’incidents post-lancement.',
      steps: [
        'Faites évoluer votre espace physique et les paliers du studio virtuel dans la fenêtre « Studio ».',
        'Affectez vos agents et règles de routage dans « IA & Ops ».',
        'Activez les validations humaines sur les jalons critiques pour protéger la qualité.',
      ],
      rules: [
        'Le débit des départements dépend à la fois des rôles d’agents et de la capacité des comptes IA actifs.',
        'Ouvrez la Carte virtuelle depuis « Studio » pour visualiser votre organisation active.',
      ],
      mistakes: [
        'Lancer trop d’agents simultanés sur un seul compte à petit quota sans bascule de secours.',
      ],
    },
    virtual_studio: {
      category: 'Monde & Studio',
      title: 'Studio virtuel et modules de départements',
      summary: 'Débloquez des étages virtuels organisant Développement, Design, Recherche, QA, Marketing et Stratégie.',
      whatItDoes: 'Les paliers du Studio virtuel font passer votre hiérarchie IA d’un module compact à un QG complet à 6 départements.',
      whyItMatters: 'Chaque palier débloque des bonus de coordination dédiés et fluidifie le travail multi-agents.',
      steps: [
        'Ouvrez « Studio » et sélectionnez l’onglet « Studio virtuel ».',
        'Consultez le coût du palier suivant et les départements débloqués.',
        'Débloquez les paliers dans l’ordre puis ouvrez la Carte virtuelle pour observer vos modules.',
      ],
      rules: [
        'Les paliers virtuels se débloquent séquentiellement (Palier 0 → 1 → 2 → 3).',
        'Ces améliorations sont des investissements uniques conservés de manière permanente.',
      ],
      mistakes: [
        'Débloquer des modules virtuels sans leur associer d’agents IA actifs dans « IA & Ops ».',
      ],
    },
    build_studio: {
      category: 'Monde & Studio',
      title: 'Build Studio : construction isométrique 32×32',
      summary: 'Concevez les pièces, posez portes et fenêtres, meublez les postes et assignez les départements sur la grille 32×32.',
      whatItDoes: 'Build Studio comporte 3 zones : barre structurelle en haut, catalogue à 6 catégories avec filtres à gauche, et inspecteur contextuel à droite.',
      whyItMatters: 'Les agents IA ont besoin de portes accessibles, de pièces bien assignées et de postes dégagés pour travailler à plein régime.',
      steps: [
        'Utilisez la barre supérieure (Pièce, Mur, Porte, Fenêtre, Sol) ou l’onglet Structure pour tracer des pièces fermées et des accès sur la parcelle 32×32.',
        'Parcourez Mobilier, Matériel, Utilitaires ou Déco à gauche (filtrables par fonction ou département) et prévisualisez sur la grille.',
        'Appuyez sur R (ou Pivoter) pour orienter les meubles. Le vert confirme le placement ; le rouge signale un chevauchement ou obstacle.',
        'Passez sur « Sélection » pour modifier un objet (déplacer, pivoter de 90°, vendre avec remboursement de 70 %) ou une pièce (département, sols/murs, taille, scinder/fusionner).',
      ],
      rules: [
        'Les couches comptent : objets au sol sur cases libres, écrans/PC sur bureaux, objets muraux le long des murs et tapis sous le mobilier.',
        'Vendre un objet rembourse immédiatement 70 % du prix ; Annuler / Rétablir (Ctrl+Z / Ctrl+Y) sécurise vos essais.',
        'Appuyez une fois sur Échap pour annuler le placement/la sélection, puis une seconde fois (ou Terminer) pour quitter Build Studio.',
      ],
      mistakes: [
        'Fermer une pièce sans placer au moins une porte : les agents ne pourront pas y entrer.',
        'Coller un bureau devant une porte en bloquant la case d’accès au poste.',
      ],
    },
    workshops_upgrades: {
      category: 'Monde & Studio',
      title: 'Ateliers, matériel et hébergement',
      summary: 'Investissez dans le matériel et les serveurs pour booster qualité, vitesse et capacité d’utilisateurs actifs.',
      whatItDoes: 'Les améliorations studio apportent des bonus d’ingénierie permanents (bancs QA, postes dev), et l’hébergement porte le trafic en ligne.',
      whyItMatters: 'Sans assez de capacité serveur, un succès viral subit des pannes et de mauvaises notes ; le matériel améliore chaque futur projet.',
      steps: [
        'Ouvrez « Studio » et alternez entre « Améliorations studio » et « Serveurs & Hébergement ».',
        'Achetez tôt les améliorations à fort impact comme la QA et les stations de travail.',
        'Surveillez la charge serveur par rapport aux utilisateurs actifs lors de chaque campagne marketing.',
      ],
      rules: [
        'Chaque amélioration augmente durablement la statistique indiquée (qualité, vitesse, fiabilité ou capacité).',
        'Les paliers serveur supérieurs entraînent des coûts récurrents suivis dans le grand livre financier.',
      ],
      mistakes: [
        'Lancer une grosse campagne marketing alors que la capacité serveur est presque saturée.',
      ],
    },
    product_development: {
      category: 'Création & Lancement',
      title: 'Pipeline de développement produit',
      summary: 'Menez vos logiciels à travers 10 étapes d’ingénierie réalistes, des exigences et l’architecture jusqu’à la QA et la livraison.',
      whatItDoes: 'La fenêtre « Dév » exécute vos pipelines logiciels : les modèles IA réalisent chaque phase, accumulent la qualité et détectent les bugs.',
      whyItMatters: 'Une forte qualité interne et zéro défaut ouvert garantissent des notes 4,5★–5,0★, une meilleure rétention et plus d’abonnés.',
      steps: [
        'Ouvrez « Dév » dans la barre inférieure et créez un nouveau projet ou une mise à jour produit.',
        'Choisissez le type de produit, le public cible, les fonctionnalités ainsi qu’un compte/modèle IA éligible.',
        'Suivez les 10 phases ; si le quota s’épuise, changez de compte ou rechargez le crédit pour reprendre.',
        'Finalisez la livraison pour publier la version dans votre catalogue « Produits ».',
      ],
      rules: [
        'Les modèles de code et de raisonnement livrent une meilleure qualité et moins de bugs lors du développement et du débogage.',
        'Chaque version conserve son propre historique de coûts tokens, de qualité et de défauts.',
      ],
      mistakes: [
        'Utiliser un modèle ultra-économique trop faible sur une architecture complexe et payer ensuite davantage de tokens en corrections.',
      ],
    },
    audience_features: {
      category: 'Création & Lancement',
      title: 'Adéquation public et périmètre fonctionnel',
      summary: 'Alignez catégorie, style visuel et fonctionnalités sur ce que recherche vraiment votre public cible.',
      whatItDoes: 'Vos choix lors de la création ou des mises à jour influencent satisfaction attendue, coût en tokens et potentiel de revenus.',
      whyItMatters: 'Trop de fonctions dès le début vide vite trésorerie et quotas ; des mises à jour ciblées sur les avis utilisateurs sont bien plus rentables.',
      steps: [
        'Commencez v1.0 avec un MVP ciblé pour sortir vite et récolter des retours.',
        'Après le lancement, consultez les Avis utilisateurs et Plaintes prioritaires dans « Produits ».',
        'Cliquez sur « Créer une mise à jour » sur les plaintes majeures pour sortir une v2.0+ mieux notée.',
      ],
      rules: [
        'Plus de fonctionnalités augmentent la consommation de tokens et la complexité sur les 10 étapes.',
        'Corriger les plaintes récurrentes améliore à la fois la note et la fidélisation.',
      ],
      mistakes: [
        'Ignorer les plaintes clients tout en dépensant beaucoup en marketing : les nouveaux utilisateurs repartent aussitôt.',
      ],
    },
    ai_agents: {
      category: 'Infrastructure IA',
      title: 'Agents IA et orchestration',
      summary: 'Configurez agents spécialisés, routage et opérations IA post-lancement pour automatiser votre production.',
      whatItDoes: '« IA & Ops » permet de gérer vos agents, définir l’ordre de priorité des modèles et activer les opérations automatiques sur les produits.',
      whyItMatters: 'Une bonne orchestration évite les blocages lorsqu’un compte atteint son quota de 5 h en basculant vers un compte de secours.',
      steps: [
        'Ouvrez « IA & Ops » dans la barre inférieure.',
        'Vérifiez les comptes actifs, les priorités et les options de bascule (failover).',
        'Assignez les modèles adaptés au code, à la revue et aux opérations en production.',
      ],
      rules: [
        'Les comptes Priorité #1 traitent d’abord le trafic ; les comptes de secours prennent le relais si le failover est actif.',
        'Les opérations IA sur les produits en ligne consomment des tokens en continu pour maintenir qualité et support.',
      ],
      mistakes: [
        'Laisser un compte bloqué désactivé sans vérifier la cause (quota, crédit API ou plafond mensuel).',
      ],
    },
    providers_models: {
      category: 'Infrastructure IA',
      title: 'Fournisseurs, forfaits et modèles IA',
      summary: 'Distinguez fournisseurs IA, abonnements fixes vs API à l’usage et familles de modèles spécialisés.',
      whatItDoes: 'Les fournisseurs hébergent comptes et offres ; chaque forfait débloque des moteurs dédiés (Rapide, Code, Raisonnement, Multimodal).',
      whyItMatters: 'Adapter le modèle à la complexité maximise votre marge : rapide pour les tâches simples, codeur avancé pour vos produits phares.',
      steps: [
        'Ouvrez « IA & Ops » et explorez le catalogue Fournisseurs & Comptes.',
        'Comparez les abonnements fixes (pools prévisibles 5 h + semaine) aux API à l’usage (crédit prépayé flexible).',
        'Utilisez la barre de sélection de modèles pour comparer vitesse, niveau de code et tarif par token.',
      ],
      rules: [
        'Les comptes sur abonnement se rechargent selon des cycles fixes de 5 heures et 7 jours.',
        'Les comptes API à l’usage débitent le crédit prépayé et respectent votre plafond mensuel.',
      ],
      mistakes: [
        'Croire qu’un compte API à l’usage peut continuer à dépenser après avoir atteint son plafond mensuel.',
      ],
    },
    tokens_api_credit: {
      category: 'Infrastructure IA',
      title: 'Tokens, quotas, crédit API et reprise',
      summary: 'Maîtrisez quotas 5 h, pools hebdomadaires, crédit API prépayé, plafonds mensuels et reprise instantanée des projets.',
      whatItDoes: 'Chaque requête IA consomme des tokens en entrée et sortie. Le studio suit en direct consommation, éligibilité et motifs de pause.',
      whyItMatters: 'Connaître la cause exacte d’une pause permet de débloquer un projet en un clic : recharger, relever le plafond ou changer de compte.',
      steps: [
        'Cliquez sur l’indicateur Capacité IA du HUD supérieur dès qu’un avertissement ou badge rouge apparaît.',
        'Contrôlez quota 5 h, pool hebdomadaire, solde prépayé et plafond mensuel.',
        'Si le crédit est à $0, rechargez ; si la dépense du mois atteint le plafond, relevez le palier du plafond.',
        'Les projets en pause reprennent automatiquement dès que leur compte redevient éligible.',
      ],
      rules: [
        'Un compte API à l’usage requiert À LA FOIS Crédit prépayé > $0 ET Dépense mensuelle < Plafond mensuel.',
        'La recharge automatique peut compléter le crédit depuis la trésorerie sous $25.',
        'Basculer un projet en pause sur un autre compte sain relance immédiatement le travail.',
      ],
      mistakes: [
        'Recharger le crédit prépayé en oubliant que les dépenses du mois ont déjà atteint le plafond mensuel.',
      ],
    },
    product_business: {
      category: 'Croissance & Finances',
      title: 'Produits, versions, avis et opérations',
      summary: 'Pilotez votre portefeuille actif, suivez les notes publiques, publiez des mises à jour, restaurez des versions et gérez l’IA.',
      whatItDoes: 'La fenêtre « Produits » centralise tous vos logiciels livrés : utilisateurs actifs, clients payants, avis et ROI des tokens.',
      whyItMatters: 'Les meilleurs studios ne s’arrêtent pas à la v1.0 : itérer sur les retours clients transforme un lancement modeste en succès durable.',
      steps: [
        'Ouvrez « Produits » dans la barre inférieure et choisissez un produit en ligne.',
        'Analysez les 4 KPI clés : Qualité IA, Note publique, Utilisateurs actifs et Tokens & Coût.',
        'Consultez les plaintes exploitables et cliquez sur « Créer une mise à jour » pour corriger les priorités.',
        'Utilisez « Versions & Restauration » si vous devez comparer ou revenir à une version antérieure.',
      ],
      rules: [
        'La qualité IA interne et la note publique sont deux indicateurs distincts qui comptent tous deux pour la croissance.',
        'Archiver retire proprement un produit sans effacer son historique financier.',
      ],
      mistakes: [
        'Lancer 10 applis v1.0 abandonnées au lieu de soigner 2 ou 3 produits phares très bien notés.',
      ],
    },
    finance_ledger: {
      category: 'Croissance & Finances',
      title: 'Grand livre financier et trésorerie',
      summary: 'Auditez chaque entrée et sortie : emplois, abonnements produits, factures IA, hébergement et améliorations.',
      whatItDoes: 'Cliquer sur votre solde dans le HUD supérieur ouvre le grand livre avec ventilation par catégorie, bénéfice net et journal complet.',
      whyItMatters: 'Repérer si vos coûts IA ou serveurs dépassent vos revenus permet d’ajuster le tir avant une rupture de trésorerie.',
      steps: [
        'Cliquez à tout moment sur votre solde dans le HUD supérieur pour ouvrir le grand livre.',
        'Filtrez revenus vs dépenses et vérifiez les frais fixes mensuels (loyer, abonnements, serveurs).',
        'Comparez votre flux net quotidien au coût des améliorations avant d’investir.',
      ],
      rules: [
        'Chaque transaction — y compris recharges API et recharges automatiques — est horodatée avec précision.',
        'Un bénéfice produit récurrent positif marque le cap pour quitter les missions manuelles.',
      ],
      mistakes: [
        'Dépenser toute la trésorerie disponible juste avant le prélèvement du loyer ou des abonnements IA.',
      ],
    },
    marketing: {
      category: 'Croissance & Finances',
      title: 'Marketing et acquisition',
      summary: 'Lancez des campagnes ciblées dans chaque produit pour accélérer audience, conversions payantes et réputation.',
      whatItDoes: 'Dans l’onglet « Business & Marketing » de chaque produit en ligne, lancez des campagnes calibrées selon votre budget.',
      whyItMatters: 'Même un produit noté 99/100 progresse lentement sans visibilité ; un marketing bien dosé démultiplie le ROI des bons lancements.',
      steps: [
        'Ouvrez « Produits », sélectionnez un produit abouti puis ouvrez « Business & Marketing ».',
        'Vérifiez votre capacité serveur dans « Studio → Serveurs & Hébergement » avant une grande campagne.',
        'Lancez la campagne et suivez la hausse des utilisateurs actifs et payants.',
      ],
      rules: [
        'Une note publique élevée amplifie fortement le taux de conversion marketing.',
        'Le coût d’une campagne est débité d’avance et enregistré dans le grand livre financier.',
      ],
      mistakes: [
        'Promouvoir un produit bogué et mal noté : les nouveaux venus laissent des avis négatifs qui nuisent à votre réputation.',
      ],
    },
    academy: {
      category: 'Maîtrise & Système',
      title: 'Académie, laboratoires et vidéos du glossaire',
      summary: 'Développez des compétences pratiques en ingénierie IA via 5 académies, 6 labos interactifs et 15 vidéos explicatives.',
      whatItDoes: 'L’Académie associe XP pratique du studio, cours structurés, simulations tokens/routage et courtes vidéos conceptuelles.',
      whyItMatters: 'Des compétences fondateur plus élevées (Design, Technique, Produit, Business, Maîtrise IA) améliorent directement qualité et rapidité.',
      steps: [
        'Ouvrez « Académie » depuis la barre inférieure.',
        'Naviguez entre les 5 académies, le profil XP, les laboratoires interactifs et la vidéothèque du glossaire.',
        'Regardez les vidéos 16:9 pour maîtriser les principes concrets de l’architecture IA.',
      ],
      rules: [
        'La pratique forge la maîtrise : publier des produits rapporte de l’XP pratique en parallèle des leçons.',
        'Vous pouvez aussi lancer les vidéos du glossaire directement depuis les sujets de ce Centre d’aide.',
      ],
      mistakes: [
        'Ignorer les laboratoires interactifs lors de la découverte des tokens, fenêtres de contexte et du routage.',
      ],
    },
    saves_settings: {
      category: 'Maîtrise & Système',
      title: 'Sauvegardes, vitesse, langue et paramètres',
      summary: 'Réglez la vitesse de simulation, changez parmi 15 langues et 23 devises à tout moment, gérez vos sauvegardes et réinitialisez sereinement.',
      whatItDoes: 'Le HUD supérieur, l’horloge en bas à droite et le menu Pause (Échap) regroupent les contrôles système sans encombrer l’écran.',
      whyItMatters: 'Cette séparation évite les réinitialisations accidentelles et vous permet de tester librement vos stratégies avec plusieurs emplacements.',
      steps: [
        'Utilisez l’horloge en bas à droite pour mettre en pause, accélérer (0,5x–4x) ou dormir afin de récupérer votre énergie.',
        'Appuyez sur Échap ou l’icône Menu en haut à droite pour sauvegarder, charger, ouvrir le Centre d’aide ou réinitialiser.',
        'Changez de langue ou coupez le son en un clic en haut à droite, et choisissez une devise indépendante dans les Paramètres.',
      ],
      rules: [
        'La sauvegarde automatique tourne régulièrement, et vous pouvez créer des sauvegardes manuelles dans le menu Pause.',
        'Échap ferme les fenêtres ouvertes ou ouvre le menu Pause.',
      ],
      mistakes: [
        'Oublier de créer une sauvegarde manuelle avant de tenter une stratégie d’expansion risquée.',
      ],
    },
  },
  walkthroughs: {
    walkthrough_first_job: {
      title: 'Votre première mission et le HUD principal',
      steps: {
        fj_top_hud: {
          title: 'Lire vos 3 indicateurs clés',
          instruction: 'La barre supérieure affiche d’un coup d’œil Trésorerie, Capacité IA et Énergie. Surveillez votre énergie pendant les missions.',
          tip: 'Cliquez sur la trésorerie à tout moment pour ouvrir le grand livre financier.',
        },
        fj_open_jobs: {
          title: 'Ouvrir le panneau Emplois',
          instruction: 'Cliquez sur « Emplois » en bas pour consulter les petits boulots et missions freelance de départ.',
        },
        fj_time_sleep: {
          title: 'Gérer la vitesse et le sommeil',
          instruction: 'L’horloge en bas à droite permet de mettre en pause, d’accélérer jusqu’à 4x ou de dormir quand l’énergie baisse.',
          tip: 'Vous pouvez relancer ce guide à tout moment depuis le bouton « Guide » en haut.',
        },
      },
    },
    walkthrough_workshop_upgrade: {
      title: 'Améliorer studio, matériel et modules virtuels',
      steps: {
        wu_open_studio: {
          title: 'Ouvrir la fenêtre Studio',
          instruction: 'Cliquez sur « Studio » en bas pour gérer Espace physique, Studio virtuel, Matériel et Serveurs.',
        },
        wu_review_studio_window: {
          title: 'Aide contextuelle dans chaque panneau',
          instruction: 'Chaque fenêtre principale dispose d’un bouton « ? Guide » dans son en-tête menant directement au sujet correspondant.',
          tip: 'Améliorer tôt la QA et les postes de travail relève la note de tous vos futurs projets.',
        },
        wu_check_cash: {
          title: 'Équilibrer investissements et trésorerie',
          instruction: 'Avant d’acheter de grands bureaux ou serveurs, cliquez sur votre solde pour vérifier vos frais fixes mensuels.',
        },
      },
    },
    walkthrough_create_product: {
      title: 'Démarrer et lancer votre premier produit IA',
      steps: {
        cp_check_ai: {
          title: 'Vérifier d’abord votre capacité IA',
          instruction: 'Contrôlez l’indicateur Capacité IA en haut. S’il affiche aucun forfait ou une alerte rouge, cliquez dessus pour activer ou recharger.',
        },
        cp_open_build: {
          title: 'Ouvrir Dév (pipeline produit)',
          instruction: 'Cliquez sur « Dév » en bas pour lancer un projet logiciel et suivre ses 10 phases d’ingénierie.',
        },
        cp_open_products: {
          title: 'Piloter vos versions dans Produits',
          instruction: 'Une fois le projet livré, ouvrez « Produits » pour suivre notes, plaintes clients, marketing et mises à jour v2.0.',
        },
      },
    },
    walkthrough_ai_accounts: {
      title: 'Gérer comptes IA, crédit API et reprise',
      steps: {
        ai_hud_chip: {
          title: 'Statut IA en direct et blocages',
          instruction: 'Survolez Capacité IA pour voir quota 5 h, pool hebdomadaire, crédit prépayé et plafond mensuel ; cliquez pour gérer vos comptes.',
        },
        ai_dock_ops: {
          title: 'Centre de contrôle IA & Ops',
          instruction: 'Configurez dans « IA & Ops » vos abonnements, crédit API prépayé, plafonds mensuels et bascules de priorité.',
          tip: 'Si un projet se met en pause faute de crédit ou à cause du plafond mensuel, recharger ou relever le plafond le relance automatiquement.',
        },
        ai_academy_videos: {
          title: 'Maîtriser tokens et routage à l’Académie',
          instruction: 'Visitez « Académie » pour profiter de 6 labos interactifs et 15 vidéos sur les tokens, fenêtres de contexte et l’équilibrage de charge.',
        },
      },
    },
    walkthrough_finance_business: {
      title: 'Suivre trésorerie, avis et croissance',
      steps: {
        fb_ledger: {
          title: 'Inspecter le grand livre financier',
          instruction: 'Cliquez sur votre solde en haut pour auditer revenus quotidiens, factures API IA, loyer, serveurs et bénéfice net.',
        },
        fb_products: {
          title: 'Développer vos revenus dans Produits',
          instruction: 'Ouvrez « Produits » pour lancer vos campagnes marketing, lire les avis et transformer les retours en mises à jour rentables.',
        },
        fb_guide_btn: {
          title: 'Revenir au Centre d’aide à tout moment',
          instruction: 'Cliquez sur « Guide » en haut à droite dès que vous souhaitez consulter une procédure, une vidéo ou un guide interactif.',
        },
      },
    },
  },
};
