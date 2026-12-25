import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { listCatalogModels } from '../../core/ai/modelCatalog';
import { createInitialState } from '../../engine/simulation';
import { ToggleSwitch } from '../ToggleSwitch';
import { ModelSpecCard } from '../visuals/ModelSpecCard';

describe('Strict UI Minimalism, Model Price Clarity & Global Toggle Visibility', () => {
  it('renders unmistakable ON and OFF states on ToggleSwitch with role=switch and knob track', () => {
    const offHtml = renderToString(
      React.createElement(ToggleSwitch, {
        checked: false,
        label: 'Auto-Renew',
        stateLabel: 'OFF',
        testId: 'sw-off',
        onChange: () => undefined,
      })
    );
    const onHtml = renderToString(
      React.createElement(ToggleSwitch, {
        checked: true,
        label: 'Auto-Renew',
        stateLabel: 'ON',
        testId: 'sw-on',
        onChange: () => undefined,
      })
    );

    expect(offHtml).toContain('role="switch"');
    expect(offHtml).toContain('aria-checked="false"');
    expect(offHtml).toContain('data-state="off"');
    expect(offHtml).toContain('is-off');
    expect(offHtml).toContain('vcs-toggle-knob');

    expect(onHtml).toContain('aria-checked="true"');
    expect(onHtml).toContain('data-state="on"');
    expect(onHtml).toContain('is-on');
  });

  it('renders one compact highlighted pricing line and 3 capability bars on ModelSpecCard', () => {
    const model = listCatalogModels(createInitialState(1_760_000_000_000, 'en-US').aiCore.models).find(
      (m) =>
        m.pricing.standardInputPerMillion !== null &&
        m.pricing.outputPerMillion !== null
    )!;
    const html = renderToString(
      React.createElement(ModelSpecCard, {
        model,
        locale: 'en-US',
        selected: true,
      })
    );

    expect(html).toContain('vcs-pkg-card is-selected');
    expect(html).toContain('vcs-model-price-line');
    expect(html).toContain(`In: $${model.pricing.standardInputPerMillion} / 1M`);
    expect(html).toContain(`Out: $${model.pricing.outputPerMillion} / 1M`);
    expect(html).toContain('>Code<');
    expect(html).toContain('>Reason<');
    expect(html).toContain('>Speed<');
  });

  it('removes Last Verified timestamps, duplicate package prices, and hardcoded dark-only package yellow from AiAgentsPanel', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/AiAgentsPanel.tsx'),
      'utf8'
    );
    expect(src).not.toContain('Last Verified:');
    expect(src).not.toContain('Xác minh gần nhất:');
    expect(src).not.toContain('blendedModelRatePerMillionUsd');
    expect(src).not.toContain('#FBBF24');
    expect(src).not.toContain('#b45309');
    expect(src).toContain('vcs-pkg-card');
    expect(src).toContain('ToggleSwitch');
  });

  it('defines distinct Light and Dark CSS semantic tokens for toggles, prices, and package cards', () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), 'src/index.css'),
      'utf8'
    );
    expect(css).toContain('--toggle-off-bg:');
    expect(css).toContain('--toggle-on-bg:');
    expect(css).toContain('--price-highlight: #8C4A03;');
    expect(css).toContain('--price-highlight: #F5C451;');
    expect(css).toContain('--pkg-card-selected-border:');
  });
});
