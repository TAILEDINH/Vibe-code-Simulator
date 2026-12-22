import type { GuideLocaleBundle } from '../types';

export const GUIDE_ES_ES: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Centro de guía',
    headerTitle: 'Centro de guía y recorridos interactivos',
    headerSubtitle: '{topics} temas de gestión del estudio · {completed}/{total} recorridos en directo completados',
    closeBtn: 'Cerrar',
    searchPlaceholder: 'Buscar temas, tokens, estudio...',
    emptySearch: 'No se encontraron temas de la guía.',
    walkthroughCompletedTooltip: 'Recorrido en directo completado',
    walkthroughAvailableTooltip: 'Recorrido interactivo disponible',
    startWalkthrough: 'Iniciar recorrido en directo',
    replayWalkthrough: 'Repetir recorrido en directo',
    watchConceptVideo: 'Ver vídeo explicativo',
    whatItDoesHeading: '¿Qué hace este sistema?',
    whyItMattersHeading: 'Por qué importa',
    stepsHeading: 'Proceso paso a paso',
    rulesHeading: 'Reglas clave',
    mistakesHeading: 'Errores frecuentes que evitar',
    relatedTopicsHeading: 'Temas relacionados',
    walkthroughBadge: 'Recorrido en directo · Paso {step}/{total}',
    walkthroughExitTooltip: 'Salir del recorrido (Esc)',
    walkthroughOpenTargetPanel: 'Abrir panel correspondiente',
    walkthroughBack: 'Anterior',
    walkthroughNext: 'Siguiente',
    walkthroughFinish: 'Finalizar',
    hintGuideBtn: 'Guía',
    hintDismissTooltip: 'Ocultar consejo',
    windowGuideBtn: 'Guía',
    windowGuideTooltip: 'Abrir guía contextual de este panel',
    objectiveLabel: 'Objetivo',
    objectiveOpenGuideAria: 'Abrir guía del objetivo',
    glossaryExplainerBadge: 'Vídeo explicativo 16:9',
    glossaryTakeawaysHeading: 'Claves prácticas para el estudio',
  },
  windowHints: {
    work: 'Acepta turnos para reunir capital inicial y luego da el salto a productos de IA escalables.',
    development: 'Elige el alcance del proyecto y una cuenta de IA saludable: la línea de producción completará las 10 fases automáticamente.',
    products: 'Revisa las valoraciones públicas y las quejas principales para planificar mejoras y marketing rentables.',
    ai_agents: 'Controla aquí la cuota de 5 h, la bolsa semanal, el crédito API prepago y el límite mensual: los proyectos en pausa se reanudan solos.',
    studio: 'Amplía Espacio físico, Estudio virtual, mejoras de hardware y servidores a medida que crezcan los usuarios.',
    academy: 'Combina la XP práctica del estudio con 6 laboratorios interactivos y 15 vídeos explicativos.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Demo completada — 2/2 productos lanzados',
    demoCompleteDetail: '¡Has creado y lanzado dos productos de software! Revisa tus informes o añade el juego completo a tu lista de deseados en Steam.',
    demoCompleteCta: 'Ver productos e informes',
    activeProduct1Title: 'Desarrollar producto n.º 1: {title}',
    activeProduct2Title: 'Crear y lanzar producto n.º 2: {title}',
    activeProductDetail: 'Dirige planificación, UI/UX, implementación, correcciones QA y lanzamiento hasta publicar tu producto.',
    activeProductCta: 'Abrir proyecto activo',
    firstProductTitle: 'Crea y lanza tu primera web o app móvil',
    firstProductDetail: 'Elige una idea de web o app móvil, selecciona cuenta y modelo de IA y empieza el producto n.º 1.',
    firstProductCta: 'Abrir ideas de producto',
    academyLessonDetail: 'Completa una lección seleccionada de la Academia para reforzar tus habilidades de Diseño, Técnica, Producto, Negocio o IA antes del producto n.º 2.',
    secondProductTitle: 'Crea y lanza tu segunda web o app móvil',
    secondProductDetail: 'Aplica lo aprendido en el producto n.º 1 para lanzar tu segundo producto y completar la Demo.',
  },
  academyNav: {
    tabHub: '5 academias de formación',
    tabSkills: 'Perfil de habilidades y XP',
    tabLabs: 'Laboratorios interactivos (6)',
    tabGlossary: 'Vídeos del glosario ({count})',
    lessonsCompleted: 'Lecciones completadas',
    openPracticalAcademies: 'Abrir las 5 academias',
  },
  topics: {
    getting_started: {
      category: 'Bucle principal',
      title: 'Primeros pasos y bucle principal',
      summary: 'Descubre cómo empleos, mejoras del estudio, capacidad de IA y lanzamientos se conectan en una startup de IA sostenible.',
      whatItDoes: 'Vibe Code Simulator simula el recorrido completo desde trabajar como autónomo hasta dirigir un estudio multiagente de productos IA.',
      whyItMatters: 'La liquidez inicial paga tu primer plan de IA y las mejoras del taller, desbloqueando desarrollo autónomo e ingresos recurrentes.',
      steps: [
        'Acepta turnos en «Empleos» para conseguir capital inicial cuidando tu energía personal.',
        'Activa una suscripción de IA o cuenta API en «IA y Ops» para poder ejecutar proyectos.',
        'Inicia tu primer proyecto en «Desarrollo» y publícalo en «Productos».',
        'Controla la caja en el «Libro financiero» y reinvierte los beneficios en mejoras y marketing.',
      ],
      rules: [
        'El trabajo manual consume energía; descansa o duerme desde el panel del reloj para recuperarla.',
        'Los proyectos avanzan de forma continua con la simulación activa (0,5x a 4x) y capacidad de IA disponible.',
        'Vigila la barra superior HUD: Saldo, Capacidad IA y Energía resumen la salud del estudio.',
      ],
      mistakes: [
        'Dejar la simulación en pausa esperando que avancen los proyectos o los ingresos.',
        'Publicar un producto sin revisar defectos de QA ni impulsar su alcance con marketing.',
      ],
    },
    physical_space: {
      category: 'Mundo y estudio',
      title: 'Espacio físico y mapa del estudio',
      summary: 'Tu estudio 2.5D crece desde un pequeño escritorio de dormitorio hasta un campus completo al ampliar tus instalaciones.',
      whatItDoes: 'El espacio físico determina el nivel del estudio, la capacidad de puestos y el entorno visual del mapa principal.',
      whyItMatters: 'Ampliar el local elimina cuellos de botella de hardware, sube el prestigio y desbloquea mayores talleres.',
      steps: [
        'Abre «Estudio» en la barra inferior y selecciona la pestaña «Espacio físico».',
        'Comprueba el dinero y los hitos necesarios para el siguiente nivel de local.',
        'Pulsa «Mejorar» cuando estés listo: tu mundo 2.5D se actualizará al instante.',
      ],
      rules: [
        'Los espacios más grandes incrementan el alquiler mensual fijo en el libro financiero.',
        'Con las ventanas cerradas puedes mover y hacer zoom libremente por el mapa 2.5D.',
      ],
      mistakes: [
        'Pasar a una oficina cara antes de que los ingresos recurrentes cubran el alquiler mensual.',
      ],
    },
    jobs_daily_life: {
      category: 'Bucle principal',
      title: 'Empleos, energía y vida diaria',
      summary: 'Consigue capital inicial seguro con turnos a tiempo parcial, encargos freelance y una buena gestión de energía.',
      whatItDoes: 'El panel «Empleos» ofrece trabajos pagados al instante que convierten tiempo y energía en dinero y XP inicial.',
      whyItMatters: 'Mientras no tengas ingresos estables —o si baja la caja— los empleos evitan la quiebra sin asumir deudas.',
      steps: [
        'Abre «Empleos» desde la barra inferior.',
        'Elige un turno o encargo freelance acorde a tu energía y habilidades actuales.',
        'Controla el indicador de energía arriba y pulsa «Dormir» cuando baje demasiado.',
      ],
      rules: [
        'Los trabajos manuales consumen energía; dormir avanza hasta la mañana siguiente y la restaura por completo.',
        'Al subir habilidades y reputación se desbloquean encargos freelance mejor remunerados.',
      ],
      mistakes: [
        'Quedarse haciendo trabajos manuales indefinidamente en lugar de dar el salto a productos de IA escalables.',
      ],
    },
    ai_factory_hq: {
      category: 'Mundo y estudio',
      title: 'Sede de Vibe Studio y organización',
      summary: 'Escala desde un escritorio individual hasta departamentos de IA coordinados con roles especializados y supervisión.',
      whatItDoes: 'La sede de Vibe Studio integra hardware físico, módulos virtuales y agentes IA orquestados en una sola línea productiva.',
      whyItMatters: 'Los departamentos coordinados entregan productos de mayor calidad más rápido y con menos fallos tras el lanzamiento.',
      steps: [
        'Amplía el Espacio físico y las fases del Estudio virtual desde la ventana «Estudio».',
        'Asigna agentes y reglas de enrutamiento dentro de «IA y Ops».',
        'Usa aprobaciones humanas en hitos críticos para proteger la calidad de publicación.',
      ],
      rules: [
        'El rendimiento depende tanto de los roles de los agentes como de la capacidad de tus cuentas IA.',
        'Abre el Mapa virtual en «Estudio» para visualizar tu estructura organizativa activa.',
      ],
      mistakes: [
        'Activar demasiados agentes simultáneos en una sola cuenta con cuota pequeña sin respaldo.',
      ],
    },
    virtual_studio: {
      category: 'Mundo y estudio',
      title: 'Estudio virtual y módulos de departamento',
      summary: 'Desbloquea plantas virtuales que organizan agentes de Desarrollo, Diseño, Investigación, QA, Marketing y Estrategia.',
      whatItDoes: 'Las fases del Estudio virtual amplían tu jerarquía de IA desde un módulo compacto hasta una sede de 6 departamentos.',
      whyItMatters: 'Cada fase desbloquea bonificaciones específicas de coordinación y mejora el trabajo multiagente.',
      steps: [
        'Abre «Estudio» y pulsa la pestaña «Estudio virtual».',
        'Revisa el coste de la siguiente fase y los módulos de departamento incluidos.',
        'Desbloquea las fases en orden y pulsa «Ver mapa virtual» para inspeccionar los puestos activos.',
      ],
      rules: [
        'Las fases virtuales se desbloquean en orden (Fase 0 → 1 → 2 → 3).',
        'Son inversiones únicas que permanecen para siempre en tu partida.',
      ],
      mistakes: [
        'Desbloquear módulos virtuales y olvidar asignar agentes activos en «IA y Ops».',
      ],
    },
    build_studio: {
      category: 'Mundo y estudio',
      title: 'Build Studio: construcción isométrica 32×32',
      summary: 'Diseña salas, coloca puertas y ventanas, amuebla puestos y asigna departamentos de IA en la cuadrícula 32×32.',
      whatItDoes: 'Build Studio ofrece 3 zonas: barra superior de estructura, catálogo izquierdo con 6 categorías y filtros, e inspector contextual a la derecha.',
      whyItMatters: 'Los agentes IA necesitan puertas accesibles, salas asignadas correctamente y puestos despejados para trabajar sin bloqueos.',
      steps: [
        'Usa la barra superior (Sala, Pared, Puerta, Ventana, Suelo) o la pestaña Estructura para crear habitaciones y accesos en el solar 32×32.',
        'Explora Mobiliario, Equipos, Servicios o Decoración a la izquierda (filtrando por función o departamento) y previsualiza en la cuadrícula.',
        'Pulsa R (o Rotar) para orientar cada pieza. El verde confirma colocación válida; el rojo advierte solapamiento o bloqueo.',
        'Con «Seleccionar» podrás editar objetos colocados (Mover, Rotar 90° o Vender con 70 % de reembolso) y salas (Departamento, suelo/paredes, tamaño, dividir o unir).',
      ],
      rules: [
        'Respetar las capas es clave: los objetos de suelo requieren casillas libres, monitores/portátiles van sobre mesas, elementos de pared en muros y alfombras debajo.',
        'Vender cualquier objeto devuelve al instante el 70 % de su precio; Deshacer / Rehacer (Ctrl+Z / Ctrl+Y) permite probar diseños sin riesgo.',
        'Pulsa Esc una vez para cancelar la colocación o selección, y otra vez (o «Listo») para salir de Build Studio.',
      ],
      mistakes: [
        'Cerrar una sala sin colocar al menos una puerta: los agentes no podrán entrar.',
        'Pegar escritorios justo delante de una puerta bloqueando el acceso al puesto.',
      ],
    },
    workshops_upgrades: {
      category: 'Mundo y estudio',
      title: 'Talleres, hardware y alojamiento',
      summary: 'Invierte en hardware y servidores para mejorar calidad, velocidad y capacidad de usuarios activos.',
      whatItDoes: 'Las mejoras de estudio aportan bonificaciones técnicas permanentes (bancos QA, estaciones) y los servidores sostienen el tráfico en vivo.',
      whyItMatters: 'Sin capacidad de servidor suficiente, un producto viral sufre caídas y malas reseñas; el hardware potencia todos tus futuros proyectos.',
      steps: [
        'Abre «Estudio» y alterna entre «Mejoras del estudio» y «Servidores y alojamiento».',
        'Compra pronto mejoras clave como equipamiento de QA y estaciones de trabajo.',
        'Comprueba la carga del servidor frente a los usuarios activos cada vez que lances marketing.',
      ],
      rules: [
        'Cada mejora incrementa de forma permanente la estadística indicada (calidad, velocidad, fiabilidad o capacidad).',
        'Los planes de servidor superiores generan costes recurrentes reflejados en el libro financiero.',
      ],
      mistakes: [
        'Lanzar grandes campañas de marketing con los servidores casi al límite.',
      ],
    },
    product_development: {
      category: 'Crear y lanzar',
      title: 'Línea de desarrollo de productos',
      summary: 'Guía proyectos de software por 10 fases de ingeniería reales, desde requisitos y arquitectura hasta QA y entrega.',
      whatItDoes: 'La ventana «Desarrollo» ejecuta procesos donde los modelos IA completan cada fase, suman calidad y detectan errores antes del lanzamiento.',
      whyItMatters: 'Una alta calidad interna sin fallos pendientes se traduce en notas de 4,5★–5,0★, retención y usuarios de pago.',
      steps: [
        'Abre «Desarrollo» en la barra inferior e inicia un nuevo proyecto o la mejora de un producto existente.',
        'Elige tipo de producto, público objetivo, funciones y una cuenta/modelo de IA disponible.',
        'Vigila las 10 fases; si se agota la cuota, cambia de cuenta o recarga saldo para continuar.',
        'Completa la Entrega para publicar la versión en tu catálogo de «Productos».',
      ],
      rules: [
        'Los modelos de programación y razonamiento ofrecen mejor calidad y menos fallos en implementación y depuración.',
        'Cada versión guarda su propio historial de tokens, calidad y defectos.',
      ],
      mistakes: [
        'Elegir un modelo ultrabarato demasiado débil para una arquitectura compleja y gastar después más tokens corrigiendo errores.',
      ],
    },
    audience_features: {
      category: 'Crear y lanzar',
      title: 'Encaje de público y alcance funcional',
      summary: 'Ajusta categoría, estilo visual y lista de funciones a lo que de verdad valora tu público objetivo.',
      whatItDoes: 'Tus decisiones al crear o mejorar un producto determinan la satisfacción prevista, el gasto en tokens y el potencial de ingresos.',
      whyItMatters: 'Sobrecargar funciones al principio agota caja y cuotas; las mejoras enfocadas en quejas reales dan el mejor retorno.',
      steps: [
        'Empieza la v1.0 con un MVP compacto para publicar pronto y aprender del mercado.',
        'Tras el lanzamiento, revisa Reseñas de usuarios y Quejas accionables en «Productos».',
        'Pulsa «Crear mejora» sobre las quejas prioritarias para lanzar una v2.0+ con mejor valoración.',
      ],
      rules: [
        'Cuantas más funciones añadas, mayor será el consumo de tokens y la complejidad en las 10 fases.',
        'Resolver quejas recurrentes sube tanto la nota en estrellas como la retención.',
      ],
      mistakes: [
        'Ignorar las quejas de los clientes mientras inviertes mucho en marketing: los usuarios insatisfechos abandonan rápido.',
      ],
    },
    ai_agents: {
      category: 'Infraestructura IA',
      title: 'Agentes IA y orquestación',
      summary: 'Configura agentes especializados, enrutamiento y operaciones IA post-lanzamiento para automatizar la producción.',
      whatItDoes: '«IA y Ops» te permite gestionar agentes IA, prioridades de modelos y operaciones automáticas en productos activos.',
      whyItMatters: 'Una buena orquestación evita parones cuando una cuenta agota su cuota de 5 h derivando la carga a cuentas de respaldo.',
      steps: [
        'Abre «IA y Ops» desde la barra inferior.',
        'Revisa las cuentas activas, el orden de prioridad y los interruptores de respaldo (failover).',
        'Asigna modelos adecuados para código, revisión y operación de productos en directo.',
      ],
      rules: [
        'Las cuentas Prioridad #1 atienden el tráfico primero; las de respaldo toman el relevo si el failover está activo.',
        'Las operaciones IA en productos publicados consumen tokens de forma continua a cambio de calidad y soporte automáticos.',
      ],
      mistakes: [
        'Dejar una cuenta bloqueada sin revisar el motivo (cuota 5 h, crédito API o límite mensual).',
      ],
    },
    providers_models: {
      category: 'Infraestructura IA',
      title: 'Proveedores, planes y modelos de IA',
      summary: 'Diferencia entre proveedores, suscripciones fijas frente a API de pago por uso y modelos especializados.',
      whatItDoes: 'Los proveedores alojan tus cuentas y tarifas; cada plan desbloquea motores concretos (Rápido, Código, Razonamiento, Multimodal).',
      whyItMatters: 'Ajustar el modelo a la dificultad del proyecto maximiza tu margen: modelos rápidos ahorran en tareas simples y codificadores potentes brillan en productos estrella.',
      steps: [
        'Abre «IA y Ops» y consulta el catálogo de Proveedores y Cuentas.',
        'Compara suscripciones fijas (bolsas previsibles de 5 h y semanales) con API de pago por uso (crédito prepago flexible).',
        'Usa la barra de modelos para comparar velocidad, capacidad de código y precio por token.',
      ],
      rules: [
        'Las cuentas de suscripción se recargan en ciclos fijos de 5 horas y 7 días.',
        'Las cuentas API de pago por uso descuentan del saldo prepago y respetan tu límite mensual.',
      ],
      mistakes: [
        'Suponer que una cuenta API de pago por uso puede seguir gastando tras alcanzar su límite mensual.',
      ],
    },
    tokens_api_credit: {
      category: 'Infraestructura IA',
      title: 'Tokens, cuotas, crédito API y recuperación',
      summary: 'Domina cuotas de 5 h, bolsas semanales, crédito API prepago, límites mensuales y reactivación inmediata de proyectos.',
      whatItDoes: 'Cada solicitud de IA consume tokens de entrada y salida. El estudio registra en tiempo real gasto, disponibilidad y motivo de pausa.',
      whyItMatters: 'Entender por qué se pausó un proyecto te permite desbloquearlo en un clic: Recargar, Subir límite mensual o Cambiar de cuenta.',
      steps: [
        'Pulsa el indicador Capacidad IA en el HUD superior cuando veas un aviso o bloqueo rojo.',
        'Comprueba cuota de 5 h, bolsa semanal, crédito prepago y límite mensual.',
        'Si el crédito es $0, pulsa Recargar; si el gasto del mes alcanzó el tope, sube el límite mensual.',
        'Los proyectos pausados se reanudan automáticamente en cuanto su cuenta vuelve a ser válida.',
      ],
      rules: [
        'Una cuenta API necesita AMBAS cosas: Crédito prepago > $0 Y Gasto mensual < Límite mensual.',
        'La recarga automática puede reponer crédito desde la caja del estudio cuando baje de $25.',
        'Cambiar un proyecto en pausa a otra cuenta operativa retoma el trabajo al instante.',
      ],
      mistakes: [
        'Recargar crédito prepago olvidando que el gasto del mes ya alcanzó el límite mensual.',
      ],
    },
    product_business: {
      category: 'Crecimiento y finanzas',
      title: 'Productos, versiones, reseñas y operaciones',
      summary: 'Gestiona tu cartera activa, revisa valoraciones, lanza mejoras, revierte versiones y activa operaciones IA.',
      whatItDoes: 'La ventana «Productos» es el panel de control de cada lanzamiento: usuarios activos, clientes de pago, reseñas y ROI de tokens.',
      whyItMatters: 'Los grandes estudios no se detienen en la v1.0: iterar sobre quejas reales convierte un estreno modesto en un éxito rentable.',
      steps: [
        'Abre «Productos» en la barra inferior y selecciona un producto activo.',
        'Analiza los 4 KPI principales: Calidad IA, Valoración pública, Usuarios activos y Tokens y coste.',
        'Revisa las quejas accionables y pulsa «Crear mejora» para resolver los problemas prioritarios.',
        'Usa «Versiones y reversión» si necesitas comparar o restaurar una versión anterior.',
      ],
      rules: [
        'La calidad IA interna y la valoración pública son métricas distintas, y ambas impulsan el crecimiento.',
        'Archivar retira un producto limpiamente sin borrar su historial financiero.',
      ],
      mistakes: [
        'Publicar 10 apps v1.0 sin mantenimiento en vez de pulir 2 o 3 productos estrella con gran valoración.',
      ],
    },
    finance_ledger: {
      category: 'Crecimiento y finanzas',
      title: 'Libro financiero y flujo de caja',
      summary: 'Audita cada ingreso y gasto: empleos, suscripciones de productos, facturas IA, servidores y mejoras.',
      whatItDoes: 'Pulsar tu saldo en el HUD superior abre el libro financiero con desglose por categorías, beneficio neto e historial de movimientos.',
      whyItMatters: 'Detectar si el gasto en API o servidores supera los ingresos te permite ajustar antes de quedarte sin liquidez.',
      steps: [
        'Pulsa tu saldo en el HUD superior en cualquier momento para abrir el libro financiero.',
        'Filtra ingresos y gastos y revisa los costes fijos mensuales (alquiler, suscripciones, alojamiento).',
        'Compara tu flujo neto diario con el coste de las mejoras antes de invertir.',
      ],
      rules: [
        'Cada operación —incluidas recargas API y autorrecargas— queda registrada con fecha y hora.',
        'Un beneficio recurrente positivo en productos marca el momento de dejar los empleos manuales.',
      ],
      mistakes: [
        'Gastar toda la liquidez en una mejora justo antes de que lleguen el alquiler o las suscripciones IA.',
      ],
    },
    marketing: {
      category: 'Crecimiento y finanzas',
      title: 'Marketing y captación de usuarios',
      summary: 'Lanza campañas dirigidas en cada producto para aumentar usuarios activos, conversiones de pago y reputación.',
      whatItDoes: 'En la pestaña «Negocio y marketing» de cada producto activo puedes lanzar campañas adaptadas a tu presupuesto.',
      whyItMatters: 'Incluso un producto de 99/100 crece despacio sin visibilidad; un buen marketing multiplica el ROI de tus mejores lanzamientos.',
      steps: [
        'Abre «Productos», elige un lanzamiento bien pulido y entra en «Negocio y marketing».',
        'Verifica la capacidad de servidores en «Estudio → Servidores y alojamiento» antes de grandes campañas.',
        'Inicia la campaña y observa cómo crecen los usuarios activos y de pago.',
      ],
      rules: [
        'Las valoraciones públicas altas multiplican la tasa de conversión del marketing.',
        'El coste de cada campaña se descuenta por adelantado y figura en el libro financiero.',
      ],
      mistakes: [
        'Promocionar un producto con fallos y baja nota: los nuevos usuarios dejan malas reseñas y dañan tu reputación.',
      ],
    },
    academy: {
      category: 'Maestría y sistema',
      title: 'Academia, laboratorios y vídeos del glosario',
      summary: 'Desarrolla habilidades prácticas de ingeniería IA en 5 academias, 6 laboratorios interactivos y 15 vídeos explicativos.',
      whatItDoes: 'La Academia une experiencia práctica del estudio con cursos guiados, simuladores de tokens/enrutamiento y vídeos breves.',
      whyItMatters: 'Subir tus habilidades (Diseño, Técnica, Producto, Negocio y Maestría IA) mejora directamente calidad, velocidad y funciones avanzadas.',
      steps: [
        'Abre «Academia» desde la barra inferior.',
        'Alterna entre 5 academias, Perfil de habilidades y XP, Laboratorios interactivos y Vídeos del glosario.',
        'Mira los vídeos 16:9 para dominar la arquitectura real de la IA.',
      ],
      rules: [
        'La práctica consolida el dominio: lanzar productos otorga XP práctica junto a las lecciones.',
        'También puedes abrir los vídeos del glosario directamente desde los temas de este Centro de guía.',
      ],
      mistakes: [
        'Saltarte los laboratorios interactivos al empezar con tokens, ventanas de contexto y enrutamiento.',
      ],
    },
    saves_settings: {
      category: 'Maestría y sistema',
      title: 'Guardado, velocidad, idioma y ajustes',
      summary: 'Controla la velocidad, cambia entre 15 idiomas y 23 monedas en cualquier momento, gestiona partidas y reinicia con seguridad.',
      whatItDoes: 'El HUD superior, el reloj inferior derecho y el menú de pausa (Esc) agrupan todos los controles del sistema con claridad.',
      whyItMatters: 'Mantener los controles separados evita reinicios accidentales y te permite probar estrategias con múltiples ranuras de guardado.',
      steps: [
        'Usa el reloj inferior derecho para pausar, ajustar velocidad (0,5x–4x) o dormir para recuperar energía.',
        'Pulsa Esc o el icono de Menú arriba a la derecha para guardar, cargar, abrir el Centro de guía o reiniciar.',
        'Cambia de idioma o silencia el sonido al instante arriba a la derecha, y elige una moneda independiente en Ajustes.',
      ],
      rules: [
        'El autoguardado se ejecuta periódicamente y también puedes crear guardados manuales desde el menú de pausa.',
        'Esc cierra las ventanas abiertas o despliega el menú de pausa.',
      ],
      mistakes: [
        'Olvidar guardar una copia manual antes de probar una estrategia de expansión arriesgada.',
      ],
    },
  },
  walkthroughs: {
    walkthrough_first_job: {
      title: 'Tu primer turno y el HUD principal',
      steps: {
        fj_top_hud: {
          title: 'Lee tus 3 indicadores clave',
          instruction: 'La barra superior muestra Saldo, Capacidad IA y Energía de un vistazo. Vigila tu energía durante los turnos.',
          tip: 'Pulsa en el saldo cuando quieras para abrir tu libro financiero.',
        },
        fj_open_jobs: {
          title: 'Abre el panel Empleos',
          instruction: 'Pulsa «Empleos» en la barra inferior para ver turnos y encargos freelance con los que reunir capital inicial.',
        },
        fj_time_sleep: {
          title: 'Controla la velocidad y el descanso',
          instruction: 'Usa el reloj inferior derecho para pausar, acelerar hasta 4x o dormir cuando baje tu energía.',
          tip: 'Puedes reabrir este recorrido cuando quieras desde el botón «Guía» de la barra superior.',
        },
      },
    },
    walkthrough_workshop_upgrade: {
      title: 'Mejora estudio, hardware y módulos virtuales',
      steps: {
        wu_open_studio: {
          title: 'Abre la ventana Estudio',
          instruction: 'Pulsa «Estudio» abajo para gestionar Espacio físico, Estudio virtual, Hardware y Servidores.',
        },
        wu_review_studio_window: {
          title: 'Ayuda contextual en cada panel',
          instruction: 'Cada ventana principal tiene un botón «? Guía» en su cabecera que abre directamente su guía operativa.',
          tip: 'Mejora pronto QA y estaciones de trabajo para elevar la nota de todos tus futuros proyectos.',
        },
        wu_check_cash: {
          title: 'Equilibra mejoras y liquidez',
          instruction: 'Antes de comprar oficinas o servidores superiores, pulsa en el saldo para asegurar que tus gastos fijos sean sostenibles.',
        },
      },
    },
    walkthrough_create_product: {
      title: 'Inicia y lanza tu primer producto de IA',
      steps: {
        cp_check_ai: {
          title: 'Comprueba primero tu Capacidad IA',
          instruction: 'Revisa el indicador Capacidad IA arriba. Si muestra sin plan o bloqueo rojo, púlsalo para activar o recargar una cuenta.',
        },
        cp_open_build: {
          title: 'Abre Desarrollo (línea de producto)',
          instruction: 'Pulsa «Desarrollo» abajo para iniciar un proyecto y seguir sus 10 fases de ingeniería.',
        },
        cp_open_products: {
          title: 'Gestiona tus lanzamientos en Productos',
          instruction: 'Al terminar la Entrega, abre «Productos» para revisar estrellas, quejas, marketing y mejoras v2.0.',
        },
      },
    },
    walkthrough_ai_accounts: {
      title: 'Gestiona cuentas IA, crédito API y recuperación',
      steps: {
        ai_hud_chip: {
          title: 'Estado IA en vivo y bloqueos',
          instruction: 'Pasa el cursor por Capacidad IA para ver cuota 5 h, bolsa semanal, crédito prepago y límite mensual; púlsalo para gestionar cuentas.',
        },
        ai_dock_ops: {
          title: 'Centro de control IA y Ops',
          instruction: 'Configura en «IA y Ops» suscripciones, crédito API prepago, límites mensuales y respaldo prioritario.',
          tip: 'Si un proyecto se pausa por saldo API o límite mensual, recargar o subir el límite lo reanuda automáticamente.',
        },
        ai_academy_videos: {
          title: 'Domina tokens y enrutamiento en la Academia',
          instruction: 'Visita «Academia» para acceder a 6 laboratorios interactivos y 15 vídeos sobre tokens, contexto y balanceo de carga.',
        },
      },
    },
    walkthrough_finance_business: {
      title: 'Controla flujo de caja, reseñas y crecimiento',
      steps: {
        fb_ledger: {
          title: 'Revisa tu libro financiero',
          instruction: 'Pulsa tu saldo en el HUD superior para auditar ingresos diarios, facturas API, alquiler, servidores y beneficio neto.',
        },
        fb_products: {
          title: 'Haz crecer los ingresos en Productos',
          instruction: 'Abre «Productos» para lanzar campañas de marketing, leer reseñas y convertir comentarios en mejoras rentables.',
        },
        fb_guide_btn: {
          title: 'Vuelve al Centro de guía cuando quieras',
          instruction: 'Pulsa «Guía» arriba a la derecha siempre que necesites instrucciones, vídeos del glosario o un recorrido interactivo.',
        },
      },
    },
  },
};
