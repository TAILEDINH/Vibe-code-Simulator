import type { GuideLocaleBundle } from '../types';

export const GUIDE_ES_419: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Centro de guía',
    headerTitle: 'Centro de guía y recorridos interactivos',
    headerSubtitle: '{topics} temas de operación del estudio · {completed}/{total} recorridos en vivo completados',
    closeBtn: 'Cerrar',
    searchPlaceholder: 'Buscar temas, tokens, estudio...',
    emptySearch: 'No se encontraron temas que coincidan.',
    walkthroughCompletedTooltip: 'Recorrido en vivo completado',
    walkthroughAvailableTooltip: 'Recorrido interactivo disponible',
    startWalkthrough: 'Iniciar recorrido en vivo',
    replayWalkthrough: 'Repetir recorrido en vivo',
    watchConceptVideo: 'Ver video explicativo',
    whatItDoesHeading: '¿Qué hace este sistema?',
    whyItMattersHeading: 'Por qué es importante',
    stepsHeading: 'Flujo paso a paso',
    rulesHeading: 'Reglas clave',
    mistakesHeading: 'Errores comunes que evitar',
    relatedTopicsHeading: 'Temas relacionados',
    walkthroughBadge: 'Recorrido en vivo · Paso {step}/{total}',
    walkthroughExitTooltip: 'Salir del recorrido (Esc)',
    walkthroughOpenTargetPanel: 'Abrir panel objetivo',
    walkthroughBack: 'Atrás',
    walkthroughNext: 'Siguiente',
    walkthroughFinish: 'Terminar',
    hintGuideBtn: 'Guía',
    hintDismissTooltip: 'Ocultar consejo',
    windowGuideBtn: 'Guía',
    windowGuideTooltip: 'Abrir guía contextual para este panel',
    objectiveLabel: 'Objetivo',
    objectiveOpenGuideAria: 'Abrir guía del objetivo',
    glossaryExplainerBadge: 'Video explicativo 16:9',
    glossaryTakeawaysHeading: 'Claves prácticas para tu estudio',
  },
  windowHints: {
    work: 'Toma turnos para reunir capital inicial y luego da el salto a productos de IA escalables.',
    development: 'Elige el alcance del proyecto y una cuenta de IA saludable: el flujo avanzará automáticamente por las 10 etapas.',
    products: 'Revisa las calificaciones públicas y las quejas principales para planear mejoras y marketing de alto retorno.',
    ai_agents: 'Monitorea aquí tu cuota de 5 h, reserva semanal, crédito API prepago y tope mensual: los proyectos pausados se reanudan solos.',
    studio: 'Amplía Espacio físico, Estudio virtual, mejoras de hardware y servidores conforme crezcan tus usuarios.',
    academy: 'Combina la XP práctica del estudio con 6 laboratorios interactivos y 15 videos explicativos.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Demo completada — 2/2 productos lanzados',
    demoCompleteDetail: '¡Construiste y lanzaste dos productos de software! Revisa tus reportes o agrega el juego completo a tu lista de deseados en Steam.',
    demoCompleteCta: 'Ver productos y reportes',
    activeProduct1Title: 'Desarrollar producto #1: {title}',
    activeProduct2Title: 'Crear y lanzar producto #2: {title}',
    activeProductDetail: 'Guía la planeación, UI/UX, implementación, correcciones de QA y lanzamiento hasta publicar tu producto.',
    activeProductCta: 'Abrir proyecto activo',
    firstProductTitle: 'Crea y lanza tu primer sitio web o app móvil',
    firstProductDetail: 'Elige una idea de sitio web o app móvil, selecciona una cuenta y modelo de IA y comienza el producto #1.',
    firstProductCta: 'Abrir ideas de producto',
    academyLessonDetail: 'Completa una lección seleccionada de la Academia para fortalecer tus habilidades de Diseño, Técnica, Producto, Negocio o IA antes del producto #2.',
    secondProductTitle: 'Crea y lanza tu segundo sitio web o app móvil',
    secondProductDetail: 'Aplica lo aprendido con el producto #1 para lanzar tu segundo producto y completar la Demo.',
  },
  academyNav: {
    tabHub: '5 academias de aprendizaje',
    tabSkills: 'Perfil de habilidades y XP',
    tabLabs: 'Laboratorios interactivos (6)',
    tabGlossary: 'Videos del glosario ({count})',
    lessonsCompleted: 'Lecciones completadas',
    openPracticalAcademies: 'Abrir las 5 academias',
  },
  topics: {
    getting_started: {
      category: 'Ciclo principal',
      title: 'Primeros pasos y ciclo principal',
      summary: 'Aprende cómo los trabajos diarios, mejoras del estudio, capacidad de IA y lanzamientos forman una startup de IA sostenible.',
      whatItDoes: 'Vibe Code Simulator modela todo el camino desde trabajar como freelancer hasta dirigir un estudio multiagente de productos de IA.',
      whyItMatters: 'El flujo de efectivo inicial paga tu primer plan de IA y mejoras del taller, desbloqueando desarrollo autónomo e ingresos recurrentes.',
      steps: [
        'Toma turnos en «Trabajos» para juntar capital inicial mientras cuidas tu energía personal.',
        'Activa una suscripción de IA o cuenta API en «IA y Ops» para que tus proyectos puedan correr.',
        'Comienza tu primer proyecto en «Desarrollo» y publícalo en «Productos».',
        'Supervisa tu efectivo en el «Libro financiero» y reinvierte ganancias en mejoras y marketing.',
      ],
      rules: [
        'El trabajo manual consume energía; descansa o duerme desde el panel del reloj para recuperarla.',
        'Los proyectos avanzan de forma continua mientras la simulación corre (0.5x a 4x) y haya cuota de IA disponible.',
        'Revisa el HUD superior: Dinero, Capacidad IA y Energía resumen el estado del estudio.',
      ],
      mistakes: [
        'Dejar la simulación en pausa esperando que los proyectos o ingresos avancen solos.',
        'Lanzar un producto sin revisar errores de QA ni impulsar usuarios con marketing.',
      ],
    },
    physical_space: {
      category: 'Mundo y estudio',
      title: 'Espacio físico y mapa del estudio',
      summary: 'Tu estudio 2.5D crece desde un pequeño escritorio en tu recámara hasta un campus completo conforme amplías el espacio.',
      whatItDoes: 'El espacio físico define el nivel de tu estudio, la capacidad de estaciones y el entorno visual del mapa principal.',
      whyItMatters: 'Mejorar el espacio elimina cuellos de botella de equipo, aumenta el prestigio y desbloquea talleres más grandes.',
      steps: [
        'Abre «Estudio» en la barra inferior y entra a la pestaña «Espacio físico».',
        'Verifica el efectivo y los requisitos para el siguiente nivel de instalaciones.',
        'Haz clic en «Mejorar» cuando estés listo: tu mundo 2.5D se actualizará de inmediato.',
      ],
      rules: [
        'Los locales más grandes aumentan la renta mensual fija en el libro financiero.',
        'Con las ventanas cerradas puedes moverte y hacer zoom libremente en el mapa 2.5D.',
      ],
      mistakes: [
        'Mudarte a una oficina costosa antes de que tus ingresos recurrentes cubran la renta mensual.',
      ],
    },
    jobs_daily_life: {
      category: 'Ciclo principal',
      title: 'Trabajos, energía y vida diaria',
      summary: 'Genera capital inicial confiable mediante trabajos de medio tiempo, proyectos freelance y control diario de energía.',
      whatItDoes: 'El panel «Trabajos» brinda tareas pagadas al instante que transforman tu tiempo y energía en dinero y XP inicial.',
      whyItMatters: 'Cuando aún no tienes ingresos recurrentes —o si baja el saldo— estos trabajos evitan la quiebra sin endeudarte.',
      steps: [
        'Abre «Trabajos» desde la barra inferior.',
        'Elige un turno o contrato freelance que encaje con tu energía y habilidades.',
        'Cuida la barra de energía arriba y usa «Dormir» cuando esté baja.',
      ],
      rules: [
        'Los trabajos manuales gastan energía; dormir avanza al día siguiente por la mañana y la recarga por completo.',
        'Al subir tus habilidades y reputación se desbloquean contratos freelance mejor pagados.',
      ],
      mistakes: [
        'Quedarte haciendo trabajos manuales para siempre en vez de pasar a productos de IA escalables.',
      ],
    },
    ai_factory_hq: {
      category: 'Mundo y estudio',
      title: 'Sede Vibe Studio y organización',
      summary: 'Crece desde un solo escritorio hasta departamentos de IA coordinados con roles especializados y supervisión.',
      whatItDoes: 'La sede Vibe Studio integra hardware físico, módulos virtuales y agentes de IA orquestados en una misma línea de producción.',
      whyItMatters: 'Los departamentos coordinados entregan mejor calidad más rápido y reducen fallas tras el lanzamiento.',
      steps: [
        'Mejora tu Espacio físico y las etapas del Estudio virtual desde la ventana «Estudio».',
        'Asigna agentes y reglas de enrutamiento en «IA y Ops».',
        'Usa aprobaciones humanas en hitos clave para asegurar la calidad de cada lanzamiento.',
      ],
      rules: [
        'La capacidad productiva depende de los roles de los agentes y del cupo activo de tus cuentas de IA.',
        'Abre el Mapa virtual en «Estudio» para ver cómo opera tu organización en vivo.',
      ],
      mistakes: [
        'Activar demasiados agentes simultáneos en una sola cuenta pequeña sin respaldo.',
      ],
    },
    virtual_studio: {
      category: 'Mundo y estudio',
      title: 'Estudio virtual y módulos de departamento',
      summary: 'Desbloquea pisos virtuales para organizar agentes de Desarrollo, Diseño, Investigación, QA, Marketing y Estrategia.',
      whatItDoes: 'Las etapas del Estudio virtual amplían tu estructura de IA de un módulo básico a una sede de 6 departamentos.',
      whyItMatters: 'Cada etapa desbloquea bonos de coordinación y vuelve más eficiente la colaboración multiagente.',
      steps: [
        'Abre «Estudio» y haz clic en la pestaña «Estudio virtual».',
        'Revisa el costo de la siguiente etapa y qué módulos de departamento desbloquea.',
        'Desbloquea las etapas en orden y haz clic en «Ver mapa virtual» para observar los módulos en vivo.',
      ],
      rules: [
        'Las etapas virtuales se desbloquean en secuencia (Etapa 0 → 1 → 2 → 3).',
        'Son inversiones de una sola vez que se conservan de forma permanente en tu partida.',
      ],
      mistakes: [
        'Desbloquear módulos virtuales y olvidar asignar agentes activos en «IA y Ops».',
      ],
    },
    build_studio: {
      category: 'Mundo y estudio',
      title: 'Build Studio: construcción isométrica 32×32',
      summary: 'Diseña cuartos, instala puertas y ventanas, amuebla estaciones y asigna departamentos de IA en la cuadrícula 32×32.',
      whatItDoes: 'Build Studio tiene 3 zonas: barra superior de estructura, catálogo izquierdo con 6 categorías y filtros, e inspector contextual a la derecha.',
      whyItMatters: 'Los agentes de IA necesitan puertas despejadas, salas bien asignadas y lugares de trabajo accesibles para rendir al máximo.',
      steps: [
        'Usa la barra superior (Sala, Pared, Puerta, Ventana, Piso) o la pestaña Estructura para trazar habitaciones y entradas en el terreno 32×32.',
        'Explora Muebles, Equipo, Servicios o Decoración a la izquierda (filtrando por función o departamento) y previsualiza en la cuadrícula.',
        'Presiona R (o Rotar) para orientar el mobiliario. Las casillas verdes confirman colocación válida; las rojas indican choque o bloqueo.',
        'Usa «Seleccionar» para editar objetos colocados (Mover, Rotar 90° o Vender con 70% de reembolso) o salas (Departamento, piso/paredes, tamaño, dividir o combinar).',
      ],
      rules: [
        'Las capas importan: objetos de piso requieren casillas libres, monitores/laptops van sobre escritorios, objetos de pared en muros y alfombras debajo.',
        'Vender un objeto reembolsa de inmediato el 70% de su precio; Deshacer / Rehacer (Ctrl+Z / Ctrl+Y) te permite probar diseños con confianza.',
        'Presiona Esc una vez para cancelar la colocación o selección, y otra vez (o «Listo») para salir de Build Studio.',
      ],
      mistakes: [
        'Construir una habitación cerrada sin al menos una puerta: los agentes no podrán entrar.',
        'Pegar escritorios frente a una puerta bloqueando el paso hacia la estación de trabajo.',
      ],
    },
    workshops_upgrades: {
      category: 'Mundo y estudio',
      title: 'Talleres, hardware y servidores',
      summary: 'Invierte en mejoras de equipo y servidores para elevar la calidad, velocidad y capacidad de usuarios activos.',
      whatItDoes: 'Las mejoras de estudio dan bonos técnicos permanentes (estaciones QA, equipos dev), mientras que los servidores soportan el tráfico real.',
      whyItMatters: 'Sin servidores suficientes, los productos exitosos sufren caídas y malas reseñas; el hardware mejora todos tus futuros proyectos.',
      steps: [
        'Abre «Estudio» y alterna entre «Mejoras del estudio» y «Servidores y hosting».',
        'Compra pronto mejoras de alto impacto como equipo de QA y estaciones de trabajo.',
        'Revisa la carga de servidores frente a tus usuarios activos cada vez que lances campañas.',
      ],
      rules: [
        'Cada mejora eleva permanentemente su estadística (calidad, velocidad, confiabilidad o capacidad).',
        'Los planes de servidor más altos tienen costos recurrentes registrados en el libro financiero.',
      ],
      mistakes: [
        'Lanzar grandes campañas de marketing cuando la capacidad del servidor ya está casi llena.',
      ],
    },
    product_development: {
      category: 'Crear y lanzar',
      title: 'Línea de desarrollo de productos',
      summary: 'Lleva tus proyectos de software por 10 etapas reales de ingeniería, desde requisitos y arquitectura hasta QA y entrega.',
      whatItDoes: 'La ventana «Desarrollo» corre flujos donde los modelos de IA completan cada fase, suman calidad y detectan fallas antes del estreno.',
      whyItMatters: 'Una alta calidad interna sin errores abiertos impulsa calificaciones de 4.5★–5.0★, retención y suscriptores de pago.',
      steps: [
        'Abre «Desarrollo» en la barra inferior e inicia un proyecto nuevo o una actualización de producto.',
        'Elige tipo de producto, audiencia, alcance de funciones y una cuenta/modelo de IA disponible.',
        'Monitorea las 10 etapas; si se agota la cuota, cambia de cuenta o recarga saldo para continuar.',
        'Completa la Entrega para publicar tu lanzamiento en el catálogo de «Productos».',
      ],
      rules: [
        'Los modelos de programación y razonamiento logran mayor calidad y menos errores al programar y depurar.',
        'Cada versión guarda su propio historial de tokens, evaluación de calidad y defectos.',
      ],
      mistakes: [
        'Usar un modelo demasiado barato y débil en una arquitectura compleja y gastar más tokens luego corrigiendo errores.',
      ],
    },
    audience_features: {
      category: 'Crear y lanzar',
      title: 'Audiencia y alcance de funciones',
      summary: 'Alinea la categoría del producto, el estilo visual y las funciones con lo que tus usuarios realmente valoran.',
      whatItDoes: 'Tus elecciones al crear o actualizar definen la satisfacción esperada, el consumo de tokens y el potencial de monetización.',
      whyItMatters: 'Agregar demasiadas funciones al inicio vacía efectivo y cuotas; actualizar según las quejas reales da el mayor retorno.',
      steps: [
        'Lanza v1.0 con un MVP enfocado para salir rápido al mercado y aprender pronto.',
        'Tras publicar, revisa Reseñas de usuarios y Quejas accionables en «Productos».',
        'Haz clic en «Crear mejora» sobre las quejas principales para publicar v2.0+ con mejor calificación.',
      ],
      rules: [
        'Más funciones implican mayor consumo de tokens y complejidad técnica en las 10 etapas.',
        'Resolver quejas repetidas mejora al mismo tiempo las estrellas y la retención.',
      ],
      mistakes: [
        'Ignorar las quejas de los usuarios mientras gastas fuerte en marketing: los clientes insatisfechos se van rápido.',
      ],
    },
    ai_agents: {
      category: 'Infraestructura IA',
      title: 'Agentes de IA y orquestación',
      summary: 'Configura agentes especializados, enrutamiento y operaciones IA tras el lanzamiento para automatizar el estudio.',
      whatItDoes: '«IA y Ops» te permite administrar trabajadores de IA, prioridades de modelos y operaciones automáticas en productos activos.',
      whyItMatters: 'Una buena orquestación evita pausas cuando una cuenta llena su cuota de 5 h redirigiendo el trabajo a cuentas de respaldo.',
      steps: [
        'Abre «IA y Ops» desde la barra inferior.',
        'Revisa cuentas activas, orden de prioridad e interruptores de respaldo (failover).',
        'Asigna modelos apropiados para código, revisión y operación en vivo.',
      ],
      rules: [
        'Las cuentas Prioridad #1 atienden primero; las de respaldo entran en acción cuando el failover está activo.',
        'Las operaciones IA en productos publicados consumen tokens continuos a cambio de calidad y soporte automáticos.',
      ],
      mistakes: [
        'Dejar una cuenta bloqueada sin revisar el motivo (cuota 5 h, crédito API o tope mensual).',
      ],
    },
    providers_models: {
      category: 'Infraestructura IA',
      title: 'Proveedores, planes y modelos de IA',
      summary: 'Comprende la diferencia entre proveedores, planes de suscripción vs. API de pago por uso y modelos especializados.',
      whatItDoes: 'Los proveedores gestionan cuentas y tarifas; cada plan desbloquea motores específicos (Rápido, Código, Razonamiento, Multimodal).',
      whyItMatters: 'Elegir la potencia justa según la complejidad maximiza tu margen: rápidos para tareas simples y potentes para productos insignia.',
      steps: [
        'Abre «IA y Ops» y explora el catálogo de Proveedores y Cuentas.',
        'Compara suscripciones fijas (cuotas predecibles de 5 h y semanales) frente a API de pago por uso (crédito prepago flexible).',
        'Usa la barra de modelos para comparar velocidad, nivel de código y precio por token.',
      ],
      rules: [
        'Las cuentas de suscripción se recargan en ciclos fijos de 5 horas y 7 días.',
        'Las cuentas API descuentan del saldo prepago y respetan tu tope mensual de gasto.',
      ],
      mistakes: [
        'Pensar que una cuenta API puede seguir gastando después de llegar a su tope mensual.',
      ],
    },
    tokens_api_credit: {
      category: 'Infraestructura IA',
      title: 'Tokens, cuotas, crédito API y recuperación',
      summary: 'Domina cuotas de 5 h, reservas semanales, crédito API prepago, topes mensuales y reactivación inmediata de proyectos.',
      whatItDoes: 'Cada solicitud de IA consume tokens de entrada y salida. El estudio rastrea consumo, disponibilidad y motivos de pausa en vivo.',
      whyItMatters: 'Saber exactamente por qué se pausó un proyecto te deja resolverlo en un clic: Recargar, Subir tope mensual o Cambiar cuenta.',
      steps: [
        'Haz clic en Capacidad IA en el HUD superior cuando aparezca una alerta o bloqueo rojo.',
        'Revisa cuota de 5 h, reserva semanal, crédito prepago y tope mensual.',
        'Si el crédito está en $0, recarga; si el gasto del mes llegó al tope, sube el límite mensual.',
        'Los proyectos pausados se reanudan solos en cuanto su cuenta vuelve a estar disponible.',
      ],
      rules: [
        'Una cuenta API requiere AMBAS condiciones: Crédito prepago > $0 Y Gasto mensual < Tope mensual.',
        'La recarga automática puede reponer crédito desde tu caja cuando el saldo baje de $25.',
        'Cambiar un proyecto pausado a otra cuenta saludable retoma el trabajo al instante.',
      ],
      mistakes: [
        'Recargar crédito prepago olvidando que el gasto mensual ya alcanzó el tope configurado.',
      ],
    },
    product_business: {
      category: 'Crecimiento y finanzas',
      title: 'Productos, versiones, reseñas y operación',
      summary: 'Administra tu portafolio activo, revisa calificaciones, publica mejoras, revierte versiones y activa operaciones IA.',
      whatItDoes: 'La ventana «Productos» centraliza cada lanzamiento: usuarios activos, clientes de pago, reseñas y retorno de tokens.',
      whyItMatters: 'Los mejores estudios no se quedan en v1.0: iterar sobre quejas reales convierte lanzamientos sencillos en éxitos muy rentables.',
      steps: [
        'Abre «Productos» en la barra inferior y selecciona un producto activo.',
        'Revisa los 4 indicadores clave: Calidad IA, Calificación pública, Usuarios activos y Tokens y costo.',
        'Inspecciona las quejas accionables y haz clic en «Crear mejora» para corregir prioridades.',
        'Usa «Versiones y reversión» si necesitas comparar o restaurar una versión anterior.',
      ],
      rules: [
        'La calidad IA interna y la calificación pública son métricas distintas, y ambas impulsan el crecimiento.',
        'Archivar retira un producto sin borrar su historial financiero.',
      ],
      mistakes: [
        'Lanzar 10 apps v1.0 abandonadas en lugar de pulir 2 o 3 productos insignia con excelentes reseñas.',
      ],
    },
    finance_ledger: {
      category: 'Crecimiento y finanzas',
      title: 'Libro financiero y flujo de efectivo',
      summary: 'Revisa cada ingreso y gasto: trabajos, suscripciones de productos, facturas de IA, servidores y mejoras.',
      whatItDoes: 'Hacer clic en tu saldo del HUD superior abre el libro financiero con desglose por categoría, ganancia neta y registro de movimientos.',
      whyItMatters: 'Detectar si los gastos de API o servidores superan tus ingresos te permite ajustar antes de quedarte sin dinero.',
      steps: [
        'Haz clic en tu saldo en el HUD superior cuando quieras para abrir el libro financiero.',
        'Filtra ingresos y egresos y revisa tus costos fijos mensuales (renta, suscripciones, servidores).',
        'Compara tu flujo neto diario con el costo de las mejoras antes de gastar.',
      ],
      rules: [
        'Cada movimiento —incluidas recargas API y recargas automáticas— queda registrado con hora exacta.',
        'Lograr ganancia recurrente positiva en productos es el paso clave para dejar los trabajos manuales.',
      ],
      mistakes: [
        'Gastar todo tu efectivo en una mejora justo antes de que se cobren la renta o las suscripciones de IA.',
      ],
    },
    marketing: {
      category: 'Crecimiento y finanzas',
      title: 'Marketing y adquisición de usuarios',
      summary: 'Ejecuta campañas dirigidas en cada producto para aumentar usuarios activos, clientes de pago y reputación.',
      whatItDoes: 'En la pestaña «Negocio y marketing» de cada producto activo puedes lanzar campañas según tu presupuesto y madurez.',
      whyItMatters: 'Hasta un producto 99/100 crece lento sin difusión; el marketing inteligente multiplica el retorno de tus mejores lanzamientos.',
      steps: [
        'Abre «Productos», elige un lanzamiento bien pulido y entra en «Negocio y marketing».',
        'Verifica la capacidad de servidores en «Estudio → Servidores y hosting» antes de campañas grandes.',
        'Lanza la campaña y observa cómo suben los usuarios activos y de pago.',
      ],
      rules: [
        'Una mejor calificación con estrellas aumenta la conversión de tus campañas.',
        'El costo de la campaña se cobra al inicio y aparece en el libro financiero.',
      ],
      mistakes: [
        'Promocionar un producto con errores y baja calificación: los nuevos usuarios dejan malas reseñas y afectan tu reputación.',
      ],
    },
    academy: {
      category: 'Maestría y sistema',
      title: 'Academia, laboratorios y videos del glosario',
      summary: 'Desarrolla habilidades prácticas de ingeniería IA en 5 academias, 6 laboratorios interactivos y 15 videos explicativos.',
      whatItDoes: 'La Academia combina XP práctica del estudio con cursos estructurados, simulaciones de tokens/enrutamiento y videos cortos.',
      whyItMatters: 'Habilidades más altas (Diseño, Técnica, Producto, Negocio y Maestría IA) mejoran calidad, velocidad y funciones avanzadas.',
      steps: [
        'Abre «Academia» desde la barra inferior.',
        'Cambia entre 5 academias, Perfil de habilidades y XP, Laboratorios interactivos y Videos del glosario.',
        'Mira cualquier video 16:9 para dominar conceptos reales de arquitectura de IA.',
      ],
      rules: [
        'La práctica genera dominio: lanzar productos reales otorga XP práctica además de las lecciones.',
        'También puedes abrir videos del glosario directamente desde los temas de este Centro de guía.',
      ],
      mistakes: [
        'Saltarte los laboratorios interactivos cuando recién aprendes sobre tokens, ventanas de contexto y enrutamiento.',
      ],
    },
    saves_settings: {
      category: 'Maestría y sistema',
      title: 'Guardado, velocidad, idioma y ajustes',
      summary: 'Controla la velocidad, cambia entre 15 idiomas y 23 monedas cuando quieras, administra partidas y reinicia con seguridad.',
      whatItDoes: 'El HUD superior, el reloj inferior derecho y el menú de pausa (Esc) mantienen todos los controles del sistema ordenados.',
      whyItMatters: 'Separar bien los controles evita reinicios accidentales y te permite experimentar con varias ranuras de guardado.',
      steps: [
        'Usa el reloj inferior derecho para pausar, cambiar velocidad (0.5x–4x) o dormir para recargar energía.',
        'Presiona Esc o el ícono de Menú arriba a la derecha para guardar, cargar, abrir el Centro de guía o reiniciar.',
        'Cambia de idioma o silencia el audio al instante arriba a la derecha, y elige una moneda independiente en Ajustes.',
      ],
      rules: [
        'El autoguardado corre periódicamente y también puedes crear guardados manuales en el menú de pausa.',
        'Esc cierra ventanas abiertas o abre el menú de pausa.',
      ],
      mistakes: [
        'Olvidar guardar un respaldo manual antes de probar una estrategia de expansión arriesgada.',
      ],
    },
  },
  walkthroughs: {
    walkthrough_first_job: {
      title: 'Tu primer turno y el HUD principal',
      steps: {
        fj_top_hud: {
          title: 'Lee tus 3 indicadores clave',
          instruction: 'La barra superior muestra Saldo, Capacidad IA y Energía de un vistazo. Cuida tu energía al trabajar turnos.',
          tip: 'Haz clic en tu saldo cuando quieras para abrir el libro financiero.',
        },
        fj_open_jobs: {
          title: 'Abre el panel Trabajos',
          instruction: 'Haz clic en «Trabajos» abajo para ver turnos y proyectos freelance que generan tu capital inicial.',
        },
        fj_time_sleep: {
          title: 'Controla la velocidad y el descanso',
          instruction: 'El reloj inferior derecho te permite pausar, acelerar hasta 4x o dormir cuando baje tu energía.',
          tip: 'Puedes abrir de nuevo este recorrido cuando quieras desde el botón «Guía» arriba.',
        },
      },
    },
    walkthrough_workshop_upgrade: {
      title: 'Mejora estudio, hardware y módulos virtuales',
      steps: {
        wu_open_studio: {
          title: 'Abre la ventana Estudio',
          instruction: 'Haz clic en «Estudio» abajo para administrar Espacio físico, Estudio virtual, Hardware y Servidores.',
        },
        wu_review_studio_window: {
          title: 'Ayuda contextual en cada panel',
          instruction: 'Cada ventana principal tiene un botón «? Guía» en el encabezado que te lleva directo a su guía.',
          tip: 'Mejora pronto QA y estaciones de trabajo para elevar la calidad de todos tus proyectos futuros.',
        },
        wu_check_cash: {
          title: 'Equilibra mejoras y flujo de efectivo',
          instruction: 'Antes de comprar oficinas o servidores más altos, haz clic en tu saldo para revisar tus costos fijos mensuales.',
        },
      },
    },
    walkthrough_create_product: {
      title: 'Comienza y lanza tu primer producto de IA',
      steps: {
        cp_check_ai: {
          title: 'Revisa primero tu Capacidad IA',
          instruction: 'Checa el indicador Capacidad IA arriba. Si muestra sin plan o alerta roja, haz clic para activar o recargar.',
        },
        cp_open_build: {
          title: 'Abre Desarrollo (línea de producto)',
          instruction: 'Haz clic en «Desarrollo» abajo para iniciar un proyecto nuevo y seguir sus 10 etapas técnicas.',
        },
        cp_open_products: {
          title: 'Administra lanzamientos en Productos',
          instruction: 'Cuando termine la Entrega, entra a «Productos» para revisar calificaciones, quejas, marketing y mejoras v2.0.',
        },
      },
    },
    walkthrough_ai_accounts: {
      title: 'Administra cuentas IA, crédito API y recuperación',
      steps: {
        ai_hud_chip: {
          title: 'Estado IA en vivo y bloqueos',
          instruction: 'Pasa el cursor sobre Capacidad IA para ver cuota 5 h, reserva semanal, crédito y tope mensual; haz clic para gestionar cuentas.',
        },
        ai_dock_ops: {
          title: 'Centro de control IA y Ops',
          instruction: 'Configura en «IA y Ops» suscripciones, crédito API prepago, topes mensuales y respaldo prioritario.',
          tip: 'Si un proyecto se pausa por crédito API o tope mensual, recargar o subir el tope lo reanuda automáticamente.',
        },
        ai_academy_videos: {
          title: 'Domina tokens y enrutamiento en la Academia',
          instruction: 'Visita «Academia» para aprovechar 6 laboratorios interactivos y 15 videos sobre tokens, contexto y balanceo de carga.',
        },
      },
    },
    walkthrough_finance_business: {
      title: 'Sigue flujo de efectivo, reseñas y crecimiento',
      steps: {
        fb_ledger: {
          title: 'Revisa tu libro financiero',
          instruction: 'Haz clic en tu saldo en el HUD superior para revisar ingresos diarios, facturas API, renta, servidores y ganancia neta.',
        },
        fb_products: {
          title: 'Haz crecer ingresos en Productos',
          instruction: 'Abre «Productos» para lanzar campañas de marketing, leer reseñas y convertir quejas en mejoras rentables.',
        },
        fb_guide_btn: {
          title: 'Regresa al Centro de guía cuando quieras',
          instruction: 'Usa el botón «Guía» arriba a la derecha siempre que necesites pasos detallados, videos del glosario o un recorrido.',
        },
      },
    },
  },
};
