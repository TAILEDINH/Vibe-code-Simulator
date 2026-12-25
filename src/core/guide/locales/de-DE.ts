import type { GuideLocaleBundle } from '../types';

export const GUIDE_DE_DE: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Guide-Center',
    headerTitle: 'Guide-Center & Interaktive Führungen',
    headerSubtitle: '{topics} Studio-Themen · {completed}/{total} Live-Führungen abgeschlossen',
    closeBtn: 'Schließen',
    searchPlaceholder: 'Themen, Tokens, Studio suchen...',
    emptySearch: 'Keine passenden Guide-Themen gefunden.',
    walkthroughCompletedTooltip: 'Live-Führung abgeschlossen',
    walkthroughAvailableTooltip: 'Interaktive Führung verfügbar',
    startWalkthrough: 'Live-Führung starten',
    replayWalkthrough: 'Live-Führung wiederholen',
    watchConceptVideo: 'Erklärvideo ansehen',
    whatItDoesHeading: 'Was dieses System tut',
    whyItMattersHeading: 'Warum es wichtig ist',
    stepsHeading: 'Schritt-für-Schritt-Ablauf',
    rulesHeading: 'Wichtige Regeln',
    mistakesHeading: 'Häufige Fehler vermeiden',
    relatedTopicsHeading: 'Verwandte Themen',
    walkthroughBadge: 'Live-Führung · Schritt {step}/{total}',
    walkthroughExitTooltip: 'Führung beenden (Esc)',
    walkthroughOpenTargetPanel: 'Zielbereich öffnen',
    walkthroughBack: 'Zurück',
    walkthroughNext: 'Weiter',
    walkthroughFinish: 'Fertig',
    hintGuideBtn: 'Guide',
    hintDismissTooltip: 'Hinweis ausblenden',
    windowGuideBtn: 'Guide',
    windowGuideTooltip: 'Passenden Guide für dieses Fenster öffnen',
    objectiveLabel: 'Ziel',
    objectiveOpenGuideAria: 'Guide für dieses Ziel öffnen',
    glossaryExplainerBadge: '16:9-Erklärvideo',
    glossaryTakeawaysHeading: 'Praxis-Erkenntnisse fürs Studio',
  },
  windowHints: {
    work: 'Übernimm Schichten für Startkapital und steige dann auf skalierbare KI-Produkte um.',
    development: 'Wähle Projektumfang und ein gesundes KI-Konto – die Pipeline arbeitet alle 10 Phasen automatisch ab.',
    products: 'Prüfe Bewertungen und häufigste Kundenbeschwerden für rentable Upgrades und Marketing.',
    ai_agents: 'Behalte 5-Std.-Kontingent, Wochenpool, API-Guthaben und Monatslimit im Blick – pausierte Projekte laufen nach Aufladung automatisch weiter.',
    studio: 'Erweitere Räume, Virtuelles Studio, Hardware-Upgrades und Serverkapazität passend zum Nutzerwachstum.',
    academy: 'Kombiniere praktische Studio-XP mit 6 interaktiven Laboren und 15 kompakten Erklärvideos.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Demo abgeschlossen — 2/2 Produkte veröffentlicht',
    demoCompleteDetail: 'Du hast zwei Softwareprodukte entwickelt und veröffentlicht! Prüfe deine Berichte oder setze die Vollversion auf deine Steam-Wunschliste.',
    demoCompleteCta: 'Produkte & Berichte ansehen',
    activeProduct1Title: 'Produkt #1 entwickeln: {title}',
    activeProduct2Title: 'Produkt #2 bauen & veröffentlichen: {title}',
    activeProductDetail: 'Steuere Planung, UI/UX, Umsetzung, QA-Fixes und Release-Entscheidungen bis zum Launch.',
    activeProductCta: 'Aktives Projekt öffnen',
    firstProductTitle: 'Erste Website oder Mobile-App erstellen & launchen',
    firstProductDetail: 'Wähle eine Website- oder App-Idee samt KI-Konto und Modell, um Produkt #1 zu starten.',
    firstProductCta: 'Produktideen öffnen',
    academyLessonDetail: 'Schließe eine kuratierte Akademie-Lektion ab, um Design-, Technik-, Produkt-, Business- oder KI-Skills vor Produkt #2 zu stärken.',
    secondProductTitle: 'Zweite Website oder Mobile-App bauen & launchen',
    secondProductDetail: 'Nutze deine Erfahrung aus Produkt #1 für den zweiten Launch und schließe die Demo ab.',
  },
  academyNav: {
    tabHub: '5 Lern-Akademien',
    tabSkills: 'Skill-Profil & XP',
    tabLabs: 'Interaktive Labore (6)',
    tabGlossary: 'Visuelle Glossar-Videos ({count})',
    lessonsCompleted: 'Lektionen abgeschlossen',
    openPracticalAcademies: '5 Praxis-Akademien öffnen',
  },
  topics: {
    getting_started: {
      category: 'Kernkreislauf',
      title: 'Einstieg & Kernkreislauf',
      summary: 'Verstehe, wie Jobs, Studio-Upgrades, KI-Kapazität und Produkt-Launches zu einem stabilen KI-Startup zusammenspielen.',
      whatItDoes: 'Vibe Code Simulator bildet den kompletten Weg vom Solo-Freelancer bis zum automatisierten Multi-Agenten-KI-Studio ab.',
      whyItMatters: 'Früher Cashflow finanziert deinen ersten KI-Tarif und Werkstatt-Upgrades – die Grundlage für autonome Entwicklung und laufende Einnahmen.',
      steps: [
        'Übernimm Schichten unter „Jobs“, um Startkapital zu verdienen, und achte auf deine Energie.',
        'Aktiviere ein KI-Abo oder API-Konto unter „KI & Ops“, damit Projekte laufen können.',
        'Starte dein erstes Softwareprojekt in „Entwicklung“ und liefere es an „Produkte“ aus.',
        'Prüfe den Cashflow im „Finanzbuch“ und reinvestiere Gewinne in Studio-Upgrades und Marketing.',
      ],
      rules: [
        'Manuelle Arbeit verbraucht Energie; über das Uhr-Panel kannst du dich ausruhen oder schlafen.',
        'Projekte schreiten kontinuierlich fort, solange die Simulation läuft (0,5x bis 4x) und KI-Kapazität verfügbar ist.',
        'Die obere HUD-Leiste fasst jederzeit Bargeld, KI-Kapazität und Energie zusammen.',
      ],
      mistakes: [
        'Die Simulation pausiert lassen und dennoch Projektfortschritt oder Einnahmen erwarten.',
        'Ein Produkt veröffentlichen, ohne QA-Fehler zu prüfen oder Marketing einzuplanen.',
      ],
    },
    physical_space: {
      category: 'Welt & Studio',
      title: 'Physischer Raum & Studio-Karte',
      summary: 'Dein 2.5D-Studio wächst mit jedem Raum-Upgrade vom kleinen Schlafzimmer-Schreibtisch zum vollwertigen Campus.',
      whatItDoes: 'Physische Räume bestimmen Studio-Stufe, Arbeitsplatzkapazität und die visuelle Umgebung auf der Hauptkarte.',
      whyItMatters: 'Raum-Upgrades beseitigen Hardware-Engpässe, steigern dein Prestige und schalten größere Werkstätten frei.',
      steps: [
        'Öffne „Studio“ in der unteren Leiste und wähle den Tab „Physischer Raum“.',
        'Prüfe Kapital- und Meilenstein-Anforderungen für die nächste Immobilien-Stufe.',
        'Klicke auf „Upgraden“ – deine 2.5D-Welt aktualisiert sich sofort.',
      ],
      rules: [
        'Größere Räume erhöhen die monatliche Fixmiete im Finanzbuch.',
        'Bei geschlossenen Fenstern kannst du die 2.5D-Karte frei verschieben und zoomen.',
      ],
      mistakes: [
        'In ein teures Büro wechseln, bevor laufende Produkteinnahmen die Monatsmiete decken.',
      ],
    },
    jobs_daily_life: {
      category: 'Kernkreislauf',
      title: 'Jobs, Energie & Alltag',
      summary: 'Verdiene verlässliches Startkapital durch Teilzeitjobs, Freelance-Aufträge und kluges Energiemanagement.',
      whatItDoes: 'Das Jobs-Panel bietet sofort bezahlte Aufgaben, die Zeit und Energie in Bargeld und frühe XP umwandeln.',
      whyItMatters: 'Ohne laufende Umsätze – oder bei knapper Kasse – schützen dich Jobs sicher vor der Pleite.',
      steps: [
        'Öffne „Jobs“ über die untere Navigationsleiste.',
        'Wähle eine Schicht oder einen Freelance-Auftrag passend zu Energie und Skills.',
        'Behalte die Energieanzeige oben im Blick und nutze „Schlafen“ bei niedrigem Stand.',
      ],
      rules: [
        'Manuelle Jobs kosten Energie; Schlafen springt zum nächsten Morgen und füllt sie komplett auf.',
        'Mit wachsenden Skills und höherer Reputation werden lukrativere Aufträge freigeschaltet.',
      ],
      mistakes: [
        'Dauerhaft nur manuelle Jobs zu machen, statt auf skalierbare KI-Produkte umzusteigen.',
      ],
    },
    ai_factory_hq: {
      category: 'Welt & Studio',
      title: 'Vibe Studio HQ & Organisation',
      summary: 'Skaliere vom einzelnen Gründer-Schreibtisch zu abgestimmten KI-Abteilungen mit klaren Rollen und Kontrolle.',
      whatItDoes: 'Vibe Studio HQ verbindet Hardware, virtuelle Abteilungs-Pods und orchestrierte KI-Agenten zu einer Produktionslinie.',
      whyItMatters: 'Koordinierte Abteilungen liefern schneller höhere Qualität und reduzieren Fehler im Live-Betrieb.',
      steps: [
        'Baue Physischen Raum und Virtuelles Studio im Studio-Fenster aus.',
        'Weise Agenten und Routing-Regeln unter „KI & Ops“ zu.',
        'Nutze manuelle Freigabe-Gates an kritischen Meilensteinen für maximale Release-Qualität.',
      ],
      rules: [
        'Der Durchsatz hängt sowohl von Agenten-Rollen als auch von aktiver KI-Kontokapazität ab.',
        'Über „Virtuelle Karte prüfen“ siehst du dein aktives Organisationslayout live.',
      ],
      mistakes: [
        'Zu viele gleichzeitige Agenten ohne Failover auf ein einzelnes kleines Kontingent-Konto zu legen.',
      ],
    },
    virtual_studio: {
      category: 'Welt & Studio',
      title: 'Virtuelles Studio & Abteilungs-Pods',
      summary: 'Schalte virtuelle Etagen frei, die Entwicklung, Design, Forschung, QA, Marketing und Strategie strukturieren.',
      whatItDoes: 'Virtuelle Studio-Stufen erweitern deine KI-Struktur vom kompakten Kommando-Pod zum 6-Abteilungen-HQ.',
      whyItMatters: 'Jede Stufe bringt gezielte Koordinationsboni und sauberere Multi-Agenten-Zusammenarbeit.',
      steps: [
        'Öffne „Studio“ und klicke auf den Tab „Virtuelles Studio“.',
        'Prüfe Kosten und freigeschaltete Abteilungs-Pods der nächsten Stufe.',
        'Schalte Stufen der Reihe nach frei und betrachte die aktiven Pods in der Virtuellen Karte.',
      ],
      rules: [
        'Virtuelle Stufen werden nacheinander freigeschaltet (Stufe 0 → 1 → 2 → 3).',
        'Es handelt sich um einmalige Investitionen, die dauerhaft im Spielstand bleiben.',
      ],
      mistakes: [
        'Virtuelle Pods freizuschalten, aber unter „KI & Ops“ keine aktiven Agenten zuzuweisen.',
      ],
    },
    build_studio: {
      category: 'Welt & Studio',
      title: 'Build Studio: 32×32-Isometrie-Bau',
      summary: 'Plane Räume, setze Türen und Fenster, richte Arbeitsplätze ein und weise KI-Abteilungen auf dem 32×32-Raster zu.',
      whatItDoes: 'Build Studio bietet 3 Bereiche: obere Struktur-Werkzeugleiste, linker 6-Kategorien-Katalog mit Filtern und rechter Kontext-Inspektor.',
      whyItMatters: 'KI-Agenten brauchen zugängliche Türen, korrekt zugewiesene Räume und freie Arbeitsplätze, um ohne Blockaden effizient zu arbeiten.',
      steps: [
        'Nutze die obere Werkzeugleiste (Raum, Wand, Tür, Fenster, Boden) oder den Struktur-Tab links, um Räume und Zugänge auf dem 32×32-Feld zu bauen.',
        'Stöbere links durch Möbel, Technik, Versorgung und Deko (filterbar nach Funktion/Abteilung) und sieh dir die Vorschau direkt auf dem Raster an.',
        'Drücke R (oder Drehen) zum Ausrichten. Grüne Felder bestätigen freie Platzierung, rote warnen vor Überlappung oder Blockade.',
        'Nutze „Auswählen“, um platzierte Objekte (Verschieben, 90° drehen, Verkauf mit 70 % Rückerstattung) oder Räume (Abteilung, Boden/Wände, Größe, Teilen/Zusammenfügen) anzupassen.',
      ],
      rules: [
        'Ebenen beachten: Bodenobjekte brauchen freie Kacheln, Monitore/Laptops rasten auf Schreibtischen ein, Wandobjekte an Wänden, Teppiche unter Möbeln.',
        'Verkauf erstattet sofort 70 % des Kaufpreises; Rückgängig / Wiederholen (Strg+Z / Strg+Y) schützt beim Ausprobieren.',
        'Einmal Esc hebt Platzierung/Auswahl auf, zweites Esc (oder „Fertig“) schließt Build Studio.',
      ],
      mistakes: [
        'Einen geschlossenen Raum ohne Tür zu bauen – Agenten können ihn sonst nicht betreten.',
        'Schreibtische direkt vor Türen zu stellen und die Zugangsfläche zum Arbeitsplatz zu blockieren.',
      ],
    },
    workshops_upgrades: {
      category: 'Welt & Studio',
      title: 'Werkstätten, Hardware & Hosting',
      summary: 'Investiere in Hardware-Upgrades und Server-Hosting für bessere Qualität, höheres Tempo und mehr aktive Nutzer.',
      whatItDoes: 'Studio-Upgrades liefern dauerhafte Technik-Boni (QA-Bänke, Dev-Rigs), während Server & Hosting deinen Live-Traffic tragen.',
      whyItMatters: 'Ohne genug Serverkapazität drohen Ausfälle und schlechte Bewertungen; Hardware-Upgrades verbessern jedes künftige Projekt.',
      steps: [
        'Öffne „Studio“ und wechsle zwischen „Studio-Upgrades“ und „Server & Hosting“.',
        'Kaufe früh wirkungsvolle Upgrades wie QA- und Workstation-Ausrüstung.',
        'Überwache bei Marketingkampagnen stets die Serverlast im Verhältnis zu den aktiven Nutzern.',
      ],
      rules: [
        'Jedes Upgrade verbessert dauerhaft seinen jeweiligen Studio-Wert (Qualität, Tempo, Zuverlässigkeit oder Kapazität).',
        'Höhere Server-Stufen verursachen laufende Kosten im Finanzbuch.',
      ],
      mistakes: [
        'Starke Marketingkampagnen zu starten, obwohl die Serverkapazität fast voll ist.',
      ],
    },
    product_development: {
      category: 'Bauen & Launchen',
      title: 'Produktentwicklungs-Pipeline',
      summary: 'Führe Softwareprojekte durch 10 realistische Engineering-Phasen von Anforderungen und Architektur bis QA und Auslieferung.',
      whatItDoes: 'Im Fenster „Entwicklung“ arbeiten KI-Modelle jede Phase ab, sammeln Qualitätspunkte und beseitigen Fehler vor Release.',
      whyItMatters: 'Hohe interne Qualität ohne offene Bugs führt direkt zu 4,5★–5,0★ Bewertungen, starker Bindung und zahlenden Kunden.',
      steps: [
        'Öffne „Entwicklung“ in der unteren Leiste und starte ein neues Projekt oder ein Produkt-Upgrade.',
        'Wähle Produkttyp, Zielgruppe, Funktionsumfang sowie ein verfügbares KI-Konto samt Modell.',
        'Verfolge alle 10 Phasen; bei leerem Kontingent einfach Konto wechseln oder Guthaben aufladen.',
        'Schließe die Auslieferung ab, um das Release in deinem „Produkte“-Portfolio zu veröffentlichen.',
      ],
      rules: [
        'Coding- und Reasoning-Modelle erzielen bei Umsetzung und Bugfixing höhere Qualität und weniger Fehler.',
        'Jede Version speichert ihre eigene Token-Kosten-, Qualitäts- und Fehlerhistorie.',
      ],
      mistakes: [
        'Ein extrem billiges, schwaches Modell für komplexe Architektur zu wählen und dann beim Bugfixing mehr Tokens zu zahlen.',
      ],
    },
    audience_features: {
      category: 'Bauen & Launchen',
      title: 'Zielgruppen-Fit & Funktionsumfang',
      summary: 'Stimme Produktkategorie, Designstil und Feature-Liste präzise auf die Wünsche deiner Zielgruppe ab.',
      whatItDoes: 'Deine Auswahl bei Start und Upgrades bestimmt Kundenzufriedenheit, Token-Bedarf und Umsatzpotenzial.',
      whyItMatters: 'Zu viele Features am Anfang leeren Kasse und Kontingent; gezielte Upgrades gegen Nutzerbeschwerden lohnen sich am meisten.',
      steps: [
        'Starte bei v1.0 mit fokussierten MVP-Features, um schnell zu launchen und Feedback zu sammeln.',
        'Prüfe nach dem Launch Bewertungen und umsetzbare Kundenbeschwerden unter „Produkte“.',
        'Erstelle über „Upgrade erstellen“ eine v2.0+, die die wichtigsten Beschwerden behebt.',
      ],
      rules: [
        'Mehr Features erhöhen Token-Verbrauch und Komplexität über alle 10 Phasen hinweg.',
        'Das Lösen wiederkehrender Beschwerden hebt gleichzeitig Sternebewertung und Bindung.',
      ],
      mistakes: [
        'Kundenbeschwerden zu ignorieren und trotzdem viel Geld in Marketing zu stecken – unzufriedene Nutzer springen schnell ab.',
      ],
    },
    ai_agents: {
      category: 'KI-Infrastruktur',
      title: 'KI-Agenten & Orchestrierung',
      summary: 'Konfiguriere spezialisierte KI-Agenten, Routing-Hubs und KI-Betrieb für automatisierten Studio-Output.',
      whatItDoes: 'Unter „KI & Ops“ verwaltest du KI-Worker, Modell-Prioritäten und den automatischen Betrieb für Live-Produkte.',
      whyItMatters: 'Saubere Orchestrierung verhindert Stillstand bei vollem 5-Std.-Kontingent durch nahtloses Failover auf Backup-Konten.',
      steps: [
        'Öffne „KI & Ops“ in der unteren Leiste.',
        'Prüfe aktive Konten, Prioritätsreihenfolge und Failover-Schalter.',
        'Weise passende Modelle für Coding, Review und Live-Produktbetrieb zu.',
      ],
      rules: [
        'Konten mit Priorität #1 übernehmen zuerst; bei aktiviertem Failover springen Reservekonten ein.',
        'Aktive KI-Operationen auf Live-Produkten verbrauchen laufend Tokens für automatische Qualität und Support.',
      ],
      mistakes: [
        'Ein blockiertes Konto einfach deaktiviert zu lassen, ohne die Ursache (Kontingent, API-Guthaben oder Monatslimit) zu prüfen.',
      ],
    },
    providers_models: {
      category: 'KI-Infrastruktur',
      title: 'Anbieter, Tarife & KI-Modelle',
      summary: 'Verstehe den Unterschied zwischen KI-Anbietern, Abo- vs. Pay-as-you-go-API-Tarifen und spezialisierten Modellen.',
      whatItDoes: 'Anbieter stellen Konten und Tarife bereit; jeder Tarif schaltet bestimmte Modell-Engines frei (Schnell, Coding, Reasoning, Multimodal).',
      whyItMatters: 'Die richtige Modellstärke pro Projekt maximiert die Marge: schnelle Modelle sparen bei einfachen Aufgaben, starke Coder glänzen bei Flaggschiffen.',
      steps: [
        'Öffne „KI & Ops“ und durchstöbere den Anbieter- & Kontenkatalog.',
        'Vergleiche Fixpreis-Abos (planbare 5-Std.- & Wochenpools) mit Pay-as-you-go-APIs (flexibles Prepaid-Guthaben).',
        'Vergleiche in der Modell-Leiste Geschwindigkeit, Coding-Stärke und Token-Preise.',
      ],
      rules: [
        'Abo-Konten regenerieren sich in festen 5-Stunden- und 7-Tage-Zyklen.',
        'Pay-as-you-go-API-Konten buchen direkt vom Prepaid-Guthaben ab und beachten dein Monatslimit.',
      ],
      mistakes: [
        'Anzunehmen, dass ein Pay-as-you-go-API-Konto nach Erreichen des Monatslimits weiterläuft.',
      ],
    },
    tokens_api_credit: {
      category: 'KI-Infrastruktur',
      title: 'Tokens, Kontingente, API-Guthaben & Wiederherstellung',
      summary: 'Meistere 5-Std.-Kontingente, Wochenpools, Prepaid-API-Guthaben, Monatslimits und sofortige Projekt-Fortsetzung.',
      whatItDoes: 'Jede KI-Anfrage verbraucht Input- und Output-Tokens. Das Studio protokolliert Verbrauch, Abrechnungsstatus und Pausengründe live.',
      whyItMatters: 'Wer den Pausengrund kennt, behebt die Blockade mit einem Klick – Aufladen, Monatslimit erhöhen oder Konto wechseln.',
      steps: [
        'Klicke im oberen HUD auf den KI-Kapazitäts-Chip, sobald eine Warnung oder rote Blockade erscheint.',
        'Prüfe 5-Std.-Kontingent, Wochenpool, Prepaid-Guthaben und Monatslimit.',
        'Bei $0 Guthaben aufladen; wenn Monatsausgaben das Limit erreichen, die Monatslimit-Stufe erhöhen.',
        'Pausierte Projekte laufen automatisch weiter, sobald ihr Konto wieder freigegeben ist.',
      ],
      rules: [
        'Ein Pay-as-you-go-API-Konto benötigt BEIDES: Prepaid-Guthaben > $0 UND Monatsausgaben < Monatslimit.',
        'Auto-Aufladung kann Guthaben unter $25 automatisch aus dem Studio-Bargeld auffüllen.',
        'Das Umschalten eines pausierten Projekts auf ein gesundes Konto setzt die Arbeit sofort fort.',
      ],
      mistakes: [
        'Prepaid-Guthaben aufzuladen und zu übersehen, dass die Monatsausgaben bereits am Monatslimit stehen.',
      ],
    },
    product_business: {
      category: 'Wachstum & Finanzen',
      title: 'Produkte, Versionen, Bewertungen & Betrieb',
      summary: 'Verwalte dein Live-Portfolio, analysiere Bewertungen, veröffentliche Upgrades, nutze Rollbacks und KI-Betrieb.',
      whatItDoes: 'Das Fenster „Produkte“ ist dein Cockpit für jedes Release – mit aktiven Nutzern, zahlenden Kunden, Reviews und Token-ROI.',
      whyItMatters: 'Starke Studios bleiben nicht bei v1.0 stehen: Gezielte Iteration auf Basis echter Beschwerden schafft profitable Flaggschiffe.',
      steps: [
        'Öffne „Produkte“ in der unteren Leiste und wähle ein aktives Produkt.',
        'Prüfe die 4 Haupt-KPIs: KI-Qualität, Öffentliche Bewertung, Aktive Nutzer sowie Tokens & Kosten.',
        'Sieh dir Kundenbeschwerden an und klicke auf „Upgrade erstellen“, um Top-Probleme zu lösen.',
        'Nutze „Versionen & Rollback“, falls du ein Release vergleichen oder zurücksetzen möchtest.',
      ],
      rules: [
        'Interne KI-Qualität und öffentliche Nutzerbewertung sind getrennte Kennzahlen – beide zählen langfristig.',
        'Archivieren beendet den Betrieb sauber, ohne die Umsatzhistorie zu löschen.',
      ],
      mistakes: [
        '10 ungepflegte v1.0-Apps zu launchen statt 2–3 stark bewertete Flaggschiff-Produkte auszubauen.',
      ],
    },
    finance_ledger: {
      category: 'Wachstum & Finanzen',
      title: 'Finanzbuch & Cashflow',
      summary: 'Prüfe jeden verdienten und ausgegebenen Betrag aus Jobs, Produkt-Abos, KI-Rechnungen, Hosting und Upgrades.',
      whatItDoes: 'Ein Klick auf dein Bargeld im oberen HUD öffnet das Finanzbuch mit Kategorien, Gewinntrends und Buchungsprotokoll.',
      whyItMatters: 'So erkennst du frühzeitig, ob KI- oder Serverkosten die Einnahmen übersteigen, bevor das Kapital knapp wird.',
      steps: [
        'Klicke jederzeit auf deinen Kontostand im oberen HUD, um das Finanzbuch zu öffnen.',
        'Filtere Einnahmen vs. Ausgaben und prüfe laufende Fixkosten (Miete, Abos, Hosting).',
        'Vergleiche deinen täglichen Netto-Cashflow mit anstehenden Upgrade-Kosten vor jedem Kauf.',
      ],
      rules: [
        'Jede Transaktion – inklusive API-Aufladungen und Auto-Aufladungen – wird mit genauem Zeitstempel erfasst.',
        'Positiver laufender Produktgewinn ist der Meilenstein, um manuelle Jobs hinter dir zu lassen.',
      ],
      mistakes: [
        'Alle Reserven kurz vor fälligen KI-Abo- oder Mietzahlungen für ein Upgrade auszugeben.',
      ],
    },
    marketing: {
      category: 'Wachstum & Finanzen',
      title: 'Marketing & Nutzergewinnung',
      summary: 'Starte gezielte Kampagnen je Produkt für mehr aktive Nutzer, zahlende Kunden und Studio-Reputation.',
      whatItDoes: 'Im Tab „Business & Marketing“ jedes Live-Produkts startest du Wachstumskampagnen passend zu Budget und Produktreife.',
      whyItMatters: 'Selbst ein 99/100-Produkt wächst ohne Sichtbarkeit langsam – kluges Marketing vervielfacht den ROI starker Releases.',
      steps: [
        'Öffne „Produkte“, wähle ein ausgereiftes Produkt und wechsle zu „Business & Marketing“.',
        'Prüfe vor großen Kampagnen deine Serverkapazität unter „Studio → Server & Hosting“.',
        'Starte die Kampagne und beobachte das Wachstum aktiver und zahlender Nutzer.',
      ],
      rules: [
        'Höhere Sternebewertungen verbessern die Marketing-Conversion deutlich.',
        'Kampagnenkosten werden vorab abgebucht und im Finanzbuch verbucht.',
      ],
      mistakes: [
        'Ein fehlerhaftes Produkt mit schwacher Bewertung stark zu bewerben – neue Nutzer vergeben schlechte Reviews und schaden dem Ruf.',
      ],
    },
    academy: {
      category: 'Meisterschaft & System',
      title: 'Skill-Akademie, Labore & Glossar-Videos',
      summary: 'Baue praxisnahe KI-Kompetenz in 5 Akademien, 6 interaktiven Laboren und 15 Erklärvideos auf.',
      whatItDoes: 'Die Akademie kombiniert praktische Studio-XP mit strukturierten Kursen, Token-/Router-Simulationen und kurzen Konzeptvideos.',
      whyItMatters: 'Höhere Gründer-Skills (Design, Technik, Produkt, Business, KI-Handwerk) steigern direkt Projektqualität, Tempo und Spezialfunktionen.',
      steps: [
        'Öffne „Akademie“ über die untere Leiste.',
        'Wechsle zwischen 5 Lern-Akademien, Skill-Profil & XP, Interaktiven Laboren und Glossar-Videos.',
        'Sieh dir beliebige 16:9-Erklärvideos an, um reale KI-Architektur sicher zu beherrschen.',
      ],
      rules: [
        'Praxis schafft Meisterschaft: Echte Releases bringen neben Lektionen ebenfalls wertvolle XP.',
        'Passende Glossar-Videos kannst du auch direkt aus den Themen dieses Guide-Centers starten.',
      ],
      mistakes: [
        'Die interaktiven Labore beim ersten Einstieg in Tokens, Kontextfenster und Routing zu überspringen.',
      ],
    },
    saves_settings: {
      category: 'Meisterschaft & System',
      title: 'Speicherstände, Spieltempo, Sprache & Einstellungen',
      summary: 'Steuere das Spieltempo, wechsle jederzeit zwischen 15 Sprachen und 23 Währungen, verwalte Speicherstände und starte sicher neu.',
      whatItDoes: 'Oberes HUD, Uhr-Cluster unten rechts und Pausenmenü (Esc) bündeln alle Systemfunktionen übersichtlich ohne das Spielfeld zu überladen.',
      whyItMatters: 'Klare Trennung schützt vor versehentlichem Zurücksetzen und erlaubt freies Experimentieren mit mehreren Spielständen.',
      steps: [
        'Nutze die Uhr unten rechts für Pause, Tempo (0,5x–4x) oder Schlafen zur Energieregeneration.',
        'Drücke Esc oder das Menü-Symbol oben rechts zum Speichern, Laden, Öffnen des Guide-Centers oder Zurücksetzen.',
        'Wechsle Sprache oder Ton sofort in der oberen Leiste und wähle in den Einstellungen unabhängig deine Anzeigewährung.',
      ],
      rules: [
        'Autosave läuft regelmäßig; zusätzliche manuelle Speicherstände lassen sich im Pausenmenü anlegen.',
        'Esc schließt offene Fenster oder öffnet das Pausenmenü.',
      ],
      mistakes: [
        'Vor dem Test einer riskanten Expansionsstrategie keinen manuellen Backup-Spielstand anzulegen.',
      ],
    },
  },
  walkthroughs: {
    walkthrough_first_job: {
      title: 'Deine erste Schicht & das Kern-HUD',
      steps: {
        fj_top_hud: {
          title: 'Die 3 wichtigsten Studio-Indikatoren',
          instruction: 'Die obere Leiste zeigt Kontostand, KI-Kapazität und Energie auf einen Blick. Achte bei Schichten auf deine Energie.',
          tip: 'Ein Klick auf das Bargeld öffnet jederzeit dein Finanzbuch.',
        },
        fj_open_jobs: {
          title: 'Jobs-Panel öffnen',
          instruction: 'Klicke unten auf „Jobs“, um Teilzeitschichten und Freelance-Aufträge für dein Startkapital zu sehen.',
        },
        fj_time_sleep: {
          title: 'Spieltempo & Schlafen steuern',
          instruction: 'Nutze den Uhr-Bereich unten rechts zum Pausieren, Beschleunigen (bis 4x) oder Schlafen bei niedriger Energie.',
          tip: 'Du kannst diese Führung jederzeit über „Guide“ in der oberen Leiste neu starten.',
        },
      },
    },
    walkthrough_workshop_upgrade: {
      title: 'Studio, Hardware & Virtuelle Pods ausbauen',
      steps: {
        wu_open_studio: {
          title: 'Studio-Kommandofenster öffnen',
          instruction: 'Klicke unten auf „Studio“, um Physischen Raum, Virtuelles Studio, Hardware-Upgrades und Server-Hosting zu verwalten.',
        },
        wu_review_studio_window: {
          title: 'Kontexthilfe in jedem Panel',
          instruction: 'Jedes Hauptfenster hat oben einen „? Guide“-Button, der direkt zum passenden Themenartikel springt.',
          tip: 'Frühe QA- und Workstation-Upgrades verbessern die Bewertung jedes künftigen Projekts.',
        },
        wu_check_cash: {
          title: 'Upgrades mit dem Cashflow abgleichen',
          instruction: 'Klicke vor dem Kauf größerer Büros oder Serverstufen auf dein Bargeld, um tragbare Fixkosten sicherzustellen.',
        },
      },
    },
    walkthrough_create_product: {
      title: 'Erstes KI-Produkt starten & ausliefern',
      steps: {
        cp_check_ai: {
          title: 'Zuerst KI-Kapazität prüfen',
          instruction: 'Prüfe die KI-Kapazität oben. Bei „Kein Tarif“ oder roter Blockade anklicken, um ein Konto zu aktivieren oder aufzuladen.',
        },
        cp_open_build: {
          title: 'Entwicklung (Produkt-Pipeline) öffnen',
          instruction: 'Klicke unten auf „Entwicklung“, starte ein neues Softwareprojekt und verfolge alle 10 Engineering-Phasen.',
        },
        cp_open_products: {
          title: 'Live-Releases in „Produkte“ verwalten',
          instruction: 'Nach Abschluss der Auslieferung findest du unter „Produkte“ Bewertungen, Beschwerden, Marketing und v2.0-Upgrades.',
        },
      },
    },
    walkthrough_ai_accounts: {
      title: 'KI-Konten, API-Guthaben & Wiederherstellung',
      steps: {
        ai_hud_chip: {
          title: 'Live-KI-Status & Blockade-Anzeige',
          instruction: 'Fahre über KI-Kapazität für 5-Std.-Kontingent, Wochenpool, Guthaben und Monatslimit; ein Klick öffnet die Verwaltung.',
        },
        ai_dock_ops: {
          title: 'KI & Ops Kontrollzentrum',
          instruction: 'Konfiguriere unter „KI & Ops“ Abos, Prepaid-API-Guthaben, Monatslimits und Prioritäts-Failover.',
          tip: 'Pausiert ein Projekt wegen Guthaben oder Monatslimit, läuft es nach Aufladung oder Limit-Erhöhung automatisch weiter.',
        },
        ai_academy_videos: {
          title: 'Tokens & Routing in der Akademie meistern',
          instruction: 'In der „Akademie“ warten 6 interaktive Labore und 15 Erklärvideos zu Tokens, Kontextfenstern und Load Balancing.',
        },
      },
    },
    walkthrough_finance_business: {
      title: 'Cashflow, Reviews & Wachstum verfolgen',
      steps: {
        fb_ledger: {
          title: 'Finanzbuch prüfen',
          instruction: 'Klicke im oberen HUD auf deinen Kontostand, um Tagesumsätze, API-Rechnungen, Miete, Server und Nettogewinn zu prüfen.',
        },
        fb_products: {
          title: 'Umsatz unter „Produkte“ steigern',
          instruction: 'Öffne „Produkte“ für Marketingkampagnen und Nutzerbewertungen, um Feedback in lukrative Upgrades zu verwandeln.',
        },
        fb_guide_btn: {
          title: 'Jederzeit zurück ins Guide-Center',
          instruction: 'Nutze oben rechts den „Guide“-Button für strukturierte Anleitungen, Glossar-Videos oder eine weitere Live-Führung.',
        },
      },
    },
  },
};
