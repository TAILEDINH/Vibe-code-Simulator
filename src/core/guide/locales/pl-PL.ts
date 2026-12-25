import type { GuideLocaleBundle } from '../types';

export const GUIDE_PL_PL: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Centrum przewodników',
    headerTitle: 'Centrum przewodników i interaktywne poradniki',
    headerSubtitle: '{topics} tematów prowadzenia studia · ukończono {completed}/{total} przewodników na żywo',
    closeBtn: 'Zamknij',
    searchPlaceholder: 'Szukaj tematów, tokenów, studia...',
    emptySearch: 'Brak pasujących tematów przewodnika.',
    walkthroughCompletedTooltip: 'Przewodnik na żywo ukończony',
    walkthroughAvailableTooltip: 'Dostępny przewodnik interaktywny',
    startWalkthrough: 'Uruchom przewodnik na żywo',
    replayWalkthrough: 'Powtórz przewodnik na żywo',
    watchConceptVideo: 'Obejrzyj wideo wyjaśniające',
    whatItDoesHeading: 'Co robi ten system?',
    whyItMattersHeading: 'Dlaczego to ważne?',
    stepsHeading: 'Instrukcja krok po kroku',
    rulesHeading: 'Najważniejsze zasady',
    mistakesHeading: 'Częste błędy do uniknięcia',
    relatedTopicsHeading: 'Powiązane tematy',
    walkthroughBadge: 'Przewodnik na żywo · Krok {step}/{total}',
    walkthroughExitTooltip: 'Wyjdź z przewodnika (Esc)',
    walkthroughOpenTargetPanel: 'Otwórz docelowy panel',
    walkthroughBack: 'Wstecz',
    walkthroughNext: 'Dalej',
    walkthroughFinish: 'Zakończ',
    hintGuideBtn: 'Poradnik',
    hintDismissTooltip: 'Ukryj wskazówkę',
    windowGuideBtn: 'Poradnik',
    windowGuideTooltip: 'Otwórz przewodnik dla tego panelu',
    objectiveLabel: 'Cel',
    objectiveOpenGuideAria: 'Otwórz przewodnik celu',
    glossaryExplainerBadge: 'Wideo wyjaśniające 16:9',
    glossaryTakeawaysHeading: 'Praktyczne wnioski dla studia',
  },
  windowHints: {
    work: 'Wykonuj zlecenia, aby zebrać kapitał początkowy, a potem przejdź do skalowalnych produktów AI.',
    development: 'Wybierz zakres projektu i sprawne konto AI — potok produkcyjny automatycznie przejdzie przez 10 etapów.',
    products: 'Analizuj oceny publiczne i najczęstsze skargi klientów, aby planować opłacalne aktualizacje i marketing.',
    ai_agents: 'Kontroluj limit 5h, pulę tygodniową, saldo API prepaid i limit miesięczny — wstrzymane projekty wznawiają się automatycznie.',
    studio: 'Rozbudowuj przestrzeń fizyczną, wirtualne studio, sprzęt i serwery wraz ze wzrostem liczby użytkowników.',
    academy: 'Łącz praktyczne XP ze studia z 6 interaktywnymi laboratoriami i 15 filmami wyjaśniającymi.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Demo ukończone — wydano 2/2 produkty',
    demoCompleteDetail: 'Stworzyłeś i wydałeś dwa produkty! Przejrzyj raporty lub dodaj pełną wersję gry do listy życzeń Steam.',
    demoCompleteCta: 'Przejrzyj produkty i raporty',
    activeProduct1Title: 'Rozwijaj produkt nr 1: {title}',
    activeProduct2Title: 'Zbuduj i wydaj produkt nr 2: {title}',
    activeProductDetail: 'Pokieruj planowaniem, UI/UX, wdrożeniem, poprawkami QA i decyzjami wydawniczymi aż do premiery.',
    activeProductCta: 'Otwórz aktywny projekt',
    firstProductTitle: 'Stwórz i wydaj pierwszą stronę lub aplikację mobilną',
    firstProductDetail: 'Wybierz pomysł na stronę lub aplikację, wskaż konto i model AI oraz rozpocznij produkt nr 1.',
    firstProductCta: 'Otwórz pomysły produktów',
    academyLessonDetail: 'Ukończ jedną wybraną lekcję Akademii, aby wzmocnić umiejętności Design, Technika, Produkt, Biznes lub AI przed produktem nr 2.',
    secondProductTitle: 'Zbuduj i wydaj drugą stronę lub aplikację mobilną',
    secondProductDetail: 'Wykorzystaj doświadczenia z produktu nr 1, aby wydać drugi produkt i ukończyć wersję Demo.',
  },
  academyNav: {
    tabHub: '5 akademii nauki',
    tabSkills: 'Profil umiejętności i XP',
    tabLabs: 'Interaktywne laboratoria (6)',
    tabGlossary: 'Wideo-słownik pojęć ({count})',
    lessonsCompleted: 'Ukończone lekcje',
    openPracticalAcademies: 'Otwórz 5 akademii',
  },
  topics: {
    getting_started: {
      category: 'Główna pętla',
      title: 'Pierwsze kroki i główna pętla',
      summary: 'Poznaj sposób, w jaki praca dorywcza, ulepszenia studia, zasoby AI i premiery budują stabilny startup AI.',
      whatItDoes: 'Vibe Code Simulator odwzorowuje całą drogę od freelancera po zautomatyzowane wieloagentowe studio produktów AI.',
      whyItMatters: 'Wczesna gotówka opłaca pierwszy plan AI i ulepszenia warsztatu, odblokowując autonomiczną produkcję i stałe przychody.',
      steps: [
        'Bierz zmiany w panelu „Praca”, aby zdobyć kapitał startowy i pilnuj swojej energii.',
        'Aktywuj subskrypcję AI lub konto API w „AI i Ops”, aby projekty mogły działać.',
        'Rozpocznij pierwszy projekt w „Tworzeniu” i dostarcz go do zakładki „Produkty”.',
        'Monitoruj przepływ gotówki w „Księdze finansowej” i reinwestuj zyski w studio oraz marketing.',
      ],
      rules: [
        'Praca ręczna zużywa energię; odpoczynek lub sen w panelu zegara przywracają ją.',
        'Projekty postępują ciągle, gdy czas symulacji biegnie (0,5x–4x) i dostępny jest limit AI.',
        'Górny pasek HUD zawsze podsumowuje kondycję studia: Gotówka, Moc AI i Energia.',
      ],
      mistakes: [
        'Zostawianie symulacji na pauzie w oczekiwaniu na postęp projektów lub wzrost przychodów.',
        'Wydawanie produktu bez sprawdzenia błędów QA i bez działań marketingowych.',
      ],
    },
    physical_space: {
      category: 'Świat i studio',
      title: 'Przestrzeń fizyczna i mapa studia',
      summary: 'Twoje studio 2.5D rośnie od ciasnego biurka w pokoju po pełny kampus wraz z rozbudową lokalu.',
      whatItDoes: 'Przestrzeń fizyczna określa poziom studia, liczbę stanowisk oraz wygląd głównej mapy.',
      whyItMatters: 'Rozbudowa lokalu usuwa ograniczenia sprzętowe, podnosi prestiż i odblokowuje większe zaplecze.',
      steps: [
        'Otwórz „Studio” na dolnym pasku i wybierz zakładkę „Przestrzeń fizyczna”.',
        'Sprawdź wymagania finansowe i kamienie milowe kolejnego poziomu lokalu.',
        'Kliknij „Ulepsz”, gdy będziesz gotów — mapa 2.5D zaktualizuje się natychmiast.',
      ],
      rules: [
        'Większe lokale zwiększają stały miesięczny czynsz w księdze finansowej.',
        'Gdy okna są zamknięte, możesz swobodnie przesuwać i przybliżać mapę 2.5D.',
      ],
      mistakes: [
        'Przeprowadzka do drogiego biura, zanim stały przychód z produktów pokryje miesięczny czynsz.',
      ],
    },
    jobs_daily_life: {
      category: 'Główna pętla',
      title: 'Praca, energia i codzienność',
      summary: 'Zdobądź pewny kapitał startowy dzięki zmianom, zleceniom freelance i mądremu zarządzaniu energią.',
      whatItDoes: 'Panel „Praca” oferuje natychmiast płatne zadania, zamieniające czas i energię założyciela na gotówkę oraz XP.',
      whyItMatters: 'Gdy studio nie ma jeszcze stałych przychodów lub gotówka spada, zlecenia chronią przed bankructwem bez długów.',
      steps: [
        'Otwórz „Pracę” z dolnego paska nawigacji.',
        'Wybierz zmianę lub zlecenie freelance dopasowane do energii i umiejętności.',
        'Obserwuj pasek energii u góry i korzystaj ze „Snu”, gdy energia się wyczerpie.',
      ],
      rules: [
        'Ręczna praca zużywa energię; sen przenosi do następnego poranka i w pełni ją odnawia.',
        'Wyższe umiejętności i reputacja odblokowują lepiej płatne kontrakty.',
      ],
      mistakes: [
        'Wykonywanie wyłącznie pracy ręcznej zamiast przejścia na skalowalne produkty AI.',
      ],
    },
    ai_factory_hq: {
      category: 'Świat i studio',
      title: 'Siedziba Vibe Studio i organizacja',
      summary: 'Rozwiń jednoosobowe biurko w zgrane działy AI ze specjalizacjami i nadzorem jakości.',
      whatItDoes: 'Siedziba Vibe Studio łączy sprzęt, wirtualne moduły działów i agentów AI w jedną linię produkcyjną.',
      whyItMatters: 'Zgrane działy szybciej tworzą lepsze produkty i ograniczają usterki po premierze.',
      steps: [
        'Rozbudowuj przestrzeń fizyczną oraz poziomy Wirtualnego Studia w oknie „Studio”.',
        'Przydziel agentów i zasady routingu w sekcji „AI i Ops”.',
        'Korzystaj z bramek zatwierdzania przez człowieka w kluczowych momentach.',
      ],
      rules: [
        'Wydajność działów zależy zarówno od ról agentów, jak i aktywnej puli kont AI.',
        'Otwórz Mapę wirtualną w „Studiu”, aby zobaczyć aktywny układ organizacji.',
      ],
      mistakes: [
        'Uruchamianie zbyt wielu jednoczesnych agentów na jednym koncie o niskim limicie bez przełączania awaryjnego.',
      ],
    },
    virtual_studio: {
      category: 'Świat i studio',
      title: 'Wirtualne studio i moduły działów',
      summary: 'Odblokuj wirtualne piętra porządkujące działy Rozwoju, Designu, Badań, QA, Marketingu i Strategii.',
      whatItDoes: 'Etapy Wirtualnego Studia rozwijają strukturę AI od kompaktowego modułu dowodzenia po 6-działową centralę.',
      whyItMatters: 'Każdy etap daje premie koordynacji działowej i poprawia współpracę wielu agentów.',
      steps: [
        'Otwórz „Studio” i kliknij zakładkę „Wirtualne studio”.',
        'Sprawdź koszt kolejnego etapu i odblokowywane moduły działów.',
        'Odblokowuj etapy po kolei i otwórz Mapę wirtualną, aby podejrzeć aktywne stanowiska.',
      ],
      rules: [
        'Etapy wirtualne odblokowują się kolejno (Etap 0 → 1 → 2 → 3).',
        'Ulepszenia Wirtualnego Studia to jednorazowa inwestycja zachowywana na stałe.',
      ],
      mistakes: [
        'Odblokowanie wirtualnych modułów bez przypisania aktywnych agentów w „AI i Ops”.',
      ],
    },
    build_studio: {
      category: 'Świat i studio',
      title: 'Build Studio: izometryczna budowa 32×32',
      summary: 'Projektuj pokoje, wstawiaj drzwi i okna, urządzaj stanowiska i przypisuj działy AI na siatce 32×32.',
      whatItDoes: 'Build Studio składa się z 3 stref: górnego paska konstrukcji, lewego katalogu 6 kategorii z filtrami oraz prawego inspektora kontekstowego.',
      whyItMatters: 'Agenci AI potrzebują dostępnych drzwi, przypisanych pomieszczeń i drożnych stanowisk, by pracować z pełną wydajnością.',
      steps: [
        'Użyj górnego paska (Pokój, Ściana, Drzwi, Okno, Podłoga) lub zakładki Konstrukcja, by wyznaczyć pomieszczenia i wejścia na działce 32×32.',
        'Przeglądaj Meble, Sprzęt, Media i Dekoracje w lewym katalogu (filtruj według funkcji lub działu) i podglądaj je na siatce.',
        'Naciśnij R (lub Obróć), by ustawić kierunek. Zielone pola oznaczają poprawne miejsce, czerwone ostrzegają przed kolizją.',
        'Narzędziem Wybór edytuj obiekty (Przesuń, Obróć o 90°, Sprzedaj za 70% zwrotu) lub pokoje (Dział, podłoga/ściany, rozmiar, podział/łączenie).',
      ],
      rules: [
        'Warstwy mają znaczenie: obiekty podłogowe wymagają wolnej podłogi, monitory/laptopy trafiają na biurka, ścienne na ściany, a dywany pod meble.',
        'Sprzedaż ustawionego obiektu od razu zwraca 70% ceny; Cofnij / Ponów (Ctrl+Z / Ctrl+Y) ułatwia bezpieczne testy układu.',
        'Pierwsze naciśnięcie Esc anuluje wybór/stawianie, a drugie Esc (lub Gotowe) zamyka Build Studio.',
      ],
      mistakes: [
        'Zbudowanie zamkniętego pokoju bez żadnych drzwi — agenci nie będą mogli do niego wejść.',
        'Stawianie biurek tuż przy drzwiach i blokowanie pola dostępu przed stanowiskiem.',
      ],
    },
    workshops_upgrades: {
      category: 'Świat i studio',
      title: 'Warsztaty, sprzęt i hosting serwerów',
      summary: 'Inwestuj w sprzęt i hosting, aby podnieść jakość produkcji, tempo oraz limit aktywnych użytkowników.',
      whatItDoes: 'Ulepszenia studia zapewniają stałe premie inżynieryjne (stanowiska QA, stacje robocze), a serwery obsługują ruch na żywo.',
      whyItMatters: 'Brak mocy serwerowej powoduje awarie i słabe oceny przy popularnych aplikacjach, a sprzęt wzmacnia każdy kolejny projekt.',
      steps: [
        'Otwórz „Studio” i przełączaj się między „Ulepszeniami studia” a „Serwerami i hostingiem”.',
        'Kupuj wcześnie opłacalne ulepszenia, takie jak QA i stanowiska pracy.',
        'Podczas kampanii marketingowych kontroluj obciążenie serwerów względem aktywnych użytkowników.',
      ],
      rules: [
        'Każde ulepszenie trwale podnosi przypisaną statystykę studia (jakość, szybkość, niezawodność lub pojemność).',
        'Wyższe pakiety serwerowe wiążą się ze stałymi kosztami zapisywanymi w księdze finansowej.',
      ],
      mistakes: [
        'Uruchamianie dużych kampanii marketingowych, gdy serwery są prawie w pełni obciążone.',
      ],
    },
    product_development: {
      category: 'Tworzenie i wydania',
      title: 'Potok rozwoju produktu',
      summary: 'Prowadź projekty przez 10 realistycznych etapów inżynierii — od wymagań i architektury po QA i dostawę.',
      whatItDoes: 'Okno „Tworzenie” uruchamia potoki, w których modele AI realizują kolejne fazy, budują jakość i wyłapują błędy przed premierą.',
      whyItMatters: 'Wysoka jakość wewnętrzna i brak otwartych błędów przekładają się bezpośrednio na oceny 4,5★–5,0★, retencję i przychody.',
      steps: [
        'Otwórz „Tworzenie” na dolnym pasku i zacznij nowy projekt lub aktualizację istniejącego produktu.',
        'Wybierz typ produktu, grupę docelową, zakres funkcji oraz aktywne konto i model AI.',
        'Śledź postęp 10 etapów; po wyczerpaniu limitu zmień konto lub doładuj kredyty, aby kontynuować.',
        'Zakończ Dostawę, by opublikować wydanie w portfolio „Produkty”.',
      ],
      rules: [
        'Modele programistyczne i rozumujące dają wyższą jakość i mniej usterek w fazach kodu i poprawek.',
        'Każda wersja produktu zapisuje własny koszt tokenów, ocenę jakości i historię błędów.',
      ],
      mistakes: [
        'Wybór zbyt słabego taniego modelu do złożonej architektury i późniejsze przepalanie tokenów na poprawki.',
      ],
    },
    audience_features: {
      category: 'Tworzenie i wydania',
      title: 'Dopasowanie do odbiorców i funkcje',
      summary: 'Dopasuj kategorię, styl wizualny i zestaw funkcji do tego, czego naprawdę oczekują Twoi użytkownicy.',
      whatItDoes: 'Decyzje przy starcie i aktualizacjach kształtują przewidywaną satysfakcję, zużycie tokenów oraz potencjał zarobkowy.',
      whyItMatters: 'Zbyt szeroki zakres na początku szybko drenuje gotówkę i limity; celowane aktualizacje z opinii klientów dają najlepszy zwrot.',
      steps: [
        'W v1.0 postaw na zwięzłe MVP, aby szybko wydać aplikację i zebrać opinie.',
        'Po premierze przejrzyj Opinie użytkowników i kluczowe skargi klientów w „Produktach”.',
        'Kliknij „Utwórz aktualizację” dla najważniejszych skarg, by wydać wyżej ocenianą v2.0+.',
      ],
      rules: [
        'Większa liczba funkcji podnosi zużycie tokenów i złożoność wszystkich 10 etapów.',
        'Rozwiązywanie powtarzających się skarg jednocześnie podnosi gwiazdki i utrzymanie użytkowników.',
      ],
      mistakes: [
        'Ignorowanie skarg klientów przy dużych wydatkach na marketing — niezadowoleni użytkownicy szybko odchodzą.',
      ],
    },
    ai_agents: {
      category: 'Infrastruktura AI',
      title: 'Agenci AI i orkiestracja',
      summary: 'Konfiguruj wyspecjalizowanych agentów AI, routing i operacje po premierze, aby automatyzować studio.',
      whatItDoes: 'Panel „AI i Ops” pozwala zarządzać pracownikami AI, priorytetami modeli i automatyczną obsługą działających produktów.',
      whyItMatters: 'Dobra orkiestracja eliminuje przestoje po wyczerpaniu limitu 5h dzięki płynnej przesiadce na konto zapasowe.',
      steps: [
        'Otwórz „AI i Ops” z dolnego paska.',
        'Sprawdź aktywne konta, kolejność priorytetów i przełączniki failover.',
        'Przypisz właściwe modele do programowania, recenzji i bieżących operacji produktowych.',
      ],
      rules: [
        'Konta o priorytecie #1 obsługują ruch jako pierwsze; konta zapasowe przejmują go przy włączonym failover.',
        'Aktywne operacje AI na wydanych produktach stale zużywają tokeny w zamian za jakość i wsparcie.',
      ],
      mistakes: [
        'Zostawianie zablokowanego konta bez sprawdzenia przyczyny (limit 5h, saldo API czy limit miesięczny).',
      ],
    },
    providers_models: {
      category: 'Infrastruktura AI',
      title: 'Dostawcy, plany i modele AI',
      summary: 'Zrozum różnicę między dostawcami AI, subskrypcją a API płatnym za użycie oraz wyspecjalizowanymi modelami.',
      whatItDoes: 'Dostawcy udostępniają konta i plany rozliczeniowe; każdy plan odblokowuje wybrane modele (Szybkie, Kodujące, Rozumujące, Multimodalne).',
      whyItMatters: 'Dopasowanie mocy modelu do trudności projektu zwiększa marżę: szybkie oszczędzają przy prostych zadaniach, mocne błyszczą w flagowcach.',
      steps: [
        'Otwórz „AI i Ops” i przejrzyj katalog Dostawców i Kont.',
        'Porównaj stałe subskrypcje (przewidywalne pule 5h + tydzień) z API Pay-As-You-Go (elastyczne doładowania).',
        'Porównuj szybkość, jakość kodu i cenę tokenów na pasku wyboru modeli.',
      ],
      rules: [
        'Konta subskrypcyjne odnawiają się w cyklach 5-godzinnych i 7-dniowych.',
        'Konta API Pay-As-You-Go pobierają opłatę z salda prepaid i respektują miesięczny limit wydatków.',
      ],
      mistakes: [
        'Zakładanie, że konto API może dalej wydawać środki po osiągnięciu miesięcznego limitu wydatków.',
      ],
    },
    tokens_api_credit: {
      category: 'Infrastruktura AI',
      title: 'Tokeny, limity, saldo API i wznowienie',
      summary: 'Opanuj limity 5h, pule tygodniowe, saldo API prepaid, limity miesięczne i natychmiastowe wznawianie projektów.',
      whatItDoes: 'Każde zapytanie AI zużywa tokeny wejściowe i wyjściowe. Studio na bieżąco śledzi zużycie, rozliczenia i powody wstrzymania.',
      whyItMatters: 'Znając powód pauzy, usuniesz blokadę jednym kliknięciem: Doładuj, Podnieś limit miesięczny lub Zmień konto.',
      steps: [
        'Kliknij wskaźnik Mocy AI na górnym pasku HUD, gdy zobaczysz ostrzeżenie lub czerwoną blokadę.',
        'Sprawdź status konta: limit 5h, pulę tygodniową, saldo prepaid i limit miesięczny.',
        'Gdy saldo wynosi $0 — doładuj; gdy wydatki miesięczne osiągnęły limit — zwiększ próg miesięczny.',
        'Wstrzymane projekty automatycznie wznowią pracę, gdy przypisane konto znów będzie gotowe.',
      ],
      rules: [
        'Konto API Pay-As-You-Go wymaga OBU warunków: Saldo prepaid > $0 ORAZ Wydatki w miesiącu < Limit miesięczny.',
        'Auto-doładowanie może automatycznie zasilić saldo z kasy studia, gdy spadnie poniżej $25.',
        'Przełączenie wstrzymanego projektu na inne sprawne konto wznawia pracę natychmiast.',
      ],
      mistakes: [
        'Doładowanie salda prepaid bez zauważenia, że miesięczne wydatki już osiągnęły limit miesięczny.',
      ],
    },
    product_business: {
      category: 'Wzrost i finanse',
      title: 'Produkty, wersje, opinie i operacje',
      summary: 'Zarządzaj wydanymi aplikacjami, sprawdzaj oceny, wydawaj aktualizacje, cofaj wersje i uruchamiaj operacje AI.',
      whatItDoes: 'Okno „Produkty” to centrum dowodzenia wszystkimi wydaniami: aktywni użytkownicy, płacący klienci, opinie i ROI tokenów.',
      whyItMatters: 'Dobre studia nie kończą na v1.0 — reagowanie na realne skargi zamienia skromną premierę w dochodowy hit.',
      steps: [
        'Otwórz „Produkty” na dolnym pasku i wybierz dowolną działającą aplikację.',
        'Sprawdź 4 kluczowe wskaźniki: Jakość AI, Ocena publiczna, Aktywni użytkownicy oraz Tokeny i koszt.',
        'Przejrzyj skargi klientów i kliknij „Utwórz aktualizację”, aby rozwiązać główne problemy.',
        'Skorzystaj z „Wersji i cofania”, jeśli musisz porównać lub przywrócić poprzednie wydanie.',
      ],
      rules: [
        'Wewnętrzna ocena jakości AI i publiczna ocena użytkowników to dwa różne wskaźniki — oba napędzają wzrost.',
        'Archiwizacja zamyka produkt czysto, bez usuwania jego historii przychodów.',
      ],
      mistakes: [
        'Wypuszczanie 10 porzuconych aplikacji v1.0 zamiast rozwijania 2–3 świetnie ocenianych flagowców.',
      ],
    },
    finance_ledger: {
      category: 'Wzrost i finanse',
      title: 'Księga finansowa i przepływ gotówki',
      summary: 'Kontroluj każdy przychód i wydatek: pracę, subskrypcje produktów, rachunki AI, hosting i ulepszenia.',
      whatItDoes: 'Kliknięcie salda gotówki na górnym pasku HUD otwiera księgę finansową z podziałem kategorii, zyskiem netto i dziennikiem transakcji.',
      whyItMatters: 'Wczesne wykrycie, czy koszty AI lub serwerów wyprzedzają przychody, chroni przed utratą płynności.',
      steps: [
        'Kliknij saldo gotówki w górnym HUD w dowolnym momencie, aby otworzyć księgę finansową.',
        'Filtruj przychody i koszty oraz sprawdzaj stałe opłaty miesięczne (czynsz, subskrypcje, serwery).',
        'Porównuj dzienny przepływ netto z ceną planowanych ulepszeń przed zakupem.',
      ],
      rules: [
        'Każda transakcja — w tym doładowania API i auto-doładowania — jest zapisywana z dokładnym czasem.',
        'Dodatni stały zysk z produktów to moment, w którym możesz odejść od pracy ręcznej.',
      ],
      mistakes: [
        'Wydanie całej gotówki na ulepszenie tuż przed pobraniem czynszu lub abonamentów AI.',
      ],
    },
    marketing: {
      category: 'Wzrost i finanse',
      title: 'Marketing i pozyskiwanie użytkowników',
      summary: 'Prowadź celowane kampanie w produktach, aby zwiększać bazę użytkowników, konwersję i reputację studia.',
      whatItDoes: 'W zakładce „Biznes i marketing” każdego wydanego produktu uruchomisz kampanie dopasowane do budżetu i dojrzałości aplikacji.',
      whyItMatters: 'Nawet produkt na 99/100 rośnie wolno bez zasięgu — mądry marketing wielokrotnie zwiększa ROI wysoko ocenianych wydań.',
      steps: [
        'Otwórz „Produkty”, wybierz dopracowany produkt i przejdź do „Biznes i marketing”.',
        'Przed dużą kampanią sprawdź zapas serwerów w „Studio → Serwery i hosting”.',
        'Uruchom kampanię i obserwuj wzrost liczby aktywnych oraz płacących użytkowników.',
      ],
      rules: [
        'Wyższe oceny gwiazdkowe wyraźnie poprawiają skuteczność kampanii marketingowych.',
        'Koszt kampanii jest pobierany z góry i trafia do księgi finansowej.',
      ],
      mistakes: [
        'Promowanie zabugowanego produktu o słabej ocenie — nowi gracze wystawiają negatywne opinie i psują reputację.',
      ],
    },
    academy: {
      category: 'Mistrzostwo i system',
      title: 'Akademia umiejętności, laboratoria i wideo',
      summary: 'Rozwijaj praktyczną inżynierię AI w 5 akademiach, 6 interaktywnych laboratoriach i 15 filmach wyjaśniających.',
      whatItDoes: 'Akademia łączy praktyczne XP ze studia z kursami, symulacjami tokenów/routingu oraz krótkimi filmami pojęciowymi.',
      whyItMatters: 'Wyższe umiejętności założyciela (Design, Technika, Produkt, Biznes, Rzemiosło AI) bezpośrednio zwiększają jakość i tempo projektów.',
      steps: [
        'Otwórz „Akademię” z dolnego paska.',
        'Przełączaj się między 5 akademiami, profilem umiejętności i XP, laboratoriami i wideo-słownikiem.',
        'Oglądaj filmy 16:9, aby pewnie opanować realną architekturę systemów AI.',
      ],
      rules: [
        'Praktyka czyni mistrza: wydawanie realnych produktów daje praktyczne XP równolegle z lekcjami.',
        'Powiązane filmy ze słownika można też otwierać bezpośrednio z tematów w tym Centrum przewodników.',
      ],
      mistakes: [
        'Pomijanie interaktywnych laboratoriów podczas nauki o tokenach, oknach kontekstu i routingu.',
      ],
    },
    saves_settings: {
      category: 'Mistrzostwo i system',
      title: 'Zapisy, tempo czasu, język i ustawienia',
      summary: 'Kontroluj prędkość symulacji, przełączaj 15 języków i 23 waluty w dowolnym momencie, zarządzaj zapisami i bezpiecznie resetuj grę.',
      whatItDoes: 'Górny HUD, panel zegara w prawym dolnym rogu oraz menu pauzy (Esc) porządkują ustawienia bez zaśmiecania ekranu.',
      whyItMatters: 'Przejrzyste oddzielenie opcji systemowych chroni przed przypadkowym resetem i pozwala testować strategie na wielu zapisach.',
      steps: [
        'Używaj panelu zegara w prawym dolnym rogu do pauzy, przyspieszania (0,5x–4x) lub snu dla regeneracji energii.',
        'Naciśnij Esc lub ikonę menu w prawym górnym rogu, by zapisać, wczytać, otworzyć Centrum przewodników lub zresetować grę.',
        'Zmieniaj język lub wyciszaj dźwięk bezpośrednio na górnym pasku, a w Ustawieniach wybierz niezależną walutę wyświetlania.',
      ],
      rules: [
        'Autozapis działa cyklicznie, a w menu pauzy możesz tworzyć ręczne zapisy zapasowe.',
        'Klawisz Esc zamyka otwarte okna lub otwiera menu pauzy.',
      ],
      mistakes: [
        'Brak ręcznej kopii zapasowej przed przetestowaniem ryzykownej strategii ekspansji.',
      ],
    },
  },
  walkthroughs: {
    walkthrough_first_job: {
      title: 'Pierwsza zmiana i podstawy HUD',
      steps: {
        fj_top_hud: {
          title: '3 główne wskaźniki studia',
          instruction: 'Górny pasek pokazuje jednym rzutem oka Gotówkę, Moc AI i Energię. Pilnuj energii podczas zmian.',
          tip: 'Kliknij gotówkę w dowolnym momencie, aby otworzyć księgę finansową.',
        },
        fj_open_jobs: {
          title: 'Otwórz panel Praca',
          instruction: 'Kliknij „Praca” na dolnym pasku, aby zobaczyć zmiany i zlecenia freelance na startowy kapitał.',
        },
        fj_time_sleep: {
          title: 'Tempo symulacji i sen',
          instruction: 'Zegar w prawym dolnym rogu pozwala pauzować, przyspieszać czas do 4x oraz spać przy niskiej energii.',
          tip: 'Ten przewodnik zawsze uruchomisz ponownie przyciskiem „Poradnik” na górnym pasku.',
        },
      },
    },
    walkthrough_workshop_upgrade: {
      title: 'Rozbudowa studia, sprzętu i modułów',
      steps: {
        wu_open_studio: {
          title: 'Otwórz okno Studio',
          instruction: 'Kliknij „Studio” na dole, by zarządzać przestrzenią, wirtualnym studiem, sprzętem i serwerami.',
        },
        wu_review_studio_window: {
          title: 'Pomoc kontekstowa w każdym panelu',
          instruction: 'W nagłówku każdego głównego okna znajduje się przycisk „? Poradnik” otwierający dopasowany artykuł.',
          tip: 'Wczesne ulepszenia QA i stacji roboczych podnoszą jakość każdego kolejnego projektu.',
        },
        wu_check_cash: {
          title: 'Dopasuj inwestycje do przepływu gotówki',
          instruction: 'Przed zakupem większego biura lub serwera kliknij saldo gotówki i sprawdź miesięczne koszty stałe.',
        },
      },
    },
    walkthrough_create_product: {
      title: 'Rozpocznij i wydaj pierwszy produkt AI',
      steps: {
        cp_check_ai: {
          title: 'Najpierw sprawdź Moc AI',
          instruction: 'Spójrz na wskaźnik Mocy AI u góry. Jeśli pokazuje brak planu lub czerwoną blokadę, kliknij go, by aktywować lub doładować konto.',
        },
        cp_open_build: {
          title: 'Otwórz Tworzenie (potok produktu)',
          instruction: 'Kliknij „Tworzenie” na dolnym pasku, uruchom nowy projekt i śledź 10 etapów inżynierii.',
        },
        cp_open_products: {
          title: 'Zarządzaj wydaniami w Produktach',
          instruction: 'Po zakończeniu Dostawy wejdź w „Produkty”, by śledzić oceny, skargi, marketing i aktualizacje v2.0.',
        },
      },
    },
    walkthrough_ai_accounts: {
      title: 'Konta AI, saldo API i wznowienie pracy',
      steps: {
        ai_hud_chip: {
          title: 'Status AI na żywo i blokady',
          instruction: 'Najedź na Moc AI, by sprawdzić limit 5h, pulę tygodniową, saldo i limit miesięczny; kliknij, by zarządzać kontami.',
        },
        ai_dock_ops: {
          title: 'Centrum sterowania AI i Ops',
          instruction: 'W „AI i Ops” ustawisz subskrypcje, saldo API prepaid, limity miesięczne i priorytetowy failover.',
          tip: 'Gdy projekt zatrzyma się przez saldo API lub limit miesięczny, doładowanie lub podniesienie limitu wznawia go automatycznie.',
        },
        ai_academy_videos: {
          title: 'Poznaj tokeny i routing w Akademii',
          instruction: 'Odwiedź „Akademię”: 6 laboratoriów i 15 filmów objaśnia tokeny, okna kontekstu i równoważenie obciążenia.',
        },
      },
    },
    walkthrough_finance_business: {
      title: 'Przepływ gotówki, opinie i wzrost',
      steps: {
        fb_ledger: {
          title: 'Sprawdź księgę finansową',
          instruction: 'Kliknij saldo gotówki w górnym HUD, aby skontrolować przychody, rachunki API, czynsz, serwery i zysk netto.',
        },
        fb_products: {
          title: 'Zwiększaj przychody w Produktach',
          instruction: 'Otwórz „Produkty”, uruchamiaj kampanie marketingowe, czytaj opinie i zamieniaj uwagi w dochodowe aktualizacje.',
        },
        fb_guide_btn: {
          title: 'Wróć do Centrum przewodników w dowolnej chwili',
          instruction: 'Przycisk „Poradnik” w prawym górnym rogu zawsze daje dostęp do instrukcji, filmów i przewodników na żywo.',
        },
      },
    },
  },
};
