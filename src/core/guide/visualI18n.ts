import { normalizeLocale } from '../../i18n/locales';
import type { Locale, SupportedLocale } from '../../i18n/types';
import type { GuideVisualBundle } from './visualTypes';
import { GUIDE_VISUAL_EN_US } from './visualLocales/en-US';
import { GUIDE_VISUAL_VI_VN } from './visualLocales/vi-VN';
import { GUIDE_VISUAL_ZH_CN } from './visualLocales/zh-CN';
import { GUIDE_VISUAL_ZH_TW } from './visualLocales/zh-TW';
import { GUIDE_VISUAL_JA_JP } from './visualLocales/ja-JP';
import { GUIDE_VISUAL_KO_KR } from './visualLocales/ko-KR';
import { GUIDE_VISUAL_RU_RU } from './visualLocales/ru-RU';
import { GUIDE_VISUAL_DE_DE } from './visualLocales/de-DE';
import { GUIDE_VISUAL_FR_FR } from './visualLocales/fr-FR';
import { GUIDE_VISUAL_PL_PL } from './visualLocales/pl-PL';
import { GUIDE_VISUAL_ES_ES } from './visualLocales/es-ES';
import { GUIDE_VISUAL_ES_419 } from './visualLocales/es-419';
import { GUIDE_VISUAL_PT_BR } from './visualLocales/pt-BR';
import { GUIDE_VISUAL_TR_TR } from './visualLocales/tr-TR';
import { GUIDE_VISUAL_TH_TH } from './visualLocales/th-TH';

export const GUIDE_VISUAL_BUNDLES: Record<SupportedLocale, GuideVisualBundle> = {
  'en-US': GUIDE_VISUAL_EN_US,
  'zh-CN': GUIDE_VISUAL_ZH_CN,
  'ru-RU': GUIDE_VISUAL_RU_RU,
  'es-ES': GUIDE_VISUAL_ES_ES,
  'pt-BR': GUIDE_VISUAL_PT_BR,
  'de-DE': GUIDE_VISUAL_DE_DE,
  'fr-FR': GUIDE_VISUAL_FR_FR,
  'ja-JP': GUIDE_VISUAL_JA_JP,
  'pl-PL': GUIDE_VISUAL_PL_PL,
  'ko-KR': GUIDE_VISUAL_KO_KR,
  'tr-TR': GUIDE_VISUAL_TR_TR,
  'zh-TW': GUIDE_VISUAL_ZH_TW,
  'es-419': GUIDE_VISUAL_ES_419,
  'th-TH': GUIDE_VISUAL_TH_TH,
  'vi-VN': GUIDE_VISUAL_VI_VN,
};

export function getGuideVisualBundle(locale: Locale): GuideVisualBundle {
  const normalized = normalizeLocale(locale);
  return GUIDE_VISUAL_BUNDLES[normalized] ?? GUIDE_VISUAL_BUNDLES['en-US'];
}
