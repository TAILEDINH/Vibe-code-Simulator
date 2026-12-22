import type { PluralForms } from './types';

export interface UiDict {
  common: {
    close: string;
    cancel: string;
    confirm: string;
    apply: string;
    save: string;
    delete: string;
    rename: string;
    back: string;
    on: string;
    off: string;
    active: string;
    muted: string;
    unlimited: string;
    day: string;
    week: string;
    users: string;
    quality: string;
    revenue: string;
    autosavePrefix: string;
    walkthroughDoneTitle: string;
    walkthroughDoneDetail: string;
    saveLoadErrorTitle: string;
    gameSavedTitle: string;
  };
  mainMenu: {
    continueGame: string;
    newGame: string;
    loadGame: string;
    guideCenter: string;
    settings: string;
    credits: string;
    exitGame: string;
    demoEdition: string;
    studioEdition: string;
    startNewGameTitle: string;
    startNewGameSubtitle: string;
    studioNameLabel: string;
    saveSlotNameLabel: string;
    startingSpeedLabel: string;
    startNewStudioBtn: string;
    creditsTitle: string;
    creditsDesignHeading: string;
    creditsVisualHeading: string;
    creditsAudioHeading: string;
    creditsAssetsHeading: string;
    exitTitle: string;
    exitDesktopBody: string;
    exitBrowserBody: string;
    stayOnMenu: string;
    quitApp: string;
    dayLabel: string;
  };
  settings: {
    title: string;
    subtitle: string;
    tabDisplay: string;
    tabGraphics: string;
    tabAudio: string;
    tabLanguage: string;
    tabControls: string;
    tabGameplay: string;
    windowModeTitle: string;
    windowModeDesc: string;
    windowed: string;
    borderless: string;
    fullscreen: string;
    resolutionTitle: string;
    resolutionDesc: string;
    resolutionAuto: string;
    uiScaleTitle: string;
    uiScaleDesc: string;
    uiThemeTitle: string;
    uiThemeDesc: string;
    themeLight: string;
    themeDark: string;
    qualityPresetTitle: string;
    qualityPresetDesc: string;
    presetLow: string;
    presetMedium: string;
    presetHigh: string;
    shadowTitle: string;
    shadowDesc: string;
    shadowSoft: string;
    effectsTitle: string;
    effectsDesc: string;
    effectsMinimal: string;
    effectsStandard: string;
    effectsFull: string;
    aaTitle: string;
    aaDesc: string;
    fpsTitle: string;
    fpsDesc: string;
    trafficTitle: string;
    trafficDesc: string;
    trafficLow: string;
    trafficStandard: string;
    trafficLively: string;
    muteAllTitle: string;
    muteAllDesc: string;
    masterVolTitle: string;
    masterVolDesc: string;
    musicVolTitle: string;
    musicVolDesc: string;
    sfxVolTitle: string;
    sfxVolDesc: string;
    ambientVolTitle: string;
    ambientVolDesc: string;
    uiVolTitle: string;
    uiVolDesc: string;
    testUiBtn: string;
    testSfxBtn: string;
    languageTitle: string;
    languageDesc: string;
    currencyTitle: string;
    currencyDesc: string;
    currencyPreviewLabel: string;
    currencySyncSuggestionBtn: string;
    currencySnapshotNote: string;
    controlsEsc: string;
    controlsDragKey: string;
    controlsDragAction: string;
    controlsWheelKey: string;
    controlsWheelAction: string;
    controlsRotateAction: string;
    controlsUndoAction: string;
    controlsClickZonesKey: string;
    controlsClickZonesAction: string;
    cameraSensTitle: string;
    cameraSensDesc: string;
    defaultSpeedTitle: string;
    defaultSpeedDesc: string;
    autosaveTitle: string;
    autosaveDesc: string;
    autosave1m: string;
    autosave3m: string;
    autosave5m: string;
    highReadabilityTitle: string;
    highReadabilityDesc: string;
    reducedMotionTitle: string;
    reducedMotionDesc: string;
    restoreDefaults: string;
    unsavedChanges: string;
    discardTitle: string;
    discardBody: string;
    keepEditing: string;
    discardBtn: string;
    keepDisplayTitle: string;
    keepDisplayBody: string;
    revertNow: string;
    keepChanges: string;
  };
  pause: {
    ariaLabel: string;
    kicker: string;
    resume: string;
    saveGame: string;
    loadGame: string;
    guideCenter: string;
    settings: string;
    resetRun: string;
    returnMainMenu: string;
    exitGame: string;
    confirmMenuTitle: string;
    confirmExitTitle: string;
    confirmBrowserNote: string;
    confirmSaveNote: string;
    saveAndMenu: string;
    saveAndExit: string;
    menuWithoutSave: string;
    exitWithoutSave: string;
  };
  saveManager: {
    saveTitle: string;
    loadTitle: string;
    saveSubtitle: string;
    loadSubtitle: string;
    autosaveKind: string;
    importedKind: string;
    manualKind: string;
    compatible: string;
    autoMigrates: string;
    newerBuild: string;
    corrupted: string;
    defaultSaveName: string;
    newSavePlaceholder: string;
    createSaveBtn: string;
    importBtn: string;
    exportBtn: string;
    loadBtn: string;
    overwriteBtn: string;
    recoverBackupBtn: string;
    emptySlots: string;
    savedSuccess: string;
    overwroteSuccess: string;
    loadFailed: string;
    renamedSuccess: string;
    deletedSuccess: string;
    confirmDeleteTitle: string;
    confirmOverwriteTitle: string;
  };
  sleep: {
    ariaLabel: string;
    title: string;
    wakeUpSubtitle: string;
    restoreNote: string;
    overnightSummary: string;
    activeStats: string;
    pausedSuffix: string;
    openBugsWarning: string;
    bugFixingNote: string;
    bugOpenProductsNote: string;
    stayAwake: string;
    sleeping: string;
    confirmSleep: string;
  };
  demoEnding: {
    badge: string;
    headline: string;
    story: string;
    fullGameTitle: string;
    featCategoriesTitle: string;
    featCategoriesBody: string;
    featProvidersTitle: string;
    featProvidersBody: string;
    featRouterTitle: string;
    featRouterBody: string;
    featAcademyTitle: string;
    featAcademyBody: string;
    featStudioTitle: string;
    featStudioBody: string;
    steamUrlNotice: string;
    reviewProductsBtn: string;
    returnMainMenuBtn: string;
    wishlistBtn: string;
    footerSummary: string;
  };
  topBar: {
    openAiTooltip: string;
    blockedPrefix: string;
    demoReopenTooltip: string;
    demoProgressTooltip: string;
    openLedgerTooltip: string;
    aiCapacityLabel: string;
    noPlanLabel: string;
    energyTooltip: string;
    guideBtn: string;
    guideTooltip: string;
    languageSelectorLabel: string;
    switchLight: string;
    switchDark: string;
    pauseMenuTooltip: string;
    apiCreditLabel: string;
    capLabel: string;
  };
  bottomToolbar: {
    jobs: string;
    build: string;
    products: string;
    aiOps: string;
    studio: string;
    academy: string;
  };
  timeHud: {
    morning: string;
    noon: string;
    afternoon: string;
    evening: string;
    speedSlow: string;
    speedStandard: string;
    speedFast: string;
    speedUltra: string;
    activeTasksUnit: string;
    fastForwardTooltip: string;
    sleepTooltip: string;
    goToSleep: string;
  };
  dailySummary: {
    openLedger: string;
    dismissAria: string;
    incomeShort: string;
    expenseShort: string;
    netShort: string;
  };
  plurals: {
    days: PluralForms;
    products: PluralForms;
    activeUsers: PluralForms;
    activeProjects: PluralForms;
    bugs: PluralForms;
    minutes: PluralForms;
  };
  aiBilling: {
    modelSubscription: string;
    modelPrepaidUsage: string;
    modelPayAsYouGo: string;
    modelPostpaidInvoice: string;
    modelAggregatorCredits: string;
    strategyRollingWindow: string;
    strategyTokenBucket: string;
    strategyProviderManaged: string;
    strategyFixedWindow: string;
    strategyConcurrency: string;
    usageTierLabel: string;
    nextTierLabel: string;
    maxTierLabel: string;
    rateLimitsLabel: string;
    dailyRpdLabel: string;
    monthlyCapLabel: string;
    balanceLabel: string;
    spentLabel: string;
    modelPricingLabel: string;
    cachedInputExemptHint: string;
    apiAccountsSummaryTitle: string;
    totalApiBalanceLabel: string;
    totalApiSpendLabel: string;
    noSubscriptionQuotaNote: string;
    overloadedBadge: string;
    rpdExhaustedBadge: string;
    rateLimitedBadge: string;
    spendingCapBadge: string;
    insufficientBalanceBadge: string;
  };
}

export const EN_UI: UiDict = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    apply: 'Apply',
    save: 'Save',
    delete: 'Delete',
    rename: 'Rename',
    back: 'Back',
    on: 'On',
    off: 'Off',
    active: 'Active',
    muted: 'Muted',
    unlimited: 'Unlimited',
    day: 'Day',
    week: 'Week',
    users: 'users',
    quality: 'Quality',
    revenue: 'Revenue',
    autosavePrefix: 'Autosave',
    walkthroughDoneTitle: 'Live Walkthrough Completed',
    walkthroughDoneDetail: 'Reopen Guide Center anytime from the top bar.',
    saveLoadErrorTitle: 'Save Load Error',
    gameSavedTitle: 'Game Saved',
  },
  mainMenu: {
    continueGame: 'Continue',
    newGame: 'New Game',
    loadGame: 'Load Game',
    guideCenter: 'Guide Center',
    settings: 'Settings',
    credits: 'Credits',
    exitGame: 'Exit Game',
    demoEdition: 'Demo Edition',
    studioEdition: '2.5D Studio Edition',
    startNewGameTitle: 'Start New Game',
    startNewGameSubtitle:
      'Begin a fresh founder run from Day 1. All existing save slots remain completely preserved.',
    studioNameLabel: 'Studio Name',
    saveSlotNameLabel: 'Save Slot Name',
    startingSpeedLabel: 'Starting Simulation Speed',
    startNewStudioBtn: 'Start New Studio',
    creditsTitle: 'Credits',
    creditsDesignHeading: 'Simulation Design & 2.5D World Architecture',
    creditsVisualHeading: 'Character & Environment Direction',
    creditsAudioHeading: 'Original Soundtrack & Sound Design',
    creditsAssetsHeading: 'Open Assets & Typography',
    exitTitle: 'Exit Vibe Code Simulator?',
    exitDesktopBody:
      'All saves and settings are safely written to disk. Close the application now?',
    exitBrowserBody:
      'All saves and settings are safely stored in your browser. You may safely close this browser tab at any time.',
    stayOnMenu: 'Stay on Menu',
    quitApp: 'Quit Application',
    dayLabel: 'Day {day}',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Configure display, graphics, audio, language, currency, and simulation preferences.',
    tabDisplay: 'Display',
    tabGraphics: 'Graphics',
    tabAudio: 'Audio',
    tabLanguage: 'Language & Currency',
    tabControls: 'Controls',
    tabGameplay: 'Gameplay',
    windowModeTitle: 'Window Mode',
    windowModeDesc: 'Switch between Windowed, Borderless, and Fullscreen modes.',
    windowed: 'Windowed',
    borderless: 'Borderless',
    fullscreen: 'Fullscreen',
    resolutionTitle: 'Display Resolution',
    resolutionDesc: 'Adapt automatically to your display or lock a fixed windowed resolution.',
    resolutionAuto: 'Auto (Recommended)',
    uiScaleTitle: 'UI Scale',
    uiScaleDesc: 'Scale interface text and HUD panels for comfortable legibility.',
    uiThemeTitle: 'UI Theme',
    uiThemeDesc: 'Choose warm Light mode (default) or stepped slate-navy Dark mode.',
    themeLight: 'Light',
    themeDark: 'Dark',
    qualityPresetTitle: 'Quality Preset',
    qualityPresetDesc: 'Balances canvas pixel density, shadows, daylight effects, and street density.',
    presetLow: 'Low',
    presetMedium: 'Medium',
    presetHigh: 'High',
    shadowTitle: 'Shadow Quality',
    shadowDesc: 'Contact shadows beneath characters, vehicles, and buildings.',
    shadowSoft: 'Soft',
    effectsTitle: 'Effects Quality',
    effectsDesc: 'Window daylight beams, milestone cues, and atmospheric glow.',
    effectsMinimal: 'Minimal',
    effectsStandard: 'Standard',
    effectsFull: 'Full',
    aaTitle: 'Anti-Aliasing',
    aaDesc: 'Smooths isometric geometry and character outlines on canvas.',
    fpsTitle: 'Frame Rate Limit',
    fpsDesc: 'Cap canvas rendering at 30 or 60 FPS to reduce laptop heat.',
    trafficTitle: 'Neighborhood Traffic Density',
    trafficDesc: 'Controls active street vehicles and walking pedestrians outside.',
    trafficLow: 'Low',
    trafficStandard: 'Standard',
    trafficLively: 'Lively',
    muteAllTitle: 'Mute All Audio',
    muteAllDesc: 'Immediately silences music, ambient soundscapes, world SFX, and UI cues.',
    masterVolTitle: 'Master Volume',
    masterVolDesc: 'Global gain controlling all audio buses together.',
    musicVolTitle: 'Music Volume',
    musicVolDesc: 'Main Menu, Physical Space, Virtual Studio, and Academy themes.',
    sfxVolTitle: 'SFX Volume',
    sfxVolDesc: 'Construction, footsteps, workstation activity, and milestones.',
    ambientVolTitle: 'Ambient Volume',
    ambientVolDesc: 'Morning neighborhood breeze, passing vehicles, and 42nd-floor air.',
    uiVolTitle: 'UI Sound Volume',
    uiVolDesc: 'Menu clicks, panel transitions, save chimes, and company chat.',
    testUiBtn: 'Test UI',
    testSfxBtn: 'Test SFX',
    languageTitle: 'Interface Language',
    languageDesc: 'Choose from 15 bundled languages. Updates menus, HUD, and gameplay immediately.',
    currencyTitle: 'Display Currency',
    currencyDesc: 'Converts displayed prices, earnings, and reports only. Internal simulation accounting always stays in USD.',
    currencyPreviewLabel: 'Display preview ($100 base):',
    currencySyncSuggestionBtn: 'Use language default ({currency})',
    currencySnapshotNote: 'Offline FX snapshot ({date}): 1 USD = {rate} {currency}. Changing currency never alters your saved balance.',
    controlsEsc: 'Open / Close Pause Menu (or close active modal)',
    controlsDragKey: 'Left / Middle Drag',
    controlsDragAction: 'Pan the 2.5D studio camera',
    controlsWheelKey: 'Mouse Wheel',
    controlsWheelAction: 'Zoom camera in and out',
    controlsRotateAction: 'Rotate furniture item in Build Mode',
    controlsUndoAction: 'Undo / Redo Virtual Studio layout changes',
    controlsClickZonesKey: 'Click Room Zones',
    controlsClickZonesAction: 'Open Workstation, Academy, Products, or Sleep',
    cameraSensTitle: 'Camera Pan Sensitivity',
    cameraSensDesc: 'Controls pan responsiveness when dragging the 2.5D map.',
    defaultSpeedTitle: 'Default Simulation Speed',
    defaultSpeedDesc: 'Applied automatically when starting a New Game.',
    autosaveTitle: 'Autosave Interval',
    autosaveDesc: 'Periodically stores safe progress into the Autosave slot.',
    autosave1m: '1 min',
    autosave3m: '3 min',
    autosave5m: '5 min',
    highReadabilityTitle: 'High-Readability Text',
    highReadabilityDesc: 'Boosts text contrast and weight across menus and panels.',
    reducedMotionTitle: 'Reduced Motion',
    reducedMotionDesc: 'Reduces ambient camera motion and interface transitions.',
    restoreDefaults: 'Restore Defaults',
    unsavedChanges: 'Unsaved changes',
    discardTitle: 'Discard unsaved changes?',
    discardBody: 'You have modified settings that have not been applied yet.',
    keepEditing: 'Keep Editing',
    discardBtn: 'Discard',
    keepDisplayTitle: 'Keep new display settings?',
    keepDisplayBody: 'Reverting automatically to previous display settings in {seconds}s.',
    revertNow: 'Revert Now',
    keepChanges: 'Keep Changes',
  },
  pause: {
    ariaLabel: 'Pause Menu',
    kicker: 'SIMULATION PAUSED',
    resume: 'Resume',
    saveGame: 'Save Game',
    loadGame: 'Load Game',
    guideCenter: 'Guide Center',
    settings: 'Settings',
    resetRun: 'Reset Current Run',
    returnMainMenu: 'Return to Main Menu',
    exitGame: 'Exit Game',
    confirmMenuTitle: 'Save progress before returning to Main Menu?',
    confirmExitTitle: 'Save progress before exiting?',
    confirmBrowserNote: 'You can save your progress safely and return to the Main Menu or close this browser tab.',
    confirmSaveNote: 'Choose "Save & Continue" to update your Autosave slot before leaving gameplay.',
    saveAndMenu: 'Save & Return to Menu',
    saveAndExit: 'Save & Exit',
    menuWithoutSave: 'Return Without Saving',
    exitWithoutSave: 'Exit Without Saving',
  },
  saveManager: {
    saveTitle: 'Save Game',
    loadTitle: 'Load Game',
    saveSubtitle: 'Create a new manual save or overwrite an existing slot.',
    loadSubtitle: 'Select a saved studio run to continue, or import a save file.',
    autosaveKind: 'Autosave',
    importedKind: 'Imported',
    manualKind: 'Manual',
    compatible: 'Compatible (v{ver})',
    autoMigrates: 'Auto-migrates v{ver}',
    newerBuild: 'Newer build v{ver}',
    corrupted: 'Corrupted',
    defaultSaveName: 'Studio Save',
    newSavePlaceholder: 'New Save',
    createSaveBtn: 'Save New Slot',
    importBtn: 'Import Save',
    exportBtn: 'Export',
    loadBtn: 'Load',
    overwriteBtn: 'Overwrite',
    recoverBackupBtn: 'Recover Backup',
    emptySlots: 'No saved studio runs yet.',
    savedSuccess: 'Saved successfully: "{name}"',
    overwroteSuccess: 'Overwrote "{name}"',
    loadFailed: 'Unable to load this save.',
    renamedSuccess: 'Renamed to "{name}"',
    deletedSuccess: 'Deleted selected save slot.',
    confirmDeleteTitle: 'Delete this save slot?',
    confirmOverwriteTitle: 'Overwrite this save slot?',
  },
  sleep: {
    ariaLabel: 'Confirm Sleep',
    title: 'Go to Sleep & Advance to Morning',
    wakeUpSubtitle: 'Wake up refreshed at 08:00 AM ({date})',
    restoreNote: 'Restores 100/100 Energy & 16 daily work hours at 08:00 AM',
    overnightSummary: 'Settles overnight product revenue ({products}, MRR {mrr}) & queued tasks.',
    activeStats: '{users} • {projects}',
    pausedSuffix: ' ({count} paused)',
    openBugsWarning: '{bugs} on live products:',
    bugFixingNote: ' — bug-fix upgrade running',
    bugOpenProductsNote: ' — open Products → Upgrade to fix',
    stayAwake: 'Stay Awake',
    sleeping: 'Sleeping...',
    confirmSleep: 'Confirm & Sleep',
  },
  demoEnding: {
    badge: 'DEMO COMPLETED • 2/2 PRODUCTS LAUNCHED',
    headline: 'You have built your first two products. This is only the beginning.',
    story: 'From a modest rented room with limited capital, you mastered AI-assisted development, shipped two real software products, and built the foundation of your studio.',
    fullGameTitle: 'What Awaits in the Full Game',
    featCategoriesTitle: '10 Product Categories:',
    featCategoriesBody: 'Unlock Desktop Software, Games, Automation Tools, Analytics & Digital Products.',
    featProvidersTitle: '13 AI Providers & 74 Models:',
    featProvidersBody: 'Full Pro plans, Pay-as-you-go API billing, and specialized reasoning/coding models.',
    featRouterTitle: 'AI Router Automation:',
    featRouterBody: 'Automatic provider fallback, quota balancing, and multi-account orchestration.',
    featAcademyTitle: '42 Academy Lessons:',
    featAcademyBody: 'Complete 5 Skill Academies, 8-level AI mastery tree, interactive labs & videos.',
    featStudioTitle: 'Studio & HQ Progression:',
    featStudioBody: 'Stages 2–7, multi-department 2.5D offices & Autonomous Product Operations.',
    steamUrlNotice: 'Steam Store URL is not yet configured in this Demo build (VITE_STEAM_STORE_URL is unset). Supply the official Steam Store URL when publishing on Steam.',
    reviewProductsBtn: 'Review Products & Reports',
    returnMainMenuBtn: 'Return to Main Menu',
    wishlistBtn: 'WISHLIST ON STEAM',
    footerSummary: 'Total Demo revenue: {revenue} • New product creation & upgrades are locked after Demo completion.',
  },
  topBar: {
    openAiTooltip: 'Open AI Accounts & Models',
    blockedPrefix: 'Blocked',
    demoReopenTooltip: 'Reopen Demo Ending & Wishlist',
    demoProgressTooltip: 'Demo products launched: {launched}/{max}',
    openLedgerTooltip: 'Open Financial Ledger & Cash Flow',
    aiCapacityLabel: 'AI Capacity',
    noPlanLabel: 'No Plan',
    energyTooltip: 'Personal Energy (restored by resting or sleeping)',
    guideBtn: 'Guide',
    guideTooltip: 'Open Guide Center & Interactive Walkthroughs',
    languageSelectorLabel: 'Interface Language',
    switchLight: 'Switch to Light Mode',
    switchDark: 'Switch to Dark Mode',
    pauseMenuTooltip: 'Pause Menu (Esc)',
    apiCreditLabel: 'API Credit',
    capLabel: 'Cap',
  },
  bottomToolbar: {
    jobs: 'Jobs',
    build: 'Build',
    products: 'Products',
    aiOps: 'AI & Ops',
    studio: 'Studio',
    academy: 'Academy',
  },
  timeHud: {
    morning: 'Morning',
    noon: 'Noon',
    afternoon: 'Afternoon',
    evening: 'Evening',
    speedSlow: '0.5x Slow',
    speedStandard: '1x Standard',
    speedFast: '2x Fast',
    speedUltra: '4x Ultra',
    activeTasksUnit: 'active',
    fastForwardTooltip: 'Fast-forward +2 simulated hours (chronological event processing)',
    sleepTooltip: 'Go to sleep to advance to 08:00 AM tomorrow, restore energy, and settle overnight revenue',
    goToSleep: 'Go to Sleep',
  },
  dailySummary: {
    openLedger: 'Open Ledger',
    dismissAria: 'Dismiss daily summary',
    incomeShort: 'In:',
    expenseShort: 'Out:',
    netShort: 'Net:',
  },
  plurals: {
    days: { one: '{count} day', other: '{count} days' },
    products: { one: '{count} product', other: '{count} products' },
    activeUsers: { one: '{count} active user', other: '{count} active users' },
    activeProjects: { one: '{count} active project', other: '{count} active projects' },
    bugs: { one: '{count} open bug', other: '{count} open bugs' },
    minutes: { one: '{count} min', other: '{count} mins' },
  },
  aiBilling: {
    modelSubscription: 'Subscription Quota',
    modelPrepaidUsage: 'Prepaid API Credits',
    modelPayAsYouGo: 'Pay-As-You-Go API',
    modelPostpaidInvoice: 'Console Usage API',
    modelAggregatorCredits: 'Aggregator Credit Wallet',
    strategyRollingWindow: 'Rolling 60s RPM/TPM',
    strategyTokenBucket: 'Continuous Token Bucket',
    strategyProviderManaged: 'Dynamic Shared Capacity',
    strategyFixedWindow: 'Fixed-Window RPM/TPM',
    strategyConcurrency: 'Concurrency Slots',
    usageTierLabel: 'Usage Tier',
    nextTierLabel: 'Next tier',
    maxTierLabel: 'Max tier unlocked',
    rateLimitsLabel: 'Rate Limits',
    dailyRpdLabel: 'Daily RPD',
    monthlyCapLabel: 'Monthly Cap',
    balanceLabel: 'API Balance',
    spentLabel: 'Month Spend',
    modelPricingLabel: 'Token Pricing (/1M)',
    cachedInputExemptHint: 'Cached input reads do not consume ITPM bucket',
    apiAccountsSummaryTitle: 'API Usage Accounts',
    totalApiBalanceLabel: 'Total API Balance',
    totalApiSpendLabel: 'Period API Spend',
    noSubscriptionQuotaNote: 'Billed per token — no 5h/weekly subscription quota pool',
    overloadedBadge: 'Provider Overloaded',
    rpdExhaustedBadge: 'Daily RPD Reached',
    rateLimitedBadge: 'Rate Limited',
    spendingCapBadge: 'Spending Cap Reached',
    insufficientBalanceBadge: 'Insufficient Balance',
  },
};

export const VI_UI: UiDict = {
  common: {
    close: 'Đóng',
    cancel: 'Hủy',
    confirm: 'Xác nhận',
    apply: 'Áp dụng',
    save: 'Lưu',
    delete: 'Xóa',
    rename: 'Đổi tên',
    back: 'Quay lại',
    on: 'Bật',
    off: 'Tắt',
    active: 'Đang bật',
    muted: 'Đang tắt tiếng',
    unlimited: 'Không giới hạn',
    day: 'Ngày',
    week: 'Tuần',
    users: 'người dùng',
    quality: 'Chất lượng',
    revenue: 'Doanh thu',
    autosavePrefix: 'Tự động lưu',
    walkthroughDoneTitle: 'Hoàn thành Hướng dẫn Trực tiếp',
    walkthroughDoneDetail: 'Bạn có thể mở lại Trung tâm Hướng dẫn bất cứ lúc nào từ thanh trên.',
    saveLoadErrorTitle: 'Lỗi tải bản lưu',
    gameSavedTitle: 'Đã lưu trò chơi',
  },
  mainMenu: {
    continueGame: 'Tiếp Tục',
    newGame: 'Trò Chơi Mới',
    loadGame: 'Tải Trò Chơi',
    guideCenter: 'Hướng Dẫn Chơi',
    settings: 'Cài Đặt',
    credits: 'Thông Tin & Tác Giả',
    exitGame: 'Thoát Trò Chơi',
    demoEdition: 'Demo Edition',
    studioEdition: 'Phiên bản Studio 2.5D',
    startNewGameTitle: 'Bắt Đầu Trò Chơi Mới',
    startNewGameSubtitle:
      'Khởi đầu hành trình mới từ căn phòng trọ. Mọi bản lưu hiện có vẫn được giữ nguyên an toàn.',
    studioNameLabel: 'Tên Studio của bạn',
    saveSlotNameLabel: 'Tên ô lưu mới',
    startingSpeedLabel: 'Tốc độ mô phỏng khởi đầu',
    startNewStudioBtn: 'Bắt Đầu Hành Trình',
    creditsTitle: 'Thông Tin & Tác Giả',
    creditsDesignHeading: 'Thiết kế Mô phỏng & Kiến trúc 2.5D',
    creditsVisualHeading: 'Nhân vật & Hình ảnh',
    creditsAudioHeading: 'Nhạc Nền Gốc & Thiết Kế Âm Thanh',
    creditsAssetsHeading: 'Tài nguyên mở & Kiểu chữ',
    exitTitle: 'Thoát Vibe Code Simulator?',
    exitDesktopBody:
      'Tất cả bản lưu và cài đặt đã được ghi an toàn vào ổ đĩa. Bạn muốn đóng ứng dụng ngay bây giờ?',
    exitBrowserBody:
      'Tất cả bản lưu và cài đặt đã được lưu trữ an toàn trên trình duyệt. Bạn có thể đóng tab trình duyệt này bất kỳ lúc nào.',
    stayOnMenu: 'Ở lại Menu',
    quitApp: 'Đóng Ứng Dụng',
    dayLabel: 'Ngày {day}',
  },
  settings: {
    title: 'Cài Đặt',
    subtitle: 'Tùy chỉnh hiển thị, đồ họa, âm thanh, ngôn ngữ, tiền tệ và mô phỏng.',
    tabDisplay: 'Hiển Thị',
    tabGraphics: 'Đồ Họa',
    tabAudio: 'Âm Thanh',
    tabLanguage: 'Ngôn Ngữ & Tiền Tệ',
    tabControls: 'Điều Khiển',
    tabGameplay: 'Lối Chơi',
    windowModeTitle: 'Chế độ cửa sổ',
    windowModeDesc: 'Chuyển đổi giữa Cửa sổ, Không viền và Toàn màn hình.',
    windowed: 'Cửa sổ',
    borderless: 'Không viền',
    fullscreen: 'Toàn màn hình',
    resolutionTitle: 'Độ phân giải',
    resolutionDesc: 'Tự động thích ứng theo màn hình hoặc chọn khung cố định cho chế độ cửa sổ.',
    resolutionAuto: 'Tự động (Khuyên dùng)',
    uiScaleTitle: 'Tỷ lệ giao diện (UI Scale)',
    uiScaleDesc: 'Điều chỉnh kích thước chữ và thanh công cụ phù hợp độ phân giải màn hình.',
    uiThemeTitle: 'Chế độ giao diện',
    uiThemeDesc: 'Chọn giao diện Sáng ấm áp (mặc định) hoặc Tối phân tầng êm mắt.',
    themeLight: 'Sáng',
    themeDark: 'Tối',
    qualityPresetTitle: 'Mức chất lượng đồ họa',
    qualityPresetDesc: 'Tự động cân bằng độ sắc nét canvas, bóng đổ, hiệu ứng ánh sáng và mật độ phố.',
    presetLow: 'Thấp',
    presetMedium: 'Trung bình',
    presetHigh: 'Cao',
    shadowTitle: 'Chất lượng bóng đổ',
    shadowDesc: 'Bóng tiếp đất của nhân vật, xe cộ và tòa nhà.',
    shadowSoft: 'Mềm',
    effectsTitle: 'Hiệu ứng ánh sáng',
    effectsDesc: 'Tia nắng cửa sổ, hiệu ứng hoàn thành và ánh sáng môi trường.',
    effectsMinimal: 'Tối giản',
    effectsStandard: 'Tiêu chuẩn',
    effectsFull: 'Đầy đủ',
    aaTitle: 'Khử răng cưa (Anti-Aliasing)',
    aaDesc: 'Làm mịn đường nét isometric trên bản đồ 2.5D.',
    fpsTitle: 'Giới hạn khung hình (FPS)',
    fpsDesc: 'Giảm tải GPU/pin trên laptop bằng mức 30 hoặc 60 FPS.',
    trafficTitle: 'Mật độ xe cộ & người đi bộ',
    trafficDesc: 'Số lượng phương tiện và người dân di chuyển ngoài phố.',
    trafficLow: 'Thưa',
    trafficStandard: 'Vừa',
    trafficLively: 'Nhộn nhịp',
    muteAllTitle: 'Tắt toàn bộ âm thanh',
    muteAllDesc: 'Ngắt tức thời nhạc nền, âm thanh môi trường, hiệu ứng thế giới và UI.',
    masterVolTitle: 'Âm lượng tổng (Master)',
    masterVolDesc: 'Điều chỉnh toàn bộ các kênh âm thanh của trò chơi.',
    musicVolTitle: 'Nhạc nền gốc (Music)',
    musicVolDesc: 'Nhạc Menu Chính, Không gian thực, Văn phòng Ảo và Học viện.',
    sfxVolTitle: 'Hiệu ứng trò chơi (SFX)',
    sfxVolDesc: 'Xây dựng, bước chân, gõ phím AI Agent và cột mốc phát hành.',
    ambientVolTitle: 'Âm thanh môi trường (Ambient)',
    ambientVolDesc: 'Gió sáng, xe cộ lướt qua ngoài phố và không gian tầng 42.',
    uiVolTitle: 'Âm thanh giao diện (UI)',
    uiVolDesc: 'Nút bấm menu, mở bảng quản lý, lưu game và tin nhắn nhóm.',
    testUiBtn: 'Thử âm UI',
    testSfxBtn: 'Thử âm SFX',
    languageTitle: 'Ngôn ngữ hiển thị',
    languageDesc: 'Chọn từ 15 ngôn ngữ tích hợp sẵn. Cập nhật ngay menu, HUD và giao diện.',
    currencyTitle: 'Đơn vị tiền tệ hiển thị',
    currencyDesc: 'Chỉ quy đổi hiển thị giá cả, thu nhập và báo cáo. Kinh tế lõi bên trong luôn tính bằng USD.',
    currencyPreviewLabel: 'Xem trước hiển thị (gốc $100):',
    currencySyncSuggestionBtn: 'Dùng mặc định theo ngôn ngữ ({currency})',
    currencySnapshotNote: 'Tỷ giá tĩnh ngoại tuyến ({date}): 1 USD = {rate} {currency}. Đổi tiền tệ không làm thay đổi số dư bản lưu.',
    controlsEsc: 'Mở / Đóng Menu Tạm Dừng (hoặc đóng hộp thoại hiện tại)',
    controlsDragKey: 'Kéo chuột trái / giữa',
    controlsDragAction: 'Di chuyển góc nhìn bản đồ 2.5D',
    controlsWheelKey: 'Cuộn chuột',
    controlsWheelAction: 'Phóng to / Thu nhỏ bản đồ',
    controlsRotateAction: 'Xoay nội thất trong chế độ Xây dựng',
    controlsUndoAction: 'Hoàn tác / Làm lại bố cục văn phòng ảo',
    controlsClickZonesKey: 'Nhấp vùng nội thất',
    controlsClickZonesAction: 'Mở bàn làm việc, học viện, sản phẩm hoặc nghỉ ngơi',
    cameraSensTitle: 'Độ nhạy kéo camera',
    cameraSensDesc: 'Tốc độ di chuyển bản đồ khi kéo chuột.',
    defaultSpeedTitle: 'Tốc độ mô phỏng mặc định',
    defaultSpeedDesc: 'Áp dụng khi khởi tạo trò chơi mới.',
    autosaveTitle: 'Chu kỳ tự động lưu',
    autosaveDesc: 'Tự động sao lưu an toàn vào ô Tự động lưu.',
    autosave1m: '1 phút',
    autosave3m: '3 phút',
    autosave5m: '5 phút',
    highReadabilityTitle: 'Chữ độ tương phản cao',
    highReadabilityDesc: 'Tăng độ đậm và tương phản cho văn bản trong bảng quản lý.',
    reducedMotionTitle: 'Giảm chuyển động (Reduced Motion)',
    reducedMotionDesc: 'Giảm hiệu ứng rung lắc camera và chuyển cảnh động.',
    restoreDefaults: 'Khôi phục mặc định',
    unsavedChanges: 'Có thay đổi chưa áp dụng',
    discardTitle: 'Bỏ các thay đổi chưa lưu?',
    discardBody: 'Bạn đã chỉnh sửa một số mục cài đặt nhưng chưa nhấn Áp dụng.',
    keepEditing: 'Quay lại',
    discardBtn: 'Bỏ thay đổi',
    keepDisplayTitle: 'Giữ thiết lập hiển thị mới?',
    keepDisplayBody: 'Tự động hoàn tác về thiết lập cũ sau {seconds} giây nếu bạn không xác nhận.',
    revertNow: 'Hoàn tác ngay',
    keepChanges: 'Giữ thay đổi',
  },
  pause: {
    ariaLabel: 'Menu Tạm Dừng',
    kicker: 'ĐANG TẠM DỪNG MÔ PHỎNG',
    resume: 'Tiếp Tục Chơi',
    saveGame: 'Lưu Trò Chơi',
    loadGame: 'Tải Trò Chơi',
    guideCenter: 'Trung tâm Hướng dẫn',
    settings: 'Cài Đặt',
    resetRun: 'Chơi lại Từ Đầu (Reset)',
    returnMainMenu: 'Về Menu Chính',
    exitGame: 'Thoát Trò Chơi',
    confirmMenuTitle: 'Lưu tiến trình trước khi về Menu Chính?',
    confirmExitTitle: 'Lưu tiến trình trước khi thoát?',
    confirmBrowserNote: 'Bạn có thể lưu tự động ngay rồi về Menu Chính hoặc đóng tab trình duyệt một cách an toàn.',
    confirmSaveNote: 'Chọn "Lưu & Tiếp tục" để cập nhật ô Tự động lưu trước khi rời khỏi phiên chơi.',
    saveAndMenu: 'Lưu & Về Menu Chính',
    saveAndExit: 'Lưu & Thoát',
    menuWithoutSave: 'Không lưu, Về Menu',
    exitWithoutSave: 'Không lưu, Thoát',
  },
  saveManager: {
    saveTitle: 'Lưu Trò Chơi',
    loadTitle: 'Tải Trò Chơi',
    saveSubtitle: 'Tạo ô lưu thủ công mới hoặc ghi đè một bản lưu hiện có.',
    loadSubtitle: 'Chọn bản lưu studio để tiếp tục hoặc nhập tệp lưu từ máy.',
    autosaveKind: 'Tự động lưu',
    importedKind: 'Đã nhập',
    manualKind: 'Thủ công',
    compatible: 'Tương thích (v{ver})',
    autoMigrates: 'Tự nâng cấp v{ver}',
    newerBuild: 'Phiên bản mới hơn v{ver}',
    corrupted: 'Dữ liệu lỗi',
    defaultSaveName: 'Bản lưu Studio',
    newSavePlaceholder: 'Bản lưu mới',
    createSaveBtn: 'Lưu vào ô mới',
    importBtn: 'Nhập bản lưu',
    exportBtn: 'Xuất',
    loadBtn: 'Tải',
    overwriteBtn: 'Ghi đè',
    recoverBackupBtn: 'Khôi phục sao lưu',
    emptySlots: 'Chưa có bản lưu nào.',
    savedSuccess: 'Đã lưu thành công: "{name}"',
    overwroteSuccess: 'Đã ghi đè "{name}"',
    loadFailed: 'Không thể tải bản lưu này.',
    renamedSuccess: 'Đã đổi tên thành "{name}"',
    deletedSuccess: 'Đã xóa bản lưu đã chọn.',
    confirmDeleteTitle: 'Xóa bản lưu này?',
    confirmOverwriteTitle: 'Ghi đè bản lưu này?',
  },
  sleep: {
    ariaLabel: 'Xác nhận Đi ngủ',
    title: 'Đi ngủ & Chuyển sang Ngày mới',
    wakeUpSubtitle: 'Thức dậy vào 08:00 sáng ({date})',
    restoreNote: 'Hồi phục đầy 100/100 Năng lượng & 16 giờ làm việc vào 08:00 sáng',
    overnightSummary: 'Tự động chốt doanh thu sản phẩm ({products}, MRR {mrr}) & xử lý tác vụ qua đêm.',
    activeStats: '{users} • {projects}',
    pausedSuffix: ' ({count} tạm dừng)',
    openBugsWarning: 'Có {bugs} trên sản phẩm đang hoạt động:',
    bugFixingNote: ' — đang chạy nâng cấp vá lỗi',
    bugOpenProductsNote: ' — mở Sản phẩm → Nâng cấp để sửa',
    stayAwake: 'Ở lại làm tiếp',
    sleeping: 'Đang qua đêm...',
    confirmSleep: 'Đi ngủ ngay',
  },
  demoEnding: {
    badge: 'HOÀN THÀNH BẢN DEMO • 2/2 SẢN PHẨM',
    headline: 'Bạn đã xây dựng 2 sản phẩm đầu tiên. Đây mới chỉ là khởi đầu.',
    story: 'Từ căn phòng trọ nhỏ với số vốn ít ỏi, bạn đã làm chủ quy trình AI, phát hành 2 phần mềm thực thụ và đặt nền móng cho studio của riêng mình.',
    fullGameTitle: 'Điều gì đang chờ bạn trong Bản Đầy Đủ (Full Game)?',
    featCategoriesTitle: '10 Danh mục Sản phẩm:',
    featCategoriesBody: 'Mở khóa Phần mềm Desktop, Game, Tự động hóa, Data Analytics & Digital Products.',
    featProvidersTitle: '13 Nhà cung cấp AI & 74 Mô hình:',
    featProvidersBody: 'Đầy đủ các gói Pro, Pay-as-you-go API và mô hình chuyên sâu.',
    featRouterTitle: 'Tự động hóa AI Router:',
    featRouterBody: 'Tự động fallback, cân bằng hạn mức và phục hồi dự án 24/7.',
    featAcademyTitle: '42 Bài học Học viện:',
    featAcademyBody: 'Trọn bộ 5 Học viện & cây AI 8 cấp độ kèm bài lab và video.',
    featStudioTitle: 'Mở rộng Đế chế Studio:',
    featStudioBody: 'Giai đoạn 2–7, nhiều phòng ban 2.5D và Trung tâm Vận hành Tự động.',
    steamUrlNotice: 'URL Steam Store chưa được cấu hình trong bản dựng Demo này (biến môi trường VITE_STEAM_STORE_URL đang trống). Hãy cung cấp URL Steam chính thức khi phát hành trên Steam.',
    reviewProductsBtn: 'Xem Sản phẩm & Báo cáo',
    returnMainMenuBtn: 'Về Menu Chính',
    wishlistBtn: 'WISHLIST ON STEAM',
    footerSummary: 'Tổng doanh thu Demo: {revenue} • Việc tạo mới & nâng cấp đã khóa sau khi hoàn thành Demo.',
  },
  topBar: {
    openAiTooltip: 'Mở Quản lý Tài khoản & Mô hình AI',
    blockedPrefix: 'Chặn',
    demoReopenTooltip: 'Mở lại màn hình Hoàn thành Demo & Wishlist',
    demoProgressTooltip: 'Sản phẩm đã phát hành trong Demo: {launched}/{max}',
    openLedgerTooltip: 'Mở Sổ cái Tài chính & Báo cáo Dòng tiền',
    aiCapacityLabel: 'Năng lực AI',
    noPlanLabel: 'Chưa kích hoạt',
    energyTooltip: 'Năng lượng cá nhân (hồi phục khi nghỉ hoặc ngủ)',
    guideBtn: 'Hướng dẫn',
    guideTooltip: 'Mở Trung tâm Hướng dẫn & Chế độ Cầm tay chỉ việc',
    languageSelectorLabel: 'Ngôn ngữ hiển thị',
    switchLight: 'Chuyển sang giao diện Sáng',
    switchDark: 'Chuyển sang giao diện Tối',
    pauseMenuTooltip: 'Menu Tạm Dừng (Esc)',
    apiCreditLabel: 'Tín dụng API',
    capLabel: 'Trần',
  },
  bottomToolbar: {
    jobs: 'Việc làm',
    build: 'Dự án',
    products: 'Sản phẩm',
    aiOps: 'AI & Ops',
    studio: 'Studio',
    academy: 'Học viện',
  },
  timeHud: {
    morning: 'Sáng',
    noon: 'Trưa',
    afternoon: 'Chiều',
    evening: 'Tối',
    speedSlow: '0.5x Chậm',
    speedStandard: '1x Chuẩn',
    speedFast: '2x Nhanh',
    speedUltra: '4x Rất nhanh',
    activeTasksUnit: 'tác vụ',
    fastForwardTooltip: 'Tua nhanh +2 giờ mô phỏng (xử lý toàn bộ sự kiện theo thứ tự)',
    sleepTooltip: 'Đi ngủ để sang 08:00 sáng hôm sau, hồi đầy năng lượng và chốt doanh thu qua đêm',
    goToSleep: 'Đi ngủ',
  },
  dailySummary: {
    openLedger: 'Mở Sổ cái',
    dismissAria: 'Đóng tổng kết ngày',
    incomeShort: 'Thu:',
    expenseShort: 'Chi:',
    netShort: 'Ròng:',
  },
  plurals: {
    days: { other: '{count} ngày' },
    products: { other: '{count} sản phẩm' },
    activeUsers: { other: '{count} người dùng hoạt động' },
    activeProjects: { other: '{count} dự án đang chạy' },
    bugs: { other: '{count} lỗi đang mở' },
    minutes: { other: '{count} phút' },
  },
  aiBilling: {
    modelSubscription: 'Gói Quota thuê bao',
    modelPrepaidUsage: 'API Tín dụng trả trước',
    modelPayAsYouGo: 'API Trả theo mức dùng',
    modelPostpaidInvoice: 'API Console theo mức dùng',
    modelAggregatorCredits: 'Ví Tín dụng tổng hợp',
    strategyRollingWindow: 'Cửa sổ trượt 60s RPM/TPM',
    strategyTokenBucket: 'Token Bucket nạp liên tục',
    strategyProviderManaged: 'Hạ tầng dùng chung động',
    strategyFixedWindow: 'Cửa sổ cố định RPM/TPM',
    strategyConcurrency: 'Luồng đồng thời',
    usageTierLabel: 'Hạng sử dụng',
    nextTierLabel: 'Hạng tiếp theo',
    maxTierLabel: 'Đã mở hạng tối đa',
    rateLimitsLabel: 'Giới hạn tốc độ',
    dailyRpdLabel: 'RPD trong ngày',
    monthlyCapLabel: 'Trần chi tháng',
    balanceLabel: 'Số dư API',
    spentLabel: 'Đã chi tháng này',
    modelPricingLabel: 'Đơn giá Token (/1M)',
    cachedInputExemptHint: 'Đọc cache đầu vào không trừ vào xô ITPM',
    apiAccountsSummaryTitle: 'Tài khoản API theo mức dùng',
    totalApiBalanceLabel: 'Tổng số dư API',
    totalApiSpendLabel: 'Tổng chi API kỳ này',
    noSubscriptionQuotaNote: 'Tính phí theo token — không dùng hồ Quota 5g/tuần của gói thuê bao',
    overloadedBadge: 'Quá tải tạm thời',
    rpdExhaustedBadge: 'Chạm giới hạn RPD ngày',
    rateLimitedBadge: 'Giới hạn tốc độ',
    spendingCapBadge: 'Chạm trần chi tiêu',
    insufficientBalanceBadge: 'Hết số dư API',
  },
};
