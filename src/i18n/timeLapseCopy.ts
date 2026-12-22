import type { TimeLapseKind } from '../core/clock/timeLapse';
import { normalizeLocale } from './locales';
import type { Locale, SupportedLocale } from './types';

export interface TimeLapseHudCopy {
  modeLabel: string;
  sleepLabel: string;
  cancel: string;
  cancelTitle: string;
  plus1hTitle: string;
  plus2hTitle: string;
  plus5hTitle: string;
  targetPrefix: string;
}

const TIME_LAPSE_COPY: Record<SupportedLocale, TimeLapseHudCopy> = {
  'en-US': {
    modeLabel: 'Time-Lapse',
    sleepLabel: 'Sleeping to 08:00',
    cancel: 'Cancel',
    cancelTitle: 'Stop Time-Lapse at current time',
    plus1hTitle: 'Animated Time-Lapse (+1h)',
    plus2hTitle: 'Animated Time-Lapse (+2h)',
    plus5hTitle: 'Animated Time-Lapse (+5h)',
    targetPrefix: 'Target',
  },
  'vi-VN': {
    modeLabel: 'Tua thời gian',
    sleepLabel: 'Đang ngủ đến 08:00',
    cancel: 'Hủy',
    cancelTitle: 'Dừng tua thời gian tại thời điểm hiện tại',
    plus1hTitle: 'Tua nhanh có chuyển động (+1g)',
    plus2hTitle: 'Tua nhanh có chuyển động (+2g)',
    plus5hTitle: 'Tua nhanh có chuyển động (+5g)',
    targetPrefix: 'Đích',
  },
  'zh-CN': {
    modeLabel: '时间快进',
    sleepLabel: '睡眠至 08:00',
    cancel: '取消',
    cancelTitle: '在当前时间停止时间快进',
    plus1hTitle: '动态时间快进（+1小时）',
    plus2hTitle: '动态时间快进（+2小时）',
    plus5hTitle: '动态时间快进（+5小时）',
    targetPrefix: '目标',
  },
  'zh-TW': {
    modeLabel: '時間快轉',
    sleepLabel: '睡眠至 08:00',
    cancel: '取消',
    cancelTitle: '在目前時間停止時間快轉',
    plus1hTitle: '動態時間快轉（+1小時）',
    plus2hTitle: '動態時間快轉（+2小時）',
    plus5hTitle: '動態時間快轉（+5小時）',
    targetPrefix: '目標',
  },
  'ru-RU': {
    modeLabel: 'Ускорение',
    sleepLabel: 'Сон до 08:00',
    cancel: 'Отмена',
    cancelTitle: 'Остановить ускорение на текущем времени',
    plus1hTitle: 'Плавное ускорение (+1ч)',
    plus2hTitle: 'Плавное ускорение (+2ч)',
    plus5hTitle: 'Плавное ускорение (+5ч)',
    targetPrefix: 'Цель',
  },
  'es-ES': {
    modeLabel: 'Avance rápido',
    sleepLabel: 'Durmiendo hasta 08:00',
    cancel: 'Cancelar',
    cancelTitle: 'Detener el avance rápido en la hora actual',
    plus1hTitle: 'Avance rápido animado (+1h)',
    plus2hTitle: 'Avance rápido animado (+2h)',
    plus5hTitle: 'Avance rápido animado (+5h)',
    targetPrefix: 'Objetivo',
  },
  'es-419': {
    modeLabel: 'Avance rápido',
    sleepLabel: 'Durmiendo hasta 08:00',
    cancel: 'Cancelar',
    cancelTitle: 'Detener el avance rápido en la hora actual',
    plus1hTitle: 'Avance rápido animado (+1h)',
    plus2hTitle: 'Avance rápido animado (+2h)',
    plus5hTitle: 'Avance rápido animado (+5h)',
    targetPrefix: 'Objetivo',
  },
  'pt-BR': {
    modeLabel: 'Avanço rápido',
    sleepLabel: 'Dormindo até 08:00',
    cancel: 'Cancelar',
    cancelTitle: 'Parar o avanço rápido no horário atual',
    plus1hTitle: 'Avanço rápido animado (+1h)',
    plus2hTitle: 'Avanço rápido animado (+2h)',
    plus5hTitle: 'Avanço rápido animado (+5h)',
    targetPrefix: 'Destino',
  },
  'de-DE': {
    modeLabel: 'Zeitraffer',
    sleepLabel: 'Schlaf bis 08:00',
    cancel: 'Abbrechen',
    cancelTitle: 'Zeitraffer bei aktueller Uhrzeit stoppen',
    plus1hTitle: 'Animierter Zeitraffer (+1 Std.)',
    plus2hTitle: 'Animierter Zeitraffer (+2 Std.)',
    plus5hTitle: 'Animierter Zeitraffer (+5 Std.)',
    targetPrefix: 'Ziel',
  },
  'fr-FR': {
    modeLabel: 'Accéléré',
    sleepLabel: 'Sommeil jusqu’à 08:00',
    cancel: 'Annuler',
    cancelTitle: 'Arrêter l’accéléré à l’heure actuelle',
    plus1hTitle: 'Accéléré animé (+1h)',
    plus2hTitle: 'Accéléré animé (+2h)',
    plus5hTitle: 'Accéléré animé (+5h)',
    targetPrefix: 'Cible',
  },
  'ja-JP': {
    modeLabel: 'タイムラプス',
    sleepLabel: '08:00まで就寝中',
    cancel: 'キャンセル',
    cancelTitle: '現在の時刻でタイムラプスを停止',
    plus1hTitle: 'アニメーション早送り（+1時間）',
    plus2hTitle: 'アニメーション早送り（+2時間）',
    plus5hTitle: 'アニメーション早送り（+5時間）',
    targetPrefix: '目標',
  },
  'pl-PL': {
    modeLabel: 'Przyspieszenie',
    sleepLabel: 'Sen do 08:00',
    cancel: 'Anuluj',
    cancelTitle: 'Zatrzymaj przyspieszenie na bieżącej godzinie',
    plus1hTitle: 'Animowane przyspieszenie (+1g)',
    plus2hTitle: 'Animowane przyspieszenie (+2g)',
    plus5hTitle: 'Animowane przyspieszenie (+5g)',
    targetPrefix: 'Cel',
  },
  'ko-KR': {
    modeLabel: '타임랩스',
    sleepLabel: '08:00까지 수면 중',
    cancel: '취소',
    cancelTitle: '현재 시각에서 타임랩스 중지',
    plus1hTitle: '애니메이션 빨리 감기 (+1시간)',
    plus2hTitle: '애니메이션 빨리 감기 (+2시간)',
    plus5hTitle: '애니메이션 빨리 감기 (+5시간)',
    targetPrefix: '목표',
  },
  'tr-TR': {
    modeLabel: 'Hızlandırma',
    sleepLabel: '08:00’e kadar uyku',
    cancel: 'İptal',
    cancelTitle: 'Hızlandırmayı mevcut saatte durdur',
    plus1hTitle: 'Animasyonlu hızlandırma (+1s)',
    plus2hTitle: 'Animasyonlu hızlandırma (+2s)',
    plus5hTitle: 'Animasyonlu hızlandırma (+5s)',
    targetPrefix: 'Hedef',
  },
  'th-TH': {
    modeLabel: 'เร่งเวลา',
    sleepLabel: 'กำลังนอนถึง 08:00',
    cancel: 'ยกเลิก',
    cancelTitle: 'หยุดการเร่งเวลา ณ เวลาปัจจุบัน',
    plus1hTitle: 'เร่งเวลาแบบต่อเนื่อง (+1 ชม.)',
    plus2hTitle: 'เร่งเวลาแบบต่อเนื่อง (+2 ชม.)',
    plus5hTitle: 'เร่งเวลาแบบต่อเนื่อง (+5 ชม.)',
    targetPrefix: 'เป้าหมาย',
  },
};

export function getTimeLapseCopy(locale: Locale): TimeLapseHudCopy {
  const normalized = normalizeLocale(locale);
  return TIME_LAPSE_COPY[normalized] ?? TIME_LAPSE_COPY['en-US'];
}

export function formatTimeLapseActionLabel(
  kind: TimeLapseKind,
  totalSimMinutes: number,
  locale: Locale
): string {
  const copy = getTimeLapseCopy(locale);
  if (kind === 'sleep') return copy.sleepLabel;
  if (kind === 'plus_1h') return `${copy.modeLabel} +1h`;
  if (kind === 'plus_2h') return `${copy.modeLabel} +2h`;
  if (kind === 'plus_5h') return `${copy.modeLabel} +5h`;
  const hrs = Math.round((totalSimMinutes / 60) * 10) / 10;
  return `${copy.modeLabel} +${hrs}h`;
}
