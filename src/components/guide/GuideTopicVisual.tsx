import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  Briefcase,
  CheckCircle2,
  Clock,
  Coins,
  Cpu,
  CreditCard,
  DollarSign,
  FastForward,
  Gauge,
  Globe,
  Layers,
  Megaphone,
  Moon,
  Package,
  RefreshCw,
  Rocket,
  Save,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import type { Locale } from '../../i18n/types';
import {
  getGuideVisualBundle,
  type GuideTopicId,
  type VisualCalloutCopy,
  type VisualNodeCopy,
} from '../../core/guide';
import { AgentRoleAvatar } from '../visuals/AgentRoleAvatar';
import { ProviderEmblem, SUPPORTED_PROVIDER_EMBLEMS } from '../visuals/ProviderEmblem';

const PRIMARY_PROVIDER_ID = SUPPORTED_PROVIDER_EMBLEMS[0] ?? 'aethermind';
const BACKUP_PROVIDER_ID = SUPPORTED_PROVIDER_EMBLEMS[1] ?? 'veridian';
const FEATURED_PROVIDER_IDS = [
  SUPPORTED_PROVIDER_EMBLEMS[0],
  SUPPORTED_PROVIDER_EMBLEMS[1],
  SUPPORTED_PROVIDER_EMBLEMS[2],
  SUPPORTED_PROVIDER_EMBLEMS[3],
  SUPPORTED_PROVIDER_EMBLEMS[12],
].filter((id): id is string => Boolean(id));

interface GuideTopicVisualProps {
  topicId: GuideTopicId;
  locale: Locale;
}

interface AnnotatedScreenshotPin {
  xPct: number;
  yPct: number;
}

interface AnnotatedScreenshotProps {
  src: string;
  alt: string;
  heading: string;
  tapHint: string;
  pins: [AnnotatedScreenshotPin, AnnotatedScreenshotPin, AnnotatedScreenshotPin];
  callouts: [VisualCalloutCopy, VisualCalloutCopy, VisualCalloutCopy];
  testId: string;
}

function AnnotatedScreenshot({
  src,
  alt,
  heading,
  tapHint,
  pins,
  callouts,
  testId,
}: AnnotatedScreenshotProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = callouts[activeIdx] ?? callouts[0];

  return (
    <div className="vg-stage" data-testid={testId}>
      <div className="vg-stage-header">
        <span className="vg-stage-title">{heading}</span>
        <span className="vg-stage-hint">{tapHint}</span>
      </div>

      <div className="vg-screenshot-frame">
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="vg-screenshot-img"
        />
        {pins.map((pin, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={idx}
              type="button"
              className={`vg-callout-pin ${active ? 'active' : ''}`}
              style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
              aria-label={callouts[idx].title}
              aria-pressed={active}
              onClick={() => setActiveIdx(idx)}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="vg-callout-tabs">
        {callouts.map((c, idx) => (
          <button
            key={idx}
            type="button"
            className={`vg-callout-tab ${idx === activeIdx ? 'active' : ''}`}
            onClick={() => setActiveIdx(idx)}
          >
            {c.title}
          </button>
        ))}
      </div>

      <div className="vg-caption-bar">
        <strong>{current.title}</strong>
        <span>{current.detail}</span>
      </div>
    </div>
  );
}

/**
 * Tailored visual-first diagram or annotated real gameplay view for every Guide topic.
 * Language-independent structure — 100% of labels resolve from the 15-locale GuideVisualBundle.
 */
export function GuideTopicVisual({ topicId, locale }: GuideTopicVisualProps) {
  const v = getGuideVisualBundle(locale);
  const [selectedIdx, setSelectedIdx] = useState(0);

  // Reset interactive highlight whenever switching Guide topic
  useEffect(() => {
    setSelectedIdx(0);
  }, [topicId]);

  switch (topicId) {
    /* 1. GETTING STARTED: Small Room -> Old PC -> First Job -> AI Account -> First Product */
    case 'getting_started': {
      const nodes = v.gettingStarted.nodes;
      const active = nodes[selectedIdx] ?? nodes[0];
      return (
        <div className="vg-stage" data-testid="guide-visual-getting_started">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.gettingStarted.heading}</span>
            <span className="vg-stage-hint">{v.chrome.visualTapHint}</span>
          </div>

          <div className="vg-flow-row vg-flow-5">
            {nodes.map((node, idx) => (
              <div key={idx} className="vg-flow-cell">
                <button
                  type="button"
                  className={`vg-flow-node ${selectedIdx === idx ? 'active' : ''}`}
                  aria-pressed={selectedIdx === idx}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <div className="vg-node-media">
                    {idx === 0 && (
                      <img
                        src="./assets/office25d/sprites/furniture/bedSingle_SE.png"
                        alt={node.label}
                        referrerPolicy="no-referrer"
                        className="vg-sprite-thumb"
                      />
                    )}
                    {idx === 1 && (
                      <img
                        src="./assets/office25d/sprites/furniture/laptop_SE.png"
                        alt={node.label}
                        referrerPolicy="no-referrer"
                        className="vg-sprite-thumb"
                      />
                    )}
                    {idx === 2 && (
                      <span className="vg-icon-box vg-tone-amber">
                        <Briefcase size={20} />
                      </span>
                    )}
                    {idx === 3 && <ProviderEmblem providerId={PRIMARY_PROVIDER_ID} size={34} />}
                    {idx === 4 && (
                      <span className="vg-icon-box vg-tone-green">
                        <Rocket size={20} />
                      </span>
                    )}
                  </div>
                  <span className="vg-node-step-index">{idx + 1}</span>
                  <span className="vg-node-label">{node.label}</span>
                </button>
                {idx < nodes.length - 1 && (
                  <ArrowRight size={15} className="vg-flow-arrow" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>

          <div className="vg-caption-bar">
            <strong>{active.label}</strong>
            <span>{active.caption}</span>
          </div>
        </div>
      );
    }

    /* 2. PHYSICAL SPACE: Annotated real gameplay screenshot */
    case 'physical_space':
      return (
        <AnnotatedScreenshot
          src="./assets/guide/physical-space.png"
          alt={`${v.chrome.realScreenshotAltPrefix} ${v.physicalSpace.heading}`}
          heading={v.physicalSpace.heading}
          tapHint={v.chrome.visualTapHint}
          pins={[
            { xPct: 33, yPct: 7 },
            { xPct: 48, yPct: 49 },
            { xPct: 72, yPct: 92 },
          ]}
          callouts={v.physicalSpace.callouts}
          testId="guide-visual-physical_space"
        />
      );

    /* 3. JOBS & DAILY LIFE: Work -> Cash -> AI Plan -> Build + Energy Gauge */
    case 'jobs_daily_life': {
      const flow = v.jobsEconomy.flow;
      const active = flow[selectedIdx] ?? flow[0];
      const icons = [
        <Briefcase key="w" size={20} />,
        <Coins key="c" size={20} />,
        <Cpu key="a" size={20} />,
        <Package key="p" size={20} />,
      ];
      const tones = ['vg-tone-amber', 'vg-tone-green', 'vg-tone-blue', 'vg-tone-teal'];

      return (
        <div className="vg-stage" data-testid="guide-visual-jobs_daily_life">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.jobsEconomy.heading}</span>
            <span className="vg-stage-hint">{v.chrome.visualTapHint}</span>
          </div>

          <div className="vg-flow-row vg-flow-4">
            {flow.map((node, idx) => (
              <div key={idx} className="vg-flow-cell">
                <button
                  type="button"
                  className={`vg-flow-node ${selectedIdx === idx ? 'active' : ''}`}
                  aria-pressed={selectedIdx === idx}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <span className={`vg-icon-box ${tones[idx]}`}>{icons[idx]}</span>
                  <span className="vg-node-label">{node.label}</span>
                </button>
                {idx < flow.length - 1 && (
                  <ArrowRight size={15} className="vg-flow-arrow" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>

          <div className="vg-caption-bar">
            <strong>{active.label}</strong>
            <span>{active.caption}</span>
          </div>

          <div className="vg-energy-strip">
            <div className="vg-energy-strip-title">
              <BatteryCharging size={14} />
              <span>{v.jobsEconomy.energyTitle}</span>
            </div>
            <div className="vg-energy-steps">
              <div className="vg-meter-chip">
                <span>{v.jobsEconomy.energyFull}</span>
                <div className="vg-meter-track">
                  <div className="vg-meter-fill vg-fill-green" style={{ width: '100%' }} />
                </div>
              </div>
              <ArrowRight size={13} className="vg-inline-arrow" aria-hidden="true" />
              <div className="vg-meter-chip">
                <span>{v.jobsEconomy.energyShift}</span>
                <div className="vg-meter-track">
                  <div className="vg-meter-fill vg-fill-amber" style={{ width: '42%' }} />
                </div>
              </div>
              <ArrowRight size={13} className="vg-inline-arrow" aria-hidden="true" />
              <div className="vg-meter-chip">
                <span className="vg-inline-label">
                  <Moon size={12} />
                  {v.jobsEconomy.energySleep}
                </span>
                <div className="vg-meter-track">
                  <div className="vg-meter-fill vg-fill-blue" style={{ width: '100%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    /* 4. STUDIO HQ & ORGANIZATION: 3 Pillars -> Unified Flagship Output */
    case 'ai_factory_hq': {
      const items: VisualNodeCopy[] = [...v.studioHq.pillars, v.studioHq.output];
      const active = items[selectedIdx] ?? items[0];
      return (
        <div className="vg-stage" data-testid="guide-visual-ai_factory_hq">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.studioHq.heading}</span>
            <span className="vg-stage-hint">{v.chrome.visualTapHint}</span>
          </div>

          <div className="vg-hq-grid">
            <div className="vg-hq-pillars">
              {v.studioHq.pillars.map((pillar, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`vg-hq-card ${selectedIdx === idx ? 'active' : ''}`}
                  aria-pressed={selectedIdx === idx}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <div className="vg-node-media">
                    {idx === 0 && (
                      <img
                        src="./assets/upgrades/local_inference_rack.png"
                        alt={pillar.label}
                        referrerPolicy="no-referrer"
                        className="vg-upgrade-thumb"
                      />
                    )}
                    {idx === 1 && (
                      <img
                        src="./assets/upgrades/micro_studio.png"
                        alt={pillar.label}
                        referrerPolicy="no-referrer"
                        className="vg-upgrade-thumb"
                      />
                    )}
                    {idx === 2 && (
                      <div className="vg-avatar-cluster">
                        <AgentRoleAvatar role="architect" size={28} />
                        <AgentRoleAvatar role="coder" size={28} />
                        <AgentRoleAvatar role="qa" size={28} />
                      </div>
                    )}
                  </div>
                  <span className="vg-node-label">{pillar.label}</span>
                </button>
              ))}
            </div>

            <ArrowRight size={18} className="vg-flow-arrow vg-hq-arrow" aria-hidden="true" />

            <button
              type="button"
              className={`vg-hq-output ${selectedIdx === 3 ? 'active' : ''}`}
              aria-pressed={selectedIdx === 3}
              onClick={() => setSelectedIdx(3)}
            >
              <span className="vg-icon-box vg-tone-green">
                <Rocket size={22} />
              </span>
              <span className="vg-node-label">{v.studioHq.output.label}</span>
            </button>
          </div>

          <div className="vg-caption-bar">
            <strong>{active.label}</strong>
            <span>{active.caption}</span>
          </div>
        </div>
      );
    }

    /* 5. VIRTUAL STUDIO: Annotated real screenshot + Stage 0 -> 3 bar */
    case 'virtual_studio':
      return (
        <div className="vg-stack">
          <AnnotatedScreenshot
            src="./assets/guide/virtual-studio.png"
            alt={`${v.chrome.realScreenshotAltPrefix} ${v.virtualStudio.heading}`}
            heading={v.virtualStudio.heading}
            tapHint={v.chrome.visualTapHint}
            pins={[
              { xPct: 50, yPct: 49 },
              { xPct: 26, yPct: 55 },
              { xPct: 46, yPct: 10 },
            ]}
            callouts={v.virtualStudio.callouts}
            testId="guide-visual-virtual_studio"
          />
          <div className="vg-stage-ladder">
            {v.virtualStudio.stages.map((st, idx) => (
              <div key={idx} className="vg-ladder-step">
                <span className="vg-ladder-num">{idx}</span>
                <span>{st}</span>
              </div>
            ))}
          </div>
        </div>
      );

    /* 6. BUILD STUDIO: Annotated real screenshot + 4 placement layers */
    case 'build_studio': {
      const layerSprites = [
        './assets/office25d/sprites/furniture/rugRounded_SE.png',
        './assets/office25d/sprites/furniture/desk_SE.png',
        './assets/office25d/sprites/furniture/laptop_SE.png',
        './assets/office25d/sprites/furniture/doorwayOpen_SE.png',
      ];
      return (
        <div className="vg-stack">
          <AnnotatedScreenshot
            src="./assets/guide/build-studio.png"
            alt={`${v.chrome.realScreenshotAltPrefix} ${v.buildStudio.heading}`}
            heading={v.buildStudio.heading}
            tapHint={v.chrome.visualTapHint}
            pins={[
              { xPct: 44, yPct: 10 },
              { xPct: 16, yPct: 40 },
              { xPct: 50, yPct: 50 },
            ]}
            callouts={v.buildStudio.callouts}
            testId="guide-visual-build_studio"
          />

          <div className="vg-subpanel">
            <div className="vg-subpanel-title">
              <Layers size={13} />
              <span>{v.buildStudio.layersHeading}</span>
            </div>
            <div className="vg-layers-grid">
              {v.buildStudio.layers.map((layer, idx) => (
                <div key={idx} className="vg-layer-card">
                  <img
                    src={layerSprites[idx]}
                    alt={layer.label}
                    referrerPolicy="no-referrer"
                    className="vg-sprite-thumb"
                  />
                  <div className="vg-layer-text">
                    <strong>{layer.label}</strong>
                    <span>{layer.caption}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    /* 7. WORKSHOPS & HOSTING: Real bundled upgrade artwork + live capacity headroom meter */
    case 'workshops_upgrades': {
      const upgradeImgs = [
        './assets/upgrades/dual_monitors.png',
        './assets/upgrades/qa_sandbox.png',
        './assets/upgrades/ci_cd_pipeline.png',
        './assets/upgrades/cloud_autoscaler.png',
      ];
      return (
        <div className="vg-stage" data-testid="guide-visual-workshops_upgrades">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.workshopsHosting.heading}</span>
          </div>

          <div className="vg-upgrade-grid">
            {v.workshopsHosting.items.map((item, idx) => (
              <div key={idx} className="vg-upgrade-card">
                <img
                  src={upgradeImgs[idx]}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className="vg-upgrade-art"
                />
                <strong>{item.label}</strong>
                <span className="vg-stat-effect">{item.effect}</span>
              </div>
            ))}
          </div>

          <div className="vg-capacity-box">
            <div className="vg-capacity-top">
              <span className="vg-inline-label">
                <Server size={13} />
                <strong>{v.workshopsHosting.capacityTitle}</strong>
              </span>
              <span className="vg-muted-note">{v.workshopsHosting.serverHeadroomLabel}</span>
            </div>
            <div className="vg-meter-track vg-meter-lg">
              <div className="vg-meter-fill vg-fill-teal" style={{ width: '64%' }} />
            </div>
            <div className="vg-capacity-legend">
              <span>{v.workshopsHosting.activeUsersLabel}: 64%</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      );
    }

    /* 8. PRODUCT DEVELOPMENT PIPELINE: Interactive 9-stage real orchestrator pipeline */
    case 'product_development': {
      const stages = v.devPipeline.stages;
      const roles = [
        'planner',
        'researcher',
        'designer',
        'architect',
        'coder',
        'qa',
        'coder',
        'reviewer',
        'reviewer',
      ];
      const hasGate = [true, false, true, true, true, true, false, true, false];
      const active = stages[selectedIdx] ?? stages[0];

      return (
        <div className="vg-stage" data-testid="guide-visual-product_development">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.devPipeline.heading}</span>
            <span className="vg-stage-hint">{v.chrome.visualTapHint}</span>
          </div>

          <div className="vg-pipeline-grid">
            {stages.map((st, idx) => (
              <button
                key={idx}
                type="button"
                data-testid={`guide-pipeline-stage-${idx}`}
                className={`vg-pipeline-node ${selectedIdx === idx ? 'active' : ''}`}
                aria-pressed={selectedIdx === idx}
                onClick={() => setSelectedIdx(idx)}
              >
                <div className="vg-pipeline-top">
                  <span className="vg-node-step-index">{idx + 1}</span>
                  <AgentRoleAvatar role={roles[idx]} size={30} />
                </div>
                <span className="vg-node-label">{st.label}</span>
                {hasGate[idx] && (
                  <span className="vg-gate-marker">
                    <ShieldCheck size={11} />
                    {v.chrome.hitlGateTag}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="vg-caption-bar">
            <AgentRoleAvatar role={roles[selectedIdx] ?? 'planner'} size={34} />
            <div className="vg-caption-text">
              <strong>
                {selectedIdx + 1}. {active.label}
              </strong>
              <span>{active.caption}</span>
            </div>
          </div>
        </div>
      );
    }

    /* 9. AUDIENCE & FEATURE SCOPE: MVP vs Bloat + Feedback Upgrade Loop */
    case 'audience_features':
      return (
        <div className="vg-stage" data-testid="guide-visual-audience_features">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.audienceScope.heading}</span>
          </div>

          <div className="vg-compare-grid">
            <div className="vg-compare-card vg-compare-good">
              <div className="vg-compare-head">
                <CheckCircle2 size={15} />
                <strong>{v.audienceScope.mvpTitle}</strong>
              </div>
              <ul className="vg-compact-list">
                {v.audienceScope.mvpPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>

            <div className="vg-compare-card vg-compare-warn">
              <div className="vg-compare-head">
                <ShieldAlert size={15} />
                <strong>{v.audienceScope.bloatTitle}</strong>
              </div>
              <ul className="vg-compact-list">
                {v.audienceScope.bloatPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="vg-loop-strip">
            {v.audienceScope.loop.map((step, idx) => (
              <div key={idx} className="vg-loop-item">
                <span className="vg-loop-box">{step}</span>
                {idx < v.audienceScope.loop.length - 1 && (
                  <ArrowRight size={13} className="vg-inline-arrow" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </div>
      );

    /* 10. AI AGENTS: Interactive 7 implemented agent portraits + Priority/Failover routing */
    case 'ai_agents': {
      const roleKeys = [
        'planner',
        'researcher',
        'designer',
        'architect',
        'coder',
        'qa',
        'reviewer',
      ];
      const roles = v.aiAgents.roles;
      const active = roles[selectedIdx] ?? roles[0];

      return (
        <div className="vg-stage" data-testid="guide-visual-ai_agents">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.aiAgents.heading}</span>
            <span className="vg-stage-hint">{v.chrome.visualTapHint}</span>
          </div>

          <div className="vg-agents-grid">
            {roles.map((r, idx) => (
              <button
                key={idx}
                type="button"
                className={`vg-agent-tile ${selectedIdx === idx ? 'active' : ''}`}
                aria-pressed={selectedIdx === idx}
                onClick={() => setSelectedIdx(idx)}
              >
                <AgentRoleAvatar role={roleKeys[idx]} size={36} />
                <span className="vg-node-label">{r.label}</span>
              </button>
            ))}
          </div>

          <div className="vg-caption-bar">
            <AgentRoleAvatar role={roleKeys[selectedIdx] ?? 'planner'} size={34} />
            <div className="vg-caption-text">
              <strong>{active.label}</strong>
              <span>{active.caption}</span>
            </div>
          </div>

          <div className="vg-routing-bar">
            <div className="vg-route-node">
              <ProviderEmblem providerId={PRIMARY_PROVIDER_ID} size={24} />
              <span>{v.aiAgents.routingPrimary}</span>
            </div>
            <div className="vg-route-mid">
              <RefreshCw size={13} />
              <span>{v.aiAgents.routingArrow}</span>
              <ArrowRight size={13} />
            </div>
            <div className="vg-route-node">
              <ProviderEmblem providerId={BACKUP_PROVIDER_ID} size={24} />
              <span>{v.aiAgents.routingBackup}</span>
            </div>
          </div>
        </div>
      );
    }

    /* 11. PROVIDERS, PLANS & MODELS: Hierarchy + Subscription vs API comparison */
    case 'providers_models':
      return (
        <div className="vg-stage" data-testid="guide-visual-providers_models">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.providersBilling.heading}</span>
          </div>

          <div className="vg-provider-strip">
            {FEATURED_PROVIDER_IDS.map((pid) => (
              <ProviderEmblem key={pid} providerId={pid} size={28} />
            ))}
          </div>

          <div className="vg-loop-strip">
            {v.providersBilling.hierarchy.map((step, idx) => (
              <div key={idx} className="vg-loop-item">
                <span className="vg-loop-box vg-loop-strong">{step}</span>
                {idx < v.providersBilling.hierarchy.length - 1 && (
                  <ArrowRight size={13} className="vg-inline-arrow" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>

          <div className="vg-compare-grid">
            <div className="vg-compare-card vg-compare-info">
              <div className="vg-compare-head">
                <Clock size={15} />
                <strong>{v.providersBilling.subscriptionTitle}</strong>
              </div>
              <ul className="vg-compact-list">
                {v.providersBilling.subscriptionPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>

            <div className="vg-compare-card vg-compare-good">
              <div className="vg-compare-head">
                <CreditCard size={15} />
                <strong>{v.providersBilling.apiTitle}</strong>
              </div>
              <ul className="vg-compact-list">
                {v.providersBilling.apiPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      );

    /* 12. TOKENS, QUOTAS & API CREDIT: Separate Subscription vs API Meters + Instant Recovery */
    case 'tokens_api_credit':
      return (
        <div className="vg-stage" data-testid="guide-visual-tokens_api_credit">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.tokensQuota.heading}</span>
          </div>

          <div className="vg-compare-grid">
            <div className="vg-compare-card vg-compare-info">
              <div className="vg-compare-head">
                <Gauge size={15} />
                <strong>{v.tokensQuota.subPoolTitle}</strong>
              </div>
              <div className="vg-meter-block">
                <div className="vg-meter-row">
                  <span>{v.tokensQuota.fiveHourLabel}</span>
                  <span className="vg-mono">72%</span>
                </div>
                <div className="vg-meter-track">
                  <div className="vg-meter-fill vg-fill-blue" style={{ width: '72%' }} />
                </div>
                <span className="vg-muted-note">{v.tokensQuota.fiveHourReset}</span>
              </div>
              <div className="vg-meter-block">
                <div className="vg-meter-row">
                  <span>{v.tokensQuota.weeklyLabel}</span>
                  <span className="vg-mono">58%</span>
                </div>
                <div className="vg-meter-track">
                  <div className="vg-meter-fill vg-fill-teal" style={{ width: '58%' }} />
                </div>
                <span className="vg-muted-note">{v.tokensQuota.weeklyReset}</span>
              </div>
            </div>

            <div className="vg-compare-card vg-compare-good">
              <div className="vg-compare-head">
                <Wallet size={15} />
                <strong>{v.tokensQuota.apiPoolTitle}</strong>
              </div>
              <div className="vg-meter-block">
                <div className="vg-meter-row">
                  <span>{v.tokensQuota.prepaidLabel}</span>
                  <span className="vg-mono">$45 / $50</span>
                </div>
                <div className="vg-meter-track">
                  <div className="vg-meter-fill vg-fill-green" style={{ width: '90%' }} />
                </div>
                <span className="vg-muted-note">{v.tokensQuota.prepaidNote}</span>
              </div>
              <div className="vg-meter-block">
                <div className="vg-meter-row">
                  <span>{v.tokensQuota.monthlyCapLabel}</span>
                  <span className="vg-mono">$18 / $100</span>
                </div>
                <div className="vg-meter-track">
                  <div className="vg-meter-fill vg-fill-amber" style={{ width: '18%' }} />
                </div>
                <span className="vg-muted-note">{v.tokensQuota.monthlyCapNote}</span>
              </div>
            </div>
          </div>

          <div className="vg-recovery-bar">
            <span className="vg-recovery-head">
              <Zap size={13} />
              <strong>{v.tokensQuota.recoveryHeading}</strong>
            </span>
            <div className="vg-recovery-actions">
              {v.tokensQuota.recoveryActions.map((act, idx) => (
                <span key={idx} className="vg-loop-box">
                  {act}
                </span>
              ))}
              <ArrowRight size={13} className="vg-inline-arrow" aria-hidden="true" />
              <span className="vg-recovery-ok">{v.tokensQuota.recoveryResult}</span>
            </div>
          </div>
        </div>
      );

    /* 13. PRODUCT BUSINESS: Growth Loop + 4 KPI Cards */
    case 'product_business': {
      const kpiIcons = [
        <Sparkles key="q" size={16} />,
        <Star key="s" size={16} />,
        <Users key="u" size={16} />,
        <TrendingUp key="r" size={16} />,
      ];
      return (
        <div className="vg-stage" data-testid="guide-visual-product_business">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.productGrowth.heading}</span>
          </div>

          <div className="vg-loop-strip">
            {v.productGrowth.loop.map((step, idx) => (
              <div key={idx} className="vg-loop-item">
                <span className="vg-loop-box vg-loop-strong">{step}</span>
                {idx < v.productGrowth.loop.length - 1 && (
                  <ArrowRight size={13} className="vg-inline-arrow" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>

          <div className="vg-kpi-grid">
            {v.productGrowth.kpis.map((kpi, idx) => (
              <div key={idx} className="vg-kpi-card">
                <span className="vg-kpi-icon">{kpiIcons[idx]}</span>
                <strong>{kpi.label}</strong>
                <span>{kpi.note}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    /* 14. FINANCIAL LEDGER: Inflows vs Outflows -> Net Daily Cash Flow */
    case 'finance_ledger':
      return (
        <div className="vg-stage" data-testid="guide-visual-finance_ledger">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.financeFlow.heading}</span>
          </div>

          <div className="vg-compare-grid">
            <div className="vg-compare-card vg-compare-good">
              <div className="vg-compare-head">
                <DollarSign size={15} />
                <strong>{v.financeFlow.inflowsTitle}</strong>
              </div>
              <ul className="vg-compact-list">
                {v.financeFlow.inflows.map((item, idx) => (
                  <li key={idx}>+ {item}</li>
                ))}
              </ul>
            </div>

            <div className="vg-compare-card vg-compare-warn">
              <div className="vg-compare-head">
                <Coins size={15} />
                <strong>{v.financeFlow.outflowsTitle}</strong>
              </div>
              <ul className="vg-compact-list">
                {v.financeFlow.outflows.map((item, idx) => (
                  <li key={idx}>− {item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="vg-caption-bar">
            <TrendingUp size={16} />
            <div className="vg-caption-text">
              <strong>{v.financeFlow.netLabel}</strong>
              <span>{v.financeFlow.netPositiveNote}</span>
            </div>
          </div>
        </div>
      );

    /* 15. MARKETING: Conversion Funnel + Right vs Wrong Timing */
    case 'marketing':
      return (
        <div className="vg-stage" data-testid="guide-visual-marketing">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.marketingFunnel.heading}</span>
          </div>

          <div className="vg-loop-strip">
            {v.marketingFunnel.steps.map((step, idx) => (
              <div key={idx} className="vg-loop-item">
                <span className="vg-loop-box vg-loop-strong">
                  {idx === 2 && <Megaphone size={12} style={{ marginRight: 5 }} />}
                  {step}
                </span>
                {idx < v.marketingFunnel.steps.length - 1 && (
                  <ArrowRight size={13} className="vg-inline-arrow" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>

          <div className="vg-compare-grid">
            <div className="vg-compare-card vg-compare-good">
              <div className="vg-compare-head">
                <CheckCircle2 size={15} />
                <strong>{v.marketingFunnel.goodTitle}</strong>
              </div>
              <p className="vg-mini-copy">{v.marketingFunnel.goodNote}</p>
            </div>
            <div className="vg-compare-card vg-compare-warn">
              <div className="vg-compare-head">
                <ShieldAlert size={15} />
                <strong>{v.marketingFunnel.badTitle}</strong>
              </div>
              <p className="vg-mini-copy">{v.marketingFunnel.badNote}</p>
            </div>
          </div>
        </div>
      );

    /* 16. ACADEMY: Visual Learning Path Cards */
    case 'academy': {
      const skillArtwork = [
        './assets/upgrades/design_system_suite.png',
        './assets/upgrades/ci_cd_pipeline.png',
        './assets/upgrades/learning_corner.png',
        './assets/upgrades/analytics_telemetry.png',
        './assets/upgrades/prompt_playbook.png',
      ];
      return (
        <div className="vg-stage" data-testid="guide-visual-academy">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.academyPaths.heading}</span>
          </div>

          <div className="vg-academy-grid">
            {v.academyPaths.skills.map((item, idx) => (
              <div key={idx} className="vg-academy-card">
                <img
                  src={skillArtwork[idx]}
                  alt={item.skill}
                  referrerPolicy="no-referrer"
                  className="vg-upgrade-art"
                />
                <strong>{item.skill}</strong>
                <span>{item.benefit}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    /* 17. SAVES, GAMECLOCK & SETTINGS: Interactive Speed Visualizer + Time Jump + Sleep */
    case 'saves_settings': {
      const speeds = v.clockSystem.speeds;
      const activeSpeed = speeds[selectedIdx] ?? speeds[2];
      const controlIcons = [
        <Globe key="l" size={14} />,
        <DollarSign key="c" size={14} />,
        <Save key="s" size={14} />,
        <Clock key="m" size={14} />,
      ];
      return (
        <div className="vg-stage" data-testid="guide-visual-saves_settings">
          <div className="vg-stage-header">
            <span className="vg-stage-title">{v.clockSystem.heading}</span>
            <span className="vg-stage-hint">{v.chrome.visualTapHint}</span>
          </div>

          <div className="vg-speed-grid">
            {speeds.map((sp, idx) => (
              <button
                key={idx}
                type="button"
                className={`vg-speed-btn ${selectedIdx === idx ? 'active' : ''}`}
                aria-pressed={selectedIdx === idx}
                onClick={() => setSelectedIdx(idx)}
              >
                <span className="vg-speed-mult">{sp.mult}</span>
                <span className="vg-speed-label">{sp.label}</span>
                <span className="vg-speed-rate">{sp.rate}</span>
              </button>
            ))}
          </div>

          <div className="vg-clock-examples">
            <div className="vg-clock-row">
              <FastForward size={15} />
              <span className="vg-mono">{v.clockSystem.exampleLabel}</span>
            </div>
            <div className="vg-clock-row">
              <Moon size={15} />
              <div>
                <strong>{v.clockSystem.sleepLabel}</strong>
                <span> — {v.clockSystem.sleepResult}</span>
              </div>
            </div>
          </div>

          <div className="vg-controls-strip">
            {v.clockSystem.controls.map((ctrl, idx) => (
              <div key={idx} className="vg-control-chip">
                {controlIcons[idx]}
                <span>{ctrl}</span>
              </div>
            ))}
          </div>

          <div className="vg-caption-bar">
            <Clock size={15} />
            <span>
              <strong>{activeSpeed.mult}</strong> · {activeSpeed.label} ({activeSpeed.rate})
            </span>
          </div>
        </div>
      );
    }
  }
}
