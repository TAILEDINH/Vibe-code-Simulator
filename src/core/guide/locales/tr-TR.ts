import type { GuideLocaleBundle } from '../types';

export const GUIDE_TR_TR: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Rehber Merkezi',
    headerTitle: 'Rehber Merkezi ve Etkileşimli Kılavuzlar',
    headerSubtitle: '{topics} stüdyo yönetim konusu · {completed}/{total} canlı kılavuz tamamlandı',
    closeBtn: 'Kapat',
    searchPlaceholder: 'Konu, token, stüdyo ara...',
    emptySearch: 'Eşleşen rehber konusu bulunamadı.',
    walkthroughCompletedTooltip: 'Canlı kılavuz tamamlandı',
    walkthroughAvailableTooltip: 'Etkileşimli kılavuz mevcut',
    startWalkthrough: 'Canlı Kılavuzu Başlat',
    replayWalkthrough: 'Canlı Kılavuzu Tekrarla',
    watchConceptVideo: 'Anlatım Videosunu İzle',
    whatItDoesHeading: 'Bu Sistem Ne Yapar?',
    whyItMattersHeading: 'Neden Önemlidir?',
    stepsHeading: 'Adım Adım İş Akışı',
    rulesHeading: 'Temel Kurallar',
    mistakesHeading: 'Kaçınılması Gereken Hatalar',
    relatedTopicsHeading: 'İlgili Konular',
    walkthroughBadge: 'Canlı Kılavuz · Adım {step}/{total}',
    walkthroughExitTooltip: 'Kılavuzdan çık (Esc)',
    walkthroughOpenTargetPanel: 'Hedef Paneli Aç',
    walkthroughBack: 'Geri',
    walkthroughNext: 'İleri',
    walkthroughFinish: 'Bitir',
    hintGuideBtn: 'Rehber',
    hintDismissTooltip: 'İpucunu gizle',
    windowGuideBtn: 'Rehber',
    windowGuideTooltip: 'Bu panel için bağlamsal rehberi aç',
    objectiveLabel: 'Hedef',
    objectiveOpenGuideAria: 'Hedef rehberini aç',
    glossaryExplainerBadge: '16:9 Anlatım Videosu',
    glossaryTakeawaysHeading: 'Stüdyo İçin Pratik Çıkarımlar',
  },
  windowHints: {
    work: 'Başlangıç sermayesi toplamak için vardiyalara girin, ardından ölçeklenebilir YZ ürünlerine geçin.',
    development: 'Proje kapsamını ve sağlıklı bir YZ hesabını seçin — üretim hattı tüm 10 aşamayı otomatik ilerletir.',
    products: 'Yüksek getirili güncellemeler ve pazarlama planlamak için puanları ve öne çıkan şikayetleri inceleyin.',
    ai_agents: '5 saatlik kota, haftalık havuz, ön ödemeli API kredisi ve aylık limiti buradan izleyin — bakiye yüklenince duraklayan projeler otomatik devam eder.',
    studio: 'Aktif kullanıcı sayısı arttıkça Fiziksel Alanı, Sanal Stüdyoyu, donanımı ve sunucu kapasitesini büyütün.',
    academy: 'Uygulamalı stüdyo XP’sini 6 etkileşimli laboratuvar ve 15 kavram videosuyla birleştirin.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Demo Tamamlandı — 2/2 Ürün Yayınlandı',
    demoCompleteDetail: 'İki yazılım ürünü geliştirip yayınladınız! Raporlarınızı inceleyin veya Tam Sürümü Steam’de İstek Listenize ekleyin.',
    demoCompleteCta: 'Ürünler ve Raporları Gör',
    activeProduct1Title: 'Ürün #1 Geliştirme: {title}',
    activeProduct2Title: 'Ürün #2 Geliştirme ve Yayın: {title}',
    activeProductDetail: 'Ürününüzü yayınlamak için planlama, UI/UX, kodlama, QA düzeltmeleri ve sürüm kararlarını yönetin.',
    activeProductCta: 'Aktif Projeyi Aç',
    firstProductTitle: 'İlk Web Sitenizi veya Mobil Uygulamanızı Oluşturun',
    firstProductDetail: 'Bir Web Sitesi veya Mobil Uygulama fikri, YZ hesabı ve model seçip Ürün #1’e başlayın.',
    firstProductCta: 'Ürün Fikirlerini Aç',
    academyLessonDetail: 'Ürün #2’ye başlamadan önce Tasarım, Teknik, Ürün, İş veya YZ becerilerinizi geliştirmek için seçili bir Akademi dersi tamamlayın.',
    secondProductTitle: 'İkinci Web Sitenizi veya Mobil Uygulamanızı Yayınlayın',
    secondProductDetail: 'Ürün #1’den öğrendiklerinizi uygulayarak ikinci ürününüzü yayınlayın ve Demoyu tamamlayın.',
  },
  academyNav: {
    tabHub: '5 Öğrenme Akademisi',
    tabSkills: 'Beceri Profili ve XP',
    tabLabs: 'Etkileşimli Laboratuvarlar (6)',
    tabGlossary: 'Görsel Kavram Videoları ({count})',
    lessonsCompleted: 'Ders Tamamlandı',
    openPracticalAcademies: '5 Uygulamalı Akademiyi Aç',
  },
  topics: {
    getting_started: {
      category: 'Temel Döngü',
      title: 'Başlangıç ve Temel Döngü',
      summary: 'Günlük işler, stüdyo yükseltmeleri, YZ kapasitesi ve ürün çıkışlarının sürdürülebilir bir YZ girişimine nasıl dönüştüğünü öğrenin.',
      whatItDoes: 'Vibe Code Simulator, tek başına çalışan bir serbest geliştiriciden çok ajanli otomatik bir YZ ürün stüdyosuna uzanan yolculuğu simüle eder.',
      whyItMatters: 'Erken nakit akışı ilk YZ planınızı ve atölye yükseltmelerinizi finanse ederek otonom geliştirme ve düzenli gelirin kapısını açar.',
      steps: [
        'Kişisel enerjinizi gözeterek başlangıç nakdi kazanmak için “İşler” bölümünde vardiyalar alın.',
        'Projelerin çalışabilmesi için “YZ ve Ops” bölümünde bir YZ aboneliği veya API hesabı etkinleştirin.',
        '“Geliştirme” bölümünde ilk yazılım projenizi başlatın ve tamamlayıp “Ürünler”e teslim edin.',
        '“Finans Defteri”nden nakit akışını izleyin ve kârı stüdyo yükseltmeleri ile pazarlamaya yatırın.',
      ],
      rules: [
        'Manuel işler enerji harcar; saat panelinden dinlenerek veya uyuyarak enerjiyi yenileyebilirsiniz.',
        'Simülasyon hızı aktifken (0.5x–4x) ve YZ kotası mevcutken projeler kesintisiz ilerler.',
        'Üst HUD çubuğu stüdyonun sağlığını özetler: Nakit, YZ Kapasitesi ve Enerji.',
      ],
      mistakes: [
        'Simülasyon duraklatılmışken projelerin veya kullanıcı gelirinin ilerlemesini beklemek.',
        'QA hatalarını kontrol etmeden veya pazarlama yapmadan ürün yayınlamak.',
      ],
    },
    physical_space: {
      category: 'Dünya ve Stüdyo',
      title: 'Fiziksel Alan ve Stüdyo Haritası',
      summary: 'Fiziksel alanları genişlettikçe 2.5D stüdyonuz küçük bir yatak odası masasından tam kapsamlı bir kampüse dönüşür.',
      whatItDoes: 'Fiziksel alanlar stüdyo kademesini, iş istasyonu kapasitesini ve ana haritadaki görsel ortamı belirler.',
      whyItMatters: 'Alanı büyütmek donanım darboğazlarını kaldırır, prestiji artırır ve daha büyük atölyeler açar.',
      steps: [
        'Alt çubuktan “Stüdyo”yu açın ve “Fiziksel Alan” sekmesini seçin.',
        'Sonraki mekan kademesi için gereken nakit ve kilometre taşlarını kontrol edin.',
        'Hazır olduğunuzda “Yükselt”e tıklayın — 2.5D stüdyo dünyanız anında güncellenir.',
      ],
      rules: [
        'Daha büyük mekanlar Finans Defteri’ndeki sabit aylık kirayı artırır.',
        'Pencereler kapalıyken 2.5D haritayı serbestçe kaydırabilir ve yakınlaştırabilirsiniz.',
      ],
      mistakes: [
        'Düzenli ürün gelirleri aylık kirayı karşılamadan pahalı bir ofise geçmek.',
      ],
    },
    jobs_daily_life: {
      category: 'Temel Döngü',
      title: 'İşler, Enerji ve Günlük Yaşam',
      summary: 'Yarı zamanlı işler, serbest projeler ve akıllı enerji yönetimiyle güvenilir başlangıç sermayesi kazanın.',
      whatItDoes: '“İşler” paneli, kurucunun zamanını ve enerjisini anında nakde ve erken XP’ye çeviren görevler sunar.',
      whyItMatters: 'Henüz düzenli ürün geliriniz yokken veya nakit azaldığında, riskli borç almadan iflastan korur.',
      steps: [
        'Alt gezinme çubuğundan “İşler”i açın.',
        'Mevcut enerjinize ve becerilerinize uygun bir vardiya veya serbest sözleşme seçin.',
        'Üst çubuktaki enerji göstergesini izleyin ve azaldığında “Uyu”yu kullanın.',
      ],
      rules: [
        'Manuel işler enerji tüketir; uyumak ertesi sabaha geçer ve enerjiyi tamamen doldurur.',
        'Becerileriniz ve itibarınız arttıkça daha yüksek ödemeli serbest işler açılır.',
      ],
      mistakes: [
        'Ölçeklenebilir YZ ürünlerine geçmek yerine sürekli manuel işlerde kalmak.',
      ],
    },
    ai_factory_hq: {
      category: 'Dünya ve Stüdyo',
      title: 'Vibe Studio Merkezi ve Organizasyon',
      summary: 'Tek bir masadan, uzman rollere ve denetim mekanizmasına sahip koordineli YZ departmanlarına büyüyün.',
      whatItDoes: 'Vibe Studio Merkezi, fiziksel donanımı, sanal departman bölmelerini ve orkestre edilmiş YZ ajanlarını tek hatta birleştirir.',
      whyItMatters: 'Koordineli departmanlar daha kaliteli ürünleri daha hızlı çıkarır ve yayın sonrası hataları azaltır.',
      steps: [
        '“Stüdyo” penceresinden Fiziksel Alan ve Sanal Stüdyo aşamalarını yükseltin.',
        '“YZ ve Ops” içinde ajanları ve yönlendirme kurallarını atayın.',
        'Sürüm kalitesini korumak için kritik aşamalarda İnsan Onay Kapılarını kullanın.',
      ],
      rules: [
        'Departman verimi hem ajan rollerine hem de aktif YZ hesap kapasitesine bağlıdır.',
        'Aktif organizasyon şemanızı görmek için Stüdyo içinden Sanal Haritayı açabilirsiniz.',
      ],
      mistakes: [
        'Yedek geçiş (failover) olmadan küçük kotalı tek bir hesaba çok fazla eşzamanlı ajan yüklemek.',
      ],
    },
    virtual_studio: {
      category: 'Dünya ve Stüdyo',
      title: 'Sanal Stüdyo ve Departman Bölmeleri',
      summary: 'Geliştirme, Tasarım, Araştırma, QA, Pazarlama ve Strateji ajanlarını düzenleyen sanal katları açın.',
      whatItDoes: 'Sanal Stüdyo aşamaları YZ organizasyonunuzu küçük bir komuta bölmesinden 6 departmanlı merkeze taşır.',
      whyItMatters: 'Her aşama özel departman koordinasyon bonusları ve daha verimli çoklu ajan işbirliği sağlar.',
      steps: [
        '“Stüdyo”yu açın ve “Sanal Stüdyo” sekmesine tıklayın.',
        'Sonraki Sanal Aşama maliyetini ve açılacak departman bölmelerini inceleyin.',
        'Aşamaları sırayla açın ve canlı ajan bölmelerini görmek için Sanal Haritayı açın.',
      ],
      rules: [
        'Sanal Aşamalar sırayla açılır (Aşama 0 → 1 → 2 → 3).',
        'Tek seferlik yatırımdır ve kaydınızda kalıcı olarak kalır.',
      ],
      mistakes: [
        'Sanal bölmeleri açıp “YZ ve Ops” içinde aktif YZ ajanları atamayı unutmak.',
      ],
    },
    build_studio: {
      category: 'Dünya ve Stüdyo',
      title: 'Build Studio: 32×32 İzometrik İnşa',
      summary: '32×32 sanal ofis ızgarasında odalar çizin, kapı ve pencereler ekleyin, iş istasyonları kurun ve YZ departmanları atayın.',
      whatItDoes: 'Build Studio 3 alandan oluşur: üst yapı araç çubuğu, filtreli 6 kategorili sol katalog ve sağ bağlamsal denetleyici.',
      whyItMatters: 'YZ ajanlarının takılmadan tam verimle çalışabilmesi için erişilebilir kapılara, atanmış odalara ve açık masalara ihtiyacı vardır.',
      steps: [
        '32×32 alanda kapalı odalar ve geçiş kapıları oluşturmak için üst araç çubuğunu (Oda, Duvar, Kapı, Pencere, Zemin) veya sol Yapı sekmesini kullanın.',
        'Sol katalogda Mobilya, İş Teknolojisi, Altyapı veya Dekor’u (işlev veya departmana göre filtreleyerek) seçip ızgarada önizleyin.',
        'Yönü ayarlamak için R’ye basın (veya Döndür). Yeşil kareler geçerli yerleşimi; kırmızı kareler çakışma veya engeli gösterir.',
        'Seç aracıyla yerleştirilmiş nesneleri (Taşı, 90° Döndür, %70 iade ile Sat) veya odaları (Departman, zemin/duvar, boyut, böl/birleştir) düzenleyin.',
      ],
      rules: [
        'Yerleşim katmanları önemlidir: zemin eşyaları boş kare, monitör/laptoplar masa, duvar eşyaları duvar, halılar ise mobilya altı gerektirir.',
        'Bir nesneyi satmak alış fiyatının %70’ini anında iade eder; Geri Al / Yinele (Ctrl+Z / Ctrl+Y) güvenle deneme yapmanızı sağlar.',
        'İlk Esc aktif yerleşimi veya seçimi iptal eder; ikinci Esc (veya Bitti) Build Studio’dan çıkar.',
      ],
      mistakes: [
        'En az bir kapı koymadan kapalı oda yapmak — ajanlar içeri giremez.',
        'Masaları kapının hemen önüne koyarak iş istasyonu erişim karesini kapatmak.',
      ],
    },
    workshops_upgrades: {
      category: 'Dünya ve Stüdyo',
      title: 'Atölyeler, Donanım ve Sunucu Barındırma',
      summary: 'Geliştirme kalitesi, hız ve aktif kullanıcı kapasitesini artırmak için donanım ve sunuculara yatırım yapın.',
      whatItDoes: 'Stüdyo Yükseltmeleri kalıcı mühendislik bonusları (QA tezgahları, geliştirme sistemleri), Sunucular ise canlı ürün trafiğini sağlar.',
      whyItMatters: 'Yetersiz sunucu kapasitesi popüler ürünlerde kesintiye ve kötü yorumlara yol açar; donanım ise her gelecek projeyi güçlendirir.',
      steps: [
        '“Stüdyo”da “Stüdyo Yükseltmeleri” ile “Sunucular ve Barındırma” arasında geçiş yapın.',
        'Bütçe elverdikçe QA ve iş istasyonu gibi yüksek etkili erken yükseltmeleri alın.',
        'Pazarlama kampanyası açarken aktif kullanıcı sayısına karşı sunucu yükünü izleyin.',
      ],
      rules: [
        'Her yükseltme ilgili stüdyo istatistiğini (kalite, hız, güvenilirlik veya kapasite) kalıcı olarak artırır.',
        'Üst sunucu kademelerinin Finans Defteri’ne işlenen düzenli işletme giderleri vardır.',
      ],
      mistakes: [
        'Sunucu kapasitesi neredeyse doluyken büyük pazarlama kampanyaları başlatmak.',
      ],
    },
    product_development: {
      category: 'Geliştirme ve Yayın',
      title: 'Ürün Geliştirme Hattı',
      summary: 'Yazılım projelerini gereksinim ve mimariden QA ve teslimata kadar 10 gerçekçi mühendislik aşamasından geçirin.',
      whatItDoes: '“Geliştirme” penceresi, YZ modellerinin her aşamayı yürüttüğü, kalite biriktirdiği ve yayın öncesi hataları yakaladığı hattı yönetir.',
      whyItMatters: 'Yüksek iç kalite ve sıfır açık hata doğrudan 4.5★–5.0★ puan, kullanıcı bağlılığı ve ücretli dönüşüm getirir.',
      steps: [
        'Alt çubuktan “Geliştirme”yi açın ve yeni proje başlatın veya mevcut bir ürünü yükseltin.',
        'Ürün türü, hedef kitle, özellik kapsamı ile uygun YZ hesabı ve modelini seçin.',
        '10 aşamayı izleyin; kota biterse devam etmek için hesap değiştirin veya kredi yükleyin.',
        'Sürümü “Ürünler” portföyünüzde yayınlamak için Teslimatı tamamlayın.',
      ],
      rules: [
        'Kodlama ve akıl yürütme modelleri, geliştirme ve hata ayıklamada daha yüksek kalite ve daha az hata üretir.',
        'Her sürüm kendi token maliyeti, kalite puanı ve hata geçmişini saklar.',
      ],
      mistakes: [
        'Karmaşık mimaride çok zayıf ucuz bir model seçip sonra hata düzeltmede daha fazla token harcamak.',
      ],
    },
    audience_features: {
      category: 'Geliştirme ve Yayın',
      title: 'Hedef Kitle Uyumu ve Özellik Kapsamı',
      summary: 'Ürün kategorisini, tasarım stilini ve özellik listesini hedef kitlenizin gerçekten değer verdiği noktalarla eşleştirin.',
      whatItDoes: 'Proje ve yükseltme seçimleriniz beklenen memnuniyeti, token maliyetini ve gelir potansiyelini belirler.',
      whyItMatters: 'Başta fazla özellik eklemek nakit ve kotayı tüketir; Kullanıcı Yorumlarındaki şikayetlere odaklı yükseltmeler en yüksek getiriyi sağlar.',
      steps: [
        'Hızlı çıkıp geri bildirim almak için v1.0’a odaklı MVP özellikleriyle başlayın.',
        'Yayın sonrası “Ürünler”de Kullanıcı Yorumlarını ve çözülebilir müşteri şikayetlerini inceleyin.',
        'En önemli şikayetler için “Yükseltme Oluştur”a tıklayıp daha yüksek puanlı v2.0+ çıkarın.',
      ],
      rules: [
        'Daha fazla özellik, 10 aşamanın tamamında token tüketimini ve karmaşıklığı artırır.',
        'Tekrarlayan şikayetleri çözmek hem yıldız puanını hem bağlılığı yükseltir.',
      ],
      mistakes: [
        'Müşteri şikayetlerini görmezden gelip pazarlamaya yüklü para harcamak — memnun olmayan kullanıcılar hızla ayrılır.',
      ],
    },
    ai_agents: {
      category: 'YZ Altyapısı',
      title: 'YZ Ajanları ve Orkestrasyon',
      summary: 'Stüdyo çıktısını otomatikleştirmek için uzman YZ ajanlarını, yönlendirmeyi ve yayın sonrası YZ operasyonlarını ayarlayın.',
      whatItDoes: '“YZ ve Ops” ile YZ çalışanlarını yönetebilir, model öncelik sırası belirleyebilir ve canlı ürün otomasyonu bağlayabilirsiniz.',
      whyItMatters: 'Doğru orkestrasyon, bir hesap 5 saatlik kotaya ulaştığında işi yedek hesaplara aktararak duraksamayı önler.',
      steps: [
        'Alt çubuktan “YZ ve Ops”u açın.',
        'Aktif hesapları, öncelik sırasını ve yedek geçiş (failover) anahtarlarını kontrol edin.',
        'Kodlama, inceleme ve canlı ürün operasyonları için uygun modelleri atayın.',
      ],
      rules: [
        'Öncelik #1 hesapları trafiği ilk karşılar; failover açıksa yedek hesaplar devralır.',
        'Canlı ürünlerdeki YZ operasyonları otomatik kalite ve destek karşılığında sürekli token tüketir.',
      ],
      mistakes: [
        'Engellenen bir hesabı nedenini (5 saatlik kota, API kredisi veya aylık limit) kontrol etmeden devre dışı bırakmak.',
      ],
    },
    providers_models: {
      category: 'YZ Altyapısı',
      title: 'Sağlayıcılar, Planlar ve YZ Modelleri',
      summary: 'YZ sağlayıcıları, sabit abonelik ile kullandıkça öde API planları ve uzman model motorları arasındaki farkı kavrayın.',
      whatItDoes: 'Sağlayıcılar hesap ve faturalandırmayı barındırır; her plan belirli model motorlarını açar (Hızlı, Kodlama, Akıl Yürütme, Çok Modlu).',
      whyItMatters: 'Model gücünü proje zorluğuna uydurmak kâr marjını büyütür: basit işlerde hızlı modeller tasarruf sağlar, amiral ürünlerde güçlü kodlayıcılar parlar.',
      steps: [
        '“YZ ve Ops”u açın ve Sağlayıcılar ve Hesaplar kataloğunu inceleyin.',
        'Sabit ücretli Abonelikleri (öngörülebilir 5 saat + haftalık havuz) Kullandıkça Öde API’lerle (esnek ön ödemeli kredi) karşılaştırın.',
        'Model çubuğunda hız, kodlama gücü ve token fiyatlarını kıyaslayın.',
      ],
      rules: [
        'Abonelik hesapları sabit 5 saatlik oturum ve 7 günlük haftalık döngülerde yenilenir.',
        'Kullandıkça Öde API hesapları Ön Ödemeli Krediden düşer ve Aylık Harcama Limitine uyar.',
      ],
      mistakes: [
        'Kullandıkça Öde API hesabının Aylık Harcama Limitine ulaştıktan sonra çalışmaya devam edeceğini sanmak.',
      ],
    },
    tokens_api_credit: {
      category: 'YZ Altyapısı',
      title: 'Token, Kota, API Kredisi ve Kurtarma',
      summary: '5 saatlik kotalar, haftalık havuzlar, ön ödemeli API kredisi, aylık harcama limitleri ve duraklayan projeleri anında sürdürmeyi öğrenin.',
      whatItDoes: 'Her YZ isteği giriş ve çıkış tokenı harcar. Stüdyo kullanım, uygunluk ve duraklama nedenlerini gerçek zamanlı izler.',
      whyItMatters: 'Duraklama sebebini bilmek engeli tek tıkla kaldırmanızı sağlar: Yükleme Yap, Aylık Limiti Artır veya Hesap Değiştir.',
      steps: [
        'Üst HUD’daki YZ Kapasitesi göstergesinde uyarı veya kırmızı engel gördüğünüzde tıklayın.',
        '5 saatlik kota, haftalık havuz, ön ödemeli kredi ve aylık limiti kontrol edin.',
        'Kredi $0 ise yükleme yapın; bu ay harcanan tutar limite ulaştıysa aylık limiti yükseltin.',
        'Atanan hesap tekrar uygun hale geldiğinde duraklayan projeler otomatik devam eder.',
      ],
      rules: [
        'Kullandıkça Öde API hesabı için İKİSİ DE gerekir: Ön Ödemeli Kredi > $0 VE Aylık Harcama < Aylık Limit.',
        'Otomatik Yenileme, bakiye $25’in altına indiğinde stüdyo nakdinden otomatik kredi ekleyebilir.',
        'Duraklayan bir projeyi sağlıklı başka bir hesaba geçirmek işi anında sürdürür.',
      ],
      mistakes: [
        'Ön ödemeli kredi yükleyip bu ayki harcamanın zaten Aylık Limite ulaştığını unutmak.',
      ],
    },
    product_business: {
      category: 'Büyüme ve Finans',
      title: 'Ürünler, Sürümler, Yorumlar ve Operasyonlar',
      summary: 'Canlı ürün portföyünüzü yönetin, puanları izleyin, yükseltme yayınlayın, sürüm geri alın ve YZ operasyonlarını çalıştırın.',
      whatItDoes: '“Ürünler” penceresi yayınlanan her ürünün kontrol merkezidir: aktif kullanıcılar, ücretli müşteriler, yorumlar ve token getirisi.',
      whyItMatters: 'Güçlü stüdyolar v1.0’da durmaz: gerçek şikayetlere göre iyileştirmek mütevazı çıkışları yüksek kârlı yıldızlara dönüştürür.',
      steps: [
        'Alt çubuktan “Ürünler”i açın ve canlı bir ürün seçin.',
        '4 temel KPI’yı inceleyin: YZ Kalitesi, Genel Puan, Aktif Kullanıcılar ve Token & Maliyet.',
        'Çözülebilir müşteri şikayetlerine bakıp öncelikli sorunlar için “Yükseltme Oluştur”a tıklayın.',
        'Karşılaştırma veya geri dönme gerektiğinde “Sürümler ve Geri Alma”yı kullanın.',
      ],
      rules: [
        'İç YZ Kalite Değerlendirmesi ve Genel Kullanıcı Puanı ayrı metriklerdir; ikisi de uzun vadeli büyüme için önemlidir.',
        'Arşivleme, geçmiş gelir kayıtlarını silmeden bir ürünü temiz biçimde sonlandırır.',
      ],
      mistakes: [
        '2–3 yüksek puanlı amiral ürünü parlatmak yerine bakımsız 10 adet v1.0 uygulama çıkarmak.',
      ],
    },
    finance_ledger: {
      category: 'Büyüme ve Finans',
      title: 'Finans Defteri ve Nakit Akışı',
      summary: 'İş gelirleri, ürün abonelikleri, YZ faturaları, sunucu ve yükseltme harcamalarının her kuruşunu denetleyin.',
      whatItDoes: 'Üst HUD’daki Nakit Bakiyesine tıklamak kategori dağılımı, net kâr eğilimleri ve işlem günlüğü içeren Finans Defterini açar.',
      whyItMatters: 'YZ API veya sunucu giderlerinin ürün gelirini geçip geçmediğini erken görmek nakit tükenmeden denge kurmanızı sağlar.',
      steps: [
        'Finans Defterini açmak için üst HUD’daki Nakit Bakiyenize dilediğiniz zaman tıklayın.',
        'Gelir ve giderleri filtreleyin, sabit aylık maliyetleri (kira, abonelikler, barındırma) kontrol edin.',
        'Harcama yapmadan önce günlük net nakit akışını yaklaşan yükseltme maliyetleriyle karşılaştırın.',
      ],
      rules: [
        'API kredi yüklemeleri ve otomatik yenilemeler dahil her işlem zaman damgasıyla kaydedilir.',
        'Pozitif düzenli ürün kârı, manuel işleri geride bırakmanın temel dönüm noktasıdır.',
      ],
      mistakes: [
        'Düzenli YZ aboneliği veya kira faturası gelmeden hemen önce tüm nakdi bir yükseltmeye harcamak.',
      ],
    },
    marketing: {
      category: 'Büyüme ve Finans',
      title: 'Pazarlama ve Kullanıcı Kazanımı',
      summary: 'Aktif kullanıcıları, ücretli dönüşümleri ve stüdyo itibarını büyütmek için ürün bazlı kampanyalar başlatın.',
      whatItDoes: 'Her canlı ürünün “İş ve Pazarlama” sekmesinde bütçenize ve ürün olgunluğuna uygun büyüme kampanyaları açabilirsiniz.',
      whyItMatters: '99/100 puanlı bir ürün bile görünürlük olmadan yavaş büyür — doğru pazarlama yüksek puanlı sürümlerde getiriyi katlar.',
      steps: [
        '“Ürünler”den iyi cilalanmış bir ürün seçin ve “İş ve Pazarlama” sekmesini açın.',
        'Büyük kampanyalardan önce “Stüdyo → Sunucular ve Barındırma”da sunucu kapasitesini doğrulayın.',
        'Kampanyayı başlatın ve Aktif ile Ücretli Kullanıcıların yükselişini izleyin.',
      ],
      rules: [
        'Yüksek genel yıldız puanları pazarlama dönüşüm oranlarını belirgin biçimde artırır.',
        'Kampanya maliyeti peşin kesilir ve Finans Defterine işlenir.',
      ],
      mistakes: [
        'Hatalı ve düşük puanlı bir ürüne reklam vermek — yeni kullanıcılar olumsuz yorum bırakarak itibarınızı düşürür.',
      ],
    },
    academy: {
      category: 'Ustalık ve Sistem',
      title: 'Beceri Akademisi, Laboratuvarlar ve Videolar',
      summary: '5 akademi, 6 etkileşimli görsel laboratuvar ve 15 anlatım videosuyla pratik YZ mühendisliği becerileri edinin.',
      whatItDoes: 'Akademi, uygulamalı stüdyo XP’sini yapılandırılmış dersler, token/yönlendirici simülasyonları ve kısa kavram videolarıyla birleştirir.',
      whyItMatters: 'Daha yüksek kurucu becerileri (Tasarım, Teknik, Ürün, İş, YZ Ustalığı) proje kalitesini, hızını ve üst özellikleri doğrudan artırır.',
      steps: [
        'Alt çubuktan “Akademi”yi açın.',
        '5 Öğrenme Akademisi, Beceri Profili ve XP, Etkileşimli Laboratuvarlar ve Kavram Videoları arasında gezinin.',
        'Gerçek YZ mimarisini kavramak için 16:9 kavram videolarını izleyin.',
      ],
      rules: [
        'Pratik ustalık getirir: gerçek ürün yayınlamak derslerle birlikte pratik XP kazandırır.',
        'İlgili Kavram Videolarını doğrudan bu Rehber Merkezindeki konulardan da açabilirsiniz.',
      ],
      mistakes: [
        'Token, Bağlam Penceresi ve Yönlendirmeyi ilk kez öğrenirken Etkileşimli Laboratuvarları atlamak.',
      ],
    },
    saves_settings: {
      category: 'Ustalık ve Sistem',
      title: 'Kayıtlar, Zaman Hızı, Dil ve Ayarlar',
      summary: 'Simülasyon hızını yönetin, 15 dil ve 23 para birimi arasında dilediğiniz zaman geçin, kayıt yuvalarını yönetin ve güvenle sıfırlayın.',
      whatItDoes: 'Üst HUD, sağ alttaki saat paneli ve Duraklatma Menüsü (Esc) tüm sistem kontrollerini ekranı kalabalıklaştırmadan düzenler.',
      whyItMatters: 'Sistem kontrollerinin temiz ayrımı yanlışlıkla sıfırlamayı önler ve birden çok kayıtla strateji denemenizi kolaylaştırır.',
      steps: [
        'Duraklatmak, hızı ayarlamak (0.5x–4x) veya Enerji toplamak için uyumak üzere sağ alttaki saat panelini kullanın.',
        'Kaydetmek, yüklemek, Rehber Merkezini açmak veya oyunu sıfırlamak için Esc’ye basın ya da sağ üst menüye tıklayın.',
        'Sağ üst çubuktan dili veya sesi anında değiştirin; Ayarlar’dan bağımsız görüntüleme para birimini seçin.',
      ],
      rules: [
        'Otomatik kayıt düzenli çalışır; Duraklatma Menüsünden manuel yedek kayıt yuvaları da oluşturabilirsiniz.',
        'Esc açık pencereleri kapatır veya Duraklatma Menüsünü açar.',
      ],
      mistakes: [
        'Riskli bir büyüme stratejisini denemeden önce manuel yedek kayıt almayı unutmak.',
      ],
    },
  },
  walkthroughs: {
    walkthrough_first_job: {
      title: 'İlk Vardiyanız ve Temel HUD',
      steps: {
        fj_top_hud: {
          title: '3 Temel Stüdyo Göstergesini Okuyun',
          instruction: 'Üst çubuk Nakit Bakiyesi, YZ Kapasitesi ve Kişisel Enerjiyi tek bakışta gösterir. Vardiyalarda Enerjinize dikkat edin.',
          tip: 'Finans Defterinizi açmak için istediğiniz zaman Nakit üzerine tıklayın.',
        },
        fj_open_jobs: {
          title: 'İşler Panelini Açın',
          instruction: 'Başlangıç sermayesi sağlayan yarı zamanlı vardiyaları ve serbest işleri görmek için alt çubuktan “İşler”e tıklayın.',
        },
        fj_time_sleep: {
          title: 'Simülasyon Hızını ve Uykuyu Yönetin',
          instruction: 'Sağ alttaki saat panelinden duraklatabilir, zamanı 4x’e kadar hızlandırabilir veya enerjiniz düştüğünde “Uyu”ya basabilirsiniz.',
          tip: 'Üst çubuktaki “Rehber” düğmesinden bu kılavuzu istediğiniz zaman yeniden açabilirsiniz.',
        },
      },
    },
    walkthrough_workshop_upgrade: {
      title: 'Stüdyo, Donanım ve Sanal Bölmeleri Yükseltin',
      steps: {
        wu_open_studio: {
          title: 'Stüdyo Yönetim Penceresini Açın',
          instruction: 'Fiziksel Alan, Sanal Stüdyo, Donanım Yükseltmeleri ve Sunucu Barındırma için alt çubuktan “Stüdyo”ya tıklayın.',
        },
        wu_review_studio_window: {
          title: 'Her Panelde Bağlamsal Yardım',
          instruction: 'Her ana pencerenin başlığındaki “? Rehber” düğmesi sizi doğrudan ilgili operasyon rehberine götürür.',
          tip: 'QA ve İş İstasyonu donanımını erken yükseltmek gelecekteki her projenin puanını yükseltir.',
        },
        wu_check_cash: {
          title: 'Yükseltmeleri Nakit Akışıyla Dengeleyin',
          instruction: 'Daha büyük ofis veya sunucu almadan önce Nakit Bakiyesine tıklayıp aylık sabit giderlerin sürdürülebilir olduğunu doğrulayın.',
        },
      },
    },
    walkthrough_create_product: {
      title: 'İlk YZ Ürününüzü Başlatın ve Yayınlayın',
      steps: {
        cp_check_ai: {
          title: 'Önce YZ Kapasitenizi Doğrulayın',
          instruction: 'Üst çubuktaki YZ Kapasitesine bakın. Plan Yok veya kırmızı uyarı varsa tıklayarak bir hesabı etkinleştirin ya da kredi yükleyin.',
        },
        cp_open_build: {
          title: 'Geliştirme (Ürün Hattı) Penceresini Açın',
          instruction: 'Yeni bir yazılım projesi başlatmak ve 10 mühendislik aşamasını izlemek için alt çubuktan “Geliştirme”ye tıklayın.',
        },
        cp_open_products: {
          title: 'Canlı Sürümleri Ürünler’de Yönetin',
          instruction: 'Proje Teslimatı bitince puanları, müşteri şikayetlerini, pazarlamayı ve v2.0 yükseltmelerini yönetmek için “Ürünler”i açın.',
        },
      },
    },
    walkthrough_ai_accounts: {
      title: 'YZ Hesapları, API Kredisi ve Kurtarma Yönetimi',
      steps: {
        ai_hud_chip: {
          title: 'Canlı YZ Durumu ve Engel Göstergesi',
          instruction: '5 saatlik kota, haftalık havuz, ön ödemeli kredi ve aylık limiti görmek için YZ Kapasitesinin üzerine gelin; yönetmek için tıklayın.',
        },
        ai_dock_ops: {
          title: 'YZ ve Ops Kontrol Merkezi',
          instruction: '“YZ ve Ops” içinde Abonelikleri, Kullandıkça Öde API Kredisini, Aylık Harcama Limitlerini ve Öncelikli yedeklemeyi ayarlayın.',
          tip: 'Proje API kredisi veya aylık limit yüzünden duraklarsa, yükleme yapmak ya da limiti artırmak işi otomatik sürdürür.',
        },
        ai_academy_videos: {
          title: 'Akademi’de Token ve Yönlendirmede Ustalaşın',
          instruction: 'Tokenlar, Bağlam Pencereleri ve Yük Dengeleme üzerine 6 etkileşimli laboratuvar ve 15 video için “Akademi”yi ziyaret edin.',
        },
      },
    },
    walkthrough_finance_business: {
      title: 'Nakit Akışı, Yorumlar ve Büyümeyi İzleyin',
      steps: {
        fb_ledger: {
          title: 'Finans Defterinizi İnceleyin',
          instruction: 'Günlük gelir, YZ API faturaları, kira, sunucu ücretleri ve net stüdyo kârını denetlemek için üst HUD’daki Nakit Bakiyesine tıklayın.',
        },
        fb_products: {
          title: 'Ürünler’de Geliri Büyütün',
          instruction: 'İş ve Pazarlama kampanyaları açmak, Kullanıcı Yorumlarını okumak ve geri bildirimi kârlı yükseltmelere çevirmek için “Ürünler”e tıklayın.',
        },
        fb_guide_btn: {
          title: 'Rehber Merkezine Dilediğiniz Zaman Dönün',
          instruction: 'Yapılandırılmış kılavuzlar, kavram videoları veya başka bir canlı kılavuz için sağ üstteki “Rehber” düğmesini kullanın.',
        },
      },
    },
  },
};
