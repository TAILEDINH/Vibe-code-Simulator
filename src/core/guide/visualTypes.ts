export interface VisualNodeCopy {
  label: string;
  caption: string;
}

export interface VisualCalloutCopy {
  title: string;
  detail: string;
}

export interface GuideVisualBundle {
  /** Shared interactive & progressive disclosure chrome */
  chrome: {
    visualTapHint: string;
    moreDetailsShow: string;
    moreDetailsHide: string;
    advancedNoteTag: string;
    quickStepsTitle: string;
    hitlGateTag: string;
    realScreenshotAltPrefix: string;
  };
  /** 1. getting_started: 5-step illustrated journey */
  gettingStarted: {
    heading: string;
    nodes: [
      VisualNodeCopy, // Small Room
      VisualNodeCopy, // Old PC
      VisualNodeCopy, // First Job
      VisualNodeCopy, // First AI Account
      VisualNodeCopy, // First Product
    ];
  };
  /** 2. physical_space: annotated real gameplay screenshot */
  physicalSpace: {
    heading: string;
    callouts: [VisualCalloutCopy, VisualCalloutCopy, VisualCalloutCopy];
  };
  /** 3. jobs_daily_life: Work -> Cash -> AI Plan -> Build + Energy cycle */
  jobsEconomy: {
    heading: string;
    flow: [VisualNodeCopy, VisualNodeCopy, VisualNodeCopy, VisualNodeCopy];
    energyTitle: string;
    energyFull: string;
    energyShift: string;
    energySleep: string;
  };
  /** 4. ai_factory_hq: 3 pillars -> unified studio output */
  studioHq: {
    heading: string;
    pillars: [VisualNodeCopy, VisualNodeCopy, VisualNodeCopy];
    output: VisualNodeCopy;
  };
  /** 5. virtual_studio: annotated real screenshot + Stage 0 -> 3 progression */
  virtualStudio: {
    heading: string;
    callouts: [VisualCalloutCopy, VisualCalloutCopy, VisualCalloutCopy];
    stages: [string, string, string, string];
  };
  /** 6. build_studio: annotated real screenshot + 4 placement layers */
  buildStudio: {
    heading: string;
    callouts: [VisualCalloutCopy, VisualCalloutCopy, VisualCalloutCopy];
    layersHeading: string;
    layers: [VisualNodeCopy, VisualNodeCopy, VisualNodeCopy, VisualNodeCopy];
  };
  /** 7. workshops_upgrades: real upgrade art cards + server headroom bar */
  workshopsHosting: {
    heading: string;
    items: [
      { label: string; effect: string },
      { label: string; effect: string },
      { label: string; effect: string },
      { label: string; effect: string },
    ];
    capacityTitle: string;
    activeUsersLabel: string;
    serverHeadroomLabel: string;
  };
  /** 8. product_development: real 9-stage interactive pipeline */
  devPipeline: {
    heading: string;
    stages: [
      VisualNodeCopy, // Planning
      VisualNodeCopy, // Research
      VisualNodeCopy, // Design
      VisualNodeCopy, // Architecture
      VisualNodeCopy, // Development (x3)
      VisualNodeCopy, // QA Testing
      VisualNodeCopy, // Bug Fixing
      VisualNodeCopy, // Release
      VisualNodeCopy, // Handoff
    ];
  };
  /** 9. audience_features: MVP vs Bloat + review loop */
  audienceScope: {
    heading: string;
    mvpTitle: string;
    mvpPoints: [string, string];
    bloatTitle: string;
    bloatPoints: [string, string];
    loop: [string, string, string, string];
  };
  /** 10. ai_agents: 7 real implemented agent roles + failover routing */
  aiAgents: {
    heading: string;
    roles: [
      VisualNodeCopy, // Planner
      VisualNodeCopy, // Researcher
      VisualNodeCopy, // Designer
      VisualNodeCopy, // Architect
      VisualNodeCopy, // Coder
      VisualNodeCopy, // QA
      VisualNodeCopy, // Reviewer
    ];
    routingPrimary: string;
    routingBackup: string;
    routingArrow: string;
  };
  /** 11. providers_models: Hierarchy + Subscription vs API comparison */
  providersBilling: {
    heading: string;
    hierarchy: [string, string, string, string, string];
    subscriptionTitle: string;
    subscriptionPoints: [string, string, string];
    apiTitle: string;
    apiPoints: [string, string, string];
  };
  /** 12. tokens_api_credit: Dual visual meters + recovery actions */
  tokensQuota: {
    heading: string;
    subPoolTitle: string;
    fiveHourLabel: string;
    fiveHourReset: string;
    weeklyLabel: string;
    weeklyReset: string;
    apiPoolTitle: string;
    prepaidLabel: string;
    prepaidNote: string;
    monthlyCapLabel: string;
    monthlyCapNote: string;
    recoveryHeading: string;
    recoveryActions: [string, string, string];
    recoveryResult: string;
  };
  /** 13. product_business: Growth loop + 4 KPI cards */
  productGrowth: {
    heading: string;
    loop: [string, string, string, string, string];
    kpis: [
      { label: string; note: string },
      { label: string; note: string },
      { label: string; note: string },
      { label: string; note: string },
    ];
  };
  /** 14. finance_ledger: Inflows vs Outflows -> Net Cash Flow */
  financeFlow: {
    heading: string;
    inflowsTitle: string;
    inflows: [string, string];
    outflowsTitle: string;
    outflows: [string, string, string];
    netLabel: string;
    netPositiveNote: string;
  };
  /** 15. marketing: Conversion funnel + timing comparison */
  marketingFunnel: {
    heading: string;
    steps: [string, string, string, string];
    goodTitle: string;
    goodNote: string;
    badTitle: string;
    badNote: string;
  };
  /** 16. academy: 5 skill learning path cards -> product benefits */
  academyPaths: {
    heading: string;
    skills: [
      { skill: string; benefit: string },
      { skill: string; benefit: string },
      { skill: string; benefit: string },
      { skill: string; benefit: string },
      { skill: string; benefit: string },
    ];
  };
  /** 17. saves_settings: GameClock speed visualizer + system controls */
  clockSystem: {
    heading: string;
    speeds: [
      { mult: string; label: string; rate: string },
      { mult: string; label: string; rate: string },
      { mult: string; label: string; rate: string },
      { mult: string; label: string; rate: string },
      { mult: string; label: string; rate: string },
    ];
    exampleLabel: string;
    sleepLabel: string;
    sleepResult: string;
    controls: [string, string, string, string];
  };
}
