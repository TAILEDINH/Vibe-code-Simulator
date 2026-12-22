import type { DeepPartial } from '../deepMerge';
import type { UiDict } from '../ui';
import type { TranslationDict } from '../vi';
import { ES_ES_DICT, ES_ES_UI } from './es-ES';

export const ES_419_DICT: DeepPartial<TranslationDict> = {
  ...ES_ES_DICT,
  windows: {
    ...ES_ES_DICT.windows,
    workSubtitle: 'Turnos de medio tiempo, trabajos en línea, contratos freelance, agenda y cuentas semanales.',
    studioSubtitle: 'Mejora tu equipo físico y controla los costos de hosting y servidores.',
    infraWeeklyHosting: 'Costo semanal de hosting:',
    infraDailyServerMaint: 'Servidor y mantenimiento diario:',
  },
  overview: {
    ...ES_ES_DICT.overview,
    welcomeBody: 'Haz clic en los objetos del estudio (Computadora, Tablón, Librero, Módulo IA, Rack) o usa la barra inferior.',
  },
  zones: {
    ...ES_ES_DICT.zones,
    computer: 'Computadora personal — Proyectos y desarrollo',
    notice_board: 'Tablón de empleos — Trabajo e ingresos',
  },
  life: {
    ...ES_ES_DICT.life,
    partTime: 'Medio tiempo',
    onlineGig: 'Trabajos en línea',
    rent: 'Renta',
    weeklyBillsTitle: 'Gastos fijos semanales (al terminar el domingo)',
  },
};

export const ES_419_UI: UiDict = {
  ...ES_ES_UI,
  mainMenu: {
    ...ES_ES_UI.mainMenu,
    continueGame: 'Continuar',
    newGame: 'Juego nuevo',
    loadGame: 'Cargar partida',
    guideCenter: 'Centro de ayuda',
    settings: 'Configuración',
    exitGame: 'Salir del juego',
    startNewGameTitle: 'Iniciar juego nuevo',
    startNewGameSubtitle: 'Comienza una nueva aventura desde el Día 1. Todas tus partidas guardadas seguirán seguras.',
    stayOnMenu: 'Quedarse en el menú',
  },
  settings: {
    ...ES_ES_UI.settings,
    title: 'Configuración',
    subtitle: 'Personaliza pantalla, gráficos, audio, idioma, moneda y opciones de simulación.',
    tabAudio: 'Audio',
    fpsDesc: 'Limita el renderizado a 30 o 60 FPS para evitar calentamiento en laptops.',
    controlsWheelKey: 'Rueda del mouse',
    controlsClickZonesAction: 'Abrir Computadora, Academia, Productos o Dormir',
    currencyDesc: 'Convierte solo los precios, ingresos y reportes mostrados. La economía interna siempre se calcula en USD.',
    currencySnapshotNote: 'Tipo de cambio sin conexión ({date}): 1 USD = {rate} {currency}. Cambiar de moneda nunca modifica tu saldo guardado.',
    discardBody: 'Modificaste algunas opciones que todavía no se han aplicado.',
  },
  pause: {
    ...ES_ES_UI.pause,
    settings: 'Configuración',
    returnMainMenu: 'Regresar al menú principal',
    saveAndMenu: 'Guardar y regresar',
    menuWithoutSave: 'Regresar sin guardar',
  },
  demoEnding: {
    ...ES_ES_UI.demoEnding,
    featAcademyBody: '5 academias completas, árbol de IA de 8 niveles, laboratorios y videos.',
    reviewProductsBtn: 'Revisar productos y reportes',
    returnMainMenuBtn: 'Regresar al menú principal',
    wishlistBtn: 'AGREGAR A DESEADOS EN STEAM',
  },
  topBar: {
    ...ES_ES_UI.topBar,
    guideBtn: 'Ayuda',
    guideTooltip: 'Abrir Centro de ayuda y recorridos interactivos',
  },
};
