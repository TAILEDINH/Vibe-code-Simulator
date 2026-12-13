import { JobDef } from '../types/game';

export const JOBS: JobDef[] = [
  // Part-Time Physical Outdoor Shifts (connected directly to real locations on the Physical Space map)
  {
    id: 'job_cafe',
    category: 'part_time',
    locationMode: 'cafe',
    title: 'Neighborhood Café Barista Shift',
    description:
      'Walk to the Corner Café on Elm & Maple, pull espresso shots, and chat with indie makers for reliable cash.',
    hoursCost: 4,
    energyCost: 22,
    basePay: 68,
    xpGrants: { business: 4 },
    reputationGain: 0,
  },
  {
    id: 'job_courier',
    category: 'part_time',
    locationMode: 'delivery',
    title: 'Neighborhood Scooter Delivery Run',
    description: 'Ride your delivery scooter along neighborhood streets from pickup to customer dropoff.',
    hoursCost: 3,
    energyCost: 18,
    basePay: 56,
    xpGrants: { business: 2 },
    reputationGain: 0,
  },

  // Home-Based Online Gigs (light skill requirements, moderate pay)
  {
    id: 'gig_data_entry',
    category: 'online_gig',
    locationMode: 'home',
    title: 'Spreadsheet Cleanup & Data Entry',
    description:
      'Normalize messy product catalogs and customer CSV exports for small merchants.',
    hoursCost: 2,
    energyCost: 12,
    basePay: 42,
    xpGrants: { technical: 5, product: 4 },
    reputationGain: 0,
  },
  {
    id: 'gig_site_maint',
    category: 'online_gig',
    locationMode: 'home',
    title: 'Basic Website Maintenance',
    description:
      'Update broken links, swap seasonal banners, and verify contact forms.',
    hoursCost: 3,
    energyCost: 16,
    basePay: 78,
    requiredSkills: { technical: 12 },
    xpGrants: { technical: 9, design: 4 },
    reputationGain: 1,
  },
  {
    id: 'gig_ui_graphics',
    category: 'online_gig',
    locationMode: 'home',
    title: 'Simple UI & Social Banner Pack',
    description:
      'Clean up visual hierarchy and export crisp hero cards for an indie newsletter.',
    hoursCost: 2,
    energyCost: 14,
    basePay: 68,
    requiredSkills: { design: 13 },
    xpGrants: { design: 10 },
    reputationGain: 1,
  },
  {
    id: 'gig_tech_support',
    category: 'online_gig',
    locationMode: 'home',
    title: 'Remote Tech Support Desk',
    description:
      'Triage customer bug reports and reproduce layout or login quirks.',
    hoursCost: 3,
    energyCost: 16,
    basePay: 84,
    requiredSkills: { technical: 14, business: 12 },
    xpGrants: { technical: 8, business: 6 },
    reputationGain: 1,
  },

  // Home-Based Freelancing Bridge (unlocked via skills & reputation)
  {
    id: 'fl_landing_page',
    category: 'freelance',
    locationMode: 'home',
    title: 'Freelance: Local Brand Landing Page',
    description:
      'Design and ship a responsive promotional landing page with clear signup flow.',
    hoursCost: 4,
    energyCost: 24,
    basePay: 165,
    requiredSkills: { design: 16, product: 14 },
    requiredReputation: 4,
    xpGrants: { design: 14, product: 10, business: 6 },
    reputationGain: 2,
  },
  {
    id: 'fl_bug_rescue',
    category: 'freelance',
    locationMode: 'home',
    title: 'Freelance: Bug Fix & Stability Rescue',
    description:
      'Untangle broken state bugs and add regression safeguards to a client web app.',
    hoursCost: 4,
    energyCost: 24,
    basePay: 195,
    requiredSkills: { technical: 18 },
    requiredReputation: 5,
    xpGrants: { technical: 18, ai: 6 },
    reputationGain: 2,
  },
  {
    id: 'fl_automation',
    category: 'freelance',
    locationMode: 'home',
    title: 'Freelance: Small Workflow Automation',
    description:
      'Build an invoice & order notification helper connecting store forms and sheets.',
    hoursCost: 5,
    energyCost: 28,
    basePay: 235,
    requiredSkills: { technical: 20, ai: 16 },
    requiredReputation: 8,
    xpGrants: { technical: 16, ai: 14, product: 8 },
    reputationGain: 3,
  },
  {
    id: 'fl_browser_game',
    category: 'freelance',
    locationMode: 'home',
    title: 'Freelance: Branded Mini Browser Game',
    description:
      'Deliver an interactive playable promotion game for a seasonal launch campaign.',
    hoursCost: 6,
    energyCost: 32,
    basePay: 315,
    requiredSkills: { design: 22, technical: 22, product: 18 },
    requiredReputation: 12,
    xpGrants: { design: 16, technical: 16, product: 12 },
    reputationGain: 4,
  },
];

export const JOBS_BY_ID: Record<string, JobDef> = Object.fromEntries(
  JOBS.map((j) => [j.id, j])
);
