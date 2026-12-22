import { normalizeLocale } from './locales';
import type { Locale, SupportedLocale } from './types';

export interface CreditOverageCopy {
  toggleLabel: string;
  toggleOnBadge: string;
  toggleOffBadge: string;
  toggleHelp: string;
  usingCreditsBadge: string;
  overageActiveBadge: string;
  insufficientCreditsTitle: string;
  insufficientCreditsDesc: string;
  insufficientWalletTitle: string;
  insufficientWalletDesc: string;
  walletFundingNote: string;
  txCreditUsage: string;
  txWalletOverage: string;
  txCreditPurchase: string;
}

const EN_US: CreditOverageCopy = {
  toggleLabel: 'Enable AI credit overages',
  toggleOnBadge: 'ON',
  toggleOffBadge: 'OFF',
  toggleHelp:
    'Purchased AI credits are always consumed first. When ON and credits reach zero, additional usage is billed directly to your designated wallet.',
  usingCreditsBadge: 'Using purchased credits',
  overageActiveBadge: 'Overage billing active — charging wallet',
  insufficientCreditsTitle: 'Insufficient AI credits',
  insufficientCreditsDesc:
    'Purchased AI credits are exhausted and AI credit overages are OFF. Purchase more credits, enable overages, or switch account.',
  insufficientWalletTitle: 'Insufficient wallet balance for overages',
  insufficientWalletDesc:
    'Purchased AI credits are exhausted and your designated wallet cannot cover additional overage usage. Operation paused safely without negative charge.',
  walletFundingNote: 'Designated wallet balance is only charged for usage beyond purchased credits.',
  txCreditUsage: 'Purchased credit consumption',
  txWalletOverage: 'AI credit overage (wallet charge)',
  txCreditPurchase: 'AI credit package purchase',
};

const VI_VN: CreditOverageCopy = {
  toggleLabel: 'Bật chi vượt hạn mức tín dụng AI (Enable AI credit overages)',
  toggleOnBadge: 'BẬT',
  toggleOffBadge: 'TẮT',
  toggleHelp:
    'Tín dụng AI đã mua luôn được dùng trước. Khi BẬT và tín dụng về 0, phần sử dụng vượt mức sẽ trừ trực tiếp vào ví tiền chính.',
  usingCreditsBadge: 'Đang dùng tín dụng đã mua',
  overageActiveBadge: 'Đang trừ vượt mức từ ví tiền',
  insufficientCreditsTitle: 'Không đủ tín dụng AI',
  insufficientCreditsDesc:
    'Tín dụng AI đã mua đã hết và chế độ chi vượt hạn mức đang TẮT. Hãy nạp thêm tín dụng, bật chi vượt hạn mức hoặc đổi tài khoản.',
  insufficientWalletTitle: 'Ví tiền không đủ để chi vượt hạn mức',
  insufficientWalletDesc:
    'Tín dụng AI đã mua đã hết và ví tiền chính không đủ chi trả phần vượt mức. Tác vụ đã tạm dừng an toàn, không trừ âm ví.',
  walletFundingNote: 'Ví tiền chính chỉ bị trừ cho phần sử dụng vượt quá số tín dụng đã mua.',
  txCreditUsage: 'Tiêu thụ tín dụng đã mua',
  txWalletOverage: 'Phí vượt mức tín dụng AI (trừ ví)',
  txCreditPurchase: 'Mua gói tín dụng AI',
};

const ZH_CN: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: '启用 AI 额度超额计费',
  toggleOnBadge: '开启',
  toggleOffBadge: '关闭',
  usingCreditsBadge: '正在使用已购额度',
  overageActiveBadge: '超额计费已生效 — 从钱包扣费',
  insufficientCreditsTitle: 'AI 额度不足',
  insufficientWalletTitle: '钱包余额不足以支付超额费用',
};

const ZH_TW: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: '啟用 AI 額度超額計費',
  toggleOnBadge: '開啟',
  toggleOffBadge: '關閉',
  usingCreditsBadge: '正在使用已購額度',
  overageActiveBadge: '超額計費已生效 — 從錢包扣款',
  insufficientCreditsTitle: 'AI 額度不足',
  insufficientWalletTitle: '錢包餘額不足以支付超額費用',
};

const JA_JP: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'AIクレジットの超過課金を有効にする',
  toggleOnBadge: 'ON',
  toggleOffBadge: 'OFF',
  usingCreditsBadge: '購入済みクレジットを消費中',
  overageActiveBadge: '超過課金中 — ウォレットから引き落とし',
  insufficientCreditsTitle: 'AIクレジット不足',
  insufficientWalletTitle: '超過分のウォレット残高不足',
};

const KO_KR: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'AI 크레딧 초과 사용 활성화',
  toggleOnBadge: '켜짐',
  toggleOffBadge: '꺼짐',
  usingCreditsBadge: '구매한 크레딧 사용 중',
  overageActiveBadge: '초과 과금 활성 — 지갑에서 청구',
  insufficientCreditsTitle: 'AI 크레딧 부족',
  insufficientWalletTitle: '초과 사용을 위한 지갑 잔액 부족',
};

const ES_ES: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'Activar excedentes de crédito de IA',
  toggleOnBadge: 'SÍ',
  toggleOffBadge: 'NO',
  usingCreditsBadge: 'Usando créditos comprados',
  overageActiveBadge: 'Excedente activo — cargo al monedero',
  insufficientCreditsTitle: 'Créditos de IA insuficientes',
  insufficientWalletTitle: 'Saldo insuficiente para excedentes',
};

const PT_BR: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'Ativar excedentes de crédito de IA',
  toggleOnBadge: 'LIG.',
  toggleOffBadge: 'DESL.',
  usingCreditsBadge: 'Usando créditos comprados',
  overageActiveBadge: 'Excedente ativo — cobrança na carteira',
  insufficientCreditsTitle: 'Créditos de IA insuficientes',
  insufficientWalletTitle: 'Saldo insuficiente na carteira para excedentes',
};

const DE_DE: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'KI-Guthaben-Überschreitungen aktivieren',
  toggleOnBadge: 'AN',
  toggleOffBadge: 'AUS',
  usingCreditsBadge: 'Gekauftes Guthaben wird genutzt',
  overageActiveBadge: 'Überschreitung aktiv — Belastung über Geldbörse',
  insufficientCreditsTitle: 'Nicht genügend KI-Guthaben',
  insufficientWalletTitle: 'Guthaben für Überschreitung unzureichend',
};

const FR_FR: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'Activer les dépassements de crédits IA',
  toggleOnBadge: 'ACTIF',
  toggleOffBadge: 'INACTIF',
  usingCreditsBadge: 'Utilisation des crédits achetés',
  overageActiveBadge: 'Dépassement actif — débit sur le portefeuille',
  insufficientCreditsTitle: 'Crédits IA insuffisants',
  insufficientWalletTitle: 'Solde du portefeuille insuffisant pour le dépassement',
};

const RU_RU: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'Разрешить перерасход кредитов ИИ',
  toggleOnBadge: 'ВКЛ',
  toggleOffBadge: 'ВЫКЛ',
  usingCreditsBadge: 'Расходуются купленные кредиты',
  overageActiveBadge: 'Активен перерасход — списание с кошелька',
  insufficientCreditsTitle: 'Недостаточно кредитов ИИ',
  insufficientWalletTitle: 'Недостаточно средств в кошельке для перерасхода',
};

const PL_PL: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'Włącz nadwyżki kredytów AI',
  toggleOnBadge: 'WŁ.',
  toggleOffBadge: 'WYŁ.',
  usingCreditsBadge: 'Wykorzystywanie zakupionych kredytów',
  overageActiveBadge: 'Nadwyżka aktywna — obciążanie portfela',
  insufficientCreditsTitle: 'Niewystarczające kredyty AI',
  insufficientWalletTitle: 'Niewystarczające saldo portfela na nadwyżkę',
};

const TR_TR: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'AI kredi aşımlarını etkinleştir',
  toggleOnBadge: 'AÇIK',
  toggleOffBadge: 'KAPALI',
  usingCreditsBadge: 'Satın alınan krediler kullanılıyor',
  overageActiveBadge: 'Aşım aktif — cüzdandan tahsil ediliyor',
  insufficientCreditsTitle: 'Yetersiz AI kredisi',
  insufficientWalletTitle: 'Aşım için yetersiz cüzdan bakiyesi',
};

const TH_TH: CreditOverageCopy = {
  ...EN_US,
  toggleLabel: 'เปิดใช้การคิดเงินส่วนเกินเครดิต AI',
  toggleOnBadge: 'เปิด',
  toggleOffBadge: 'ปิด',
  usingCreditsBadge: 'กำลังใช้เครดิตที่ซื้อไว้',
  overageActiveBadge: 'คิดเงินส่วนเกินจากกระเป๋าเงิน',
  insufficientCreditsTitle: 'เครดิต AI ไม่เพียงพอ',
  insufficientWalletTitle: 'ยอดเงินในกระเป๋าไม่พอสำหรับส่วนเกิน',
};

const COPY_BY_LOCALE: Record<SupportedLocale, CreditOverageCopy> = {
  'en-US': EN_US,
  'vi-VN': VI_VN,
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  'ja-JP': JA_JP,
  'ko-KR': KO_KR,
  'es-ES': ES_ES,
  'es-419': ES_ES,
  'pt-BR': PT_BR,
  'de-DE': DE_DE,
  'fr-FR': FR_FR,
  'ru-RU': RU_RU,
  'pl-PL': PL_PL,
  'tr-TR': TR_TR,
  'th-TH': TH_TH,
};

export function getCreditOverageCopy(locale?: Locale): CreditOverageCopy {
  return COPY_BY_LOCALE[normalizeLocale(locale, 'vi-VN')] ?? EN_US;
}
