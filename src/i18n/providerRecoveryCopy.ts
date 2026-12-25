import { normalizeLocale } from './locales';
import type { Locale, SupportedLocale } from './types';

export interface ProviderRecoveryCopy {
  statusProviderRequired: string;
  statusAccountRemoved: string;
  statusProviderUnavailable: string;
  statusSubscriptionExpired: string;
  statusModelUnavailable: string;
  statusQuotaExhausted: string;
  statusBudgetExhausted: string;
  statusRateLimited: string;
  statusInterruptedTask: string;
  statusReadyToResume: string;
  bannerTitleAccountRemoved: string;
  bannerTitleProviderRequired: string;
  bannerDescAccountRemoved: string;
  bannerDescProviderRequired: string;
  bannerDescInterrupted: string;
  bannerPreservedNote: string;
  originalConfigLabel: string;
  progressPreservedLabel: string;
  changeProviderAction: string;
  confirmReassignAction: string;
  retryInterruptedAction: string;
  selectTargetAccountLabel: string;
  selectModelLabel: string;
  noCompatibleAccountNote: string;
  openProviderStoreAction: string;
  cancelLabel: string;
  cancelProjectAction: string;
  cancelProjectConfirmTitle: string;
  cancelProjectConfirmBody: string;
  cancelProjectConfirmYes: string;
  deleteModalNotePreserved: string;
  deleteModalHintReassign: string;
  reasonCreditLow: string;
  reasonQuotaEmpty: string;
  reasonCapReached: string;
  reasonOverloaded: string;
  reasonConcurrencyFull: string;
  reasonInactive: string;
  reasonIncompatibleModel: string;
  reasonDemoLocked: string;
  toastReassignedTitle: string;
  toastReassignedDetail: string;
  toastCancelledTitle: string;
  toastCancelledDetail: string;
  toastAutoResumePausedTitle: string;
  toastAutoResumePausedDetail: string;
}

const EN_US: ProviderRecoveryCopy = {
  statusProviderRequired: 'AI Provider Required',
  statusAccountRemoved: 'Account Deleted',
  statusProviderUnavailable: 'Provider Unavailable',
  statusSubscriptionExpired: 'Plan Expired',
  statusModelUnavailable: 'Model Unavailable',
  statusQuotaExhausted: 'Quota Exhausted',
  statusBudgetExhausted: 'Insufficient API Balance',
  statusRateLimited: 'Rate Limited',
  statusInterruptedTask: 'AI Operation Interrupted',
  statusReadyToResume: 'Ready to Resume',
  bannerTitleAccountRemoved: 'AI Provider Required — Assigned Package Deleted',
  bannerTitleProviderRequired: 'AI Provider Required — Reassign to Continue',
  bannerDescAccountRemoved:
    'The AI account or package previously assigned to this project has been removed. Assign another active provider account to continue from where you left off.',
  bannerDescProviderRequired:
    'This project cannot access its previously assigned AI provider or model right now. Choose an active compatible account below to resume safely.',
  bannerDescInterrupted:
    'A pending AI task was interrupted when the provider became unavailable. Reassign the project to retry only the remaining work.',
  bannerPreservedNote:
    'Your completed stages, progress, quality score, token records, and billing history are strictly preserved.',
  originalConfigLabel: 'Previous assignment',
  progressPreservedLabel: 'Preserved progress',
  changeProviderAction: 'Change AI Provider',
  confirmReassignAction: 'Confirm & Resume Project',
  retryInterruptedAction: 'Reassign & Retry Remaining Work',
  selectTargetAccountLabel: 'Select an available account:',
  selectModelLabel: 'Select a compatible model:',
  noCompatibleAccountNote:
    'No active replacement account is available yet. Purchase or activate a package in the Provider Store, then return here to resume.',
  openProviderStoreAction: 'Open Provider Store',
  cancelLabel: 'Cancel',
  cancelProjectAction: 'Cancel Project',
  cancelProjectConfirmTitle: 'Cancel Active Project?',
  cancelProjectConfirmBody:
    'Cancelling this project stops remaining work. Your past token usage and financial ledger history remain preserved.',
  cancelProjectConfirmYes: 'Confirm Cancel',
  deleteModalNotePreserved:
    'Deleting this package will never delete active projects, completed progress, or financial history.',
  deleteModalHintReassign:
    'Affected projects will pause safely in "AI Provider Required" state so you can reassign them via Change AI Provider.',
  reasonCreditLow: 'Insufficient API credit balance',
  reasonQuotaEmpty: 'No remaining quota available',
  reasonCapReached: 'Monthly spending cap reached',
  reasonOverloaded: 'Provider temporarily overloaded',
  reasonConcurrencyFull: 'All concurrent slots are busy',
  reasonInactive: 'Plan or account is inactive',
  reasonIncompatibleModel: 'Selected model is not supported',
  reasonDemoLocked: 'Unavailable in Demo Edition',
  toastReassignedTitle: 'AI Provider Updated',
  toastReassignedDetail: 'Project "{title}" was reassigned to {account} and resumed from its checkpoint.',
  toastCancelledTitle: 'Project Cancelled',
  toastCancelledDetail: 'Project "{title}" was cancelled. Historical usage and billing records were preserved.',
  toastAutoResumePausedTitle: 'AI Provider Action Required',
  toastAutoResumePausedDetail: 'Automatic resume stopped for "{title}" because the account could not complete the next step. Please switch provider or add resources.',
};

const VI_VN: ProviderRecoveryCopy = {
  statusProviderRequired: 'Cần Nhà cung cấp AI',
  statusAccountRemoved: 'Tài khoản đã xóa',
  statusProviderUnavailable: 'Nhà cung cấp không khả dụng',
  statusSubscriptionExpired: 'Gói đã hết hạn',
  statusModelUnavailable: 'Model không khả dụng',
  statusQuotaExhausted: 'Hết hạn mức',
  statusBudgetExhausted: 'Hết số dư API',
  statusRateLimited: 'Chạm giới hạn tốc độ',
  statusInterruptedTask: 'Tác vụ AI bị gián đoạn',
  statusReadyToResume: 'Sẵn sàng tiếp tục',
  bannerTitleAccountRemoved: 'Cần Nhà cung cấp AI — Gói đã bị xóa',
  bannerTitleProviderRequired: 'Cần Nhà cung cấp AI — Hãy chọn lại để tiếp tục',
  bannerDescAccountRemoved:
    'Tài khoản hoặc gói AI gắn với dự án này đã bị gỡ. Hãy chọn một tài khoản khác đang hoạt động để tiếp tục từ tiến độ hiện tại.',
  bannerDescProviderRequired:
    'Dự án hiện không thể truy cập nhà cung cấp hoặc model đã gán trước đó. Vui lòng chọn một tài khoản tương thích bên dưới để tiếp tục an toàn.',
  bannerDescInterrupted:
    'Một tác vụ AI đang chờ đã bị gián đoạn khi mất kết nối nhà cung cấp. Đổi nhà cung cấp để chỉ chạy lại phần việc còn lại.',
  bannerPreservedNote:
    'Toàn bộ giai đoạn đã hoàn tất, tiến độ, điểm chất lượng, lịch sử token và chi phí đều được bảo toàn nguyên vẹn.',
  originalConfigLabel: 'Cấu hình trước đó',
  progressPreservedLabel: 'Tiến độ đã lưu',
  changeProviderAction: 'Đổi Nhà cung cấp AI',
  confirmReassignAction: 'Xác nhận & Tiếp tục Dự án',
  retryInterruptedAction: 'Đổi & Chạy lại phần còn lại',
  selectTargetAccountLabel: 'Chọn tài khoản đang khả dụng:',
  selectModelLabel: 'Chọn model tương thích:',
  noCompatibleAccountNote:
    'Chưa có tài khoản thay thế đang hoạt động. Hãy mua hoặc kích hoạt một gói mới ở Cửa hàng Nhà cung cấp rồi quay lại tiếp tục dự án.',
  openProviderStoreAction: 'Mở Cửa hàng Nhà cung cấp',
  cancelLabel: 'Hủy',
  cancelProjectAction: 'Hủy dự án',
  cancelProjectConfirmTitle: 'Xác nhận hủy dự án?',
  cancelProjectConfirmBody:
    'Hủy dự án sẽ dừng phần công việc còn lại. Lịch sử sử dụng token và sổ cái tài chính vẫn được giữ nguyên.',
  cancelProjectConfirmYes: 'Xác nhận hủy',
  deleteModalNotePreserved:
    'Xóa gói này sẽ không bao giờ xóa dự án đang chạy, tiến độ đã hoàn thành hay lịch sử tài chính.',
  deleteModalHintReassign:
    'Các dự án phụ thuộc sẽ tạm dừng an toàn ở trạng thái "Cần Nhà cung cấp AI" để bạn gán lại bằng nút Đổi Nhà cung cấp AI.',
  reasonCreditLow: 'Không đủ số dư credit API',
  reasonQuotaEmpty: 'Không còn hạn mức khả dụng',
  reasonCapReached: 'Đã chạm trần chi tiêu tháng',
  reasonOverloaded: 'Nhà cung cấp đang quá tải tạm thời',
  reasonConcurrencyFull: 'Tất cả luồng chạy song song đã đầy',
  reasonInactive: 'Gói hoặc tài khoản không hoạt động',
  reasonIncompatibleModel: 'Model không được hỗ trợ',
  reasonDemoLocked: 'Không khả dụng trong bản Demo',
  toastReassignedTitle: 'Đã đổi Nhà cung cấp AI',
  toastReassignedDetail: 'Dự án "{title}" đã chuyển sang {account} và tiếp tục từ checkpoint.',
  toastCancelledTitle: 'Đã hủy dự án',
  toastCancelledDetail: 'Dự án "{title}" đã được hủy. Lịch sử token và chi phí vẫn được bảo toàn.',
  toastAutoResumePausedTitle: 'Cần kiểm tra Nhà cung cấp AI',
  toastAutoResumePausedDetail: 'Đã dừng tự động tiếp tục dự án "{title}" do tài khoản chưa thể xử lý bước tiếp theo. Vui lòng đổi nhà cung cấp hoặc nạp thêm tài nguyên.',
};

const ZH_CN: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: '需要 AI 服务商',
  statusAccountRemoved: '账号已删除',
  statusProviderUnavailable: '服务商不可用',
  statusSubscriptionExpired: '套餐已过期',
  statusModelUnavailable: '模型不可用',
  statusQuotaExhausted: '配额已耗尽',
  statusBudgetExhausted: 'API 余额不足',
  statusRateLimited: '已达速率限制',
  statusInterruptedTask: 'AI 任务已中断',
  statusReadyToResume: '可继续运行',
  bannerTitleAccountRemoved: '需要 AI 服务商 — 原套餐已删除',
  bannerTitleProviderRequired: '需要 AI 服务商 — 请重新分配以继续',
  changeProviderAction: '更换 AI 服务商',
  confirmReassignAction: '确认并继续项目',
  retryInterruptedAction: '重新分配并重试剩余任务',
  cancelProjectAction: '取消项目',
  cancelLabel: '取消',
};

const ZH_TW: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: '需要 AI 服務商',
  statusAccountRemoved: '帳號已刪除',
  statusProviderUnavailable: '服務商不可用',
  statusSubscriptionExpired: '方案已過期',
  statusModelUnavailable: '模型不可用',
  statusQuotaExhausted: '配額已耗盡',
  statusBudgetExhausted: 'API 餘額不足',
  statusRateLimited: '已達速率限制',
  statusInterruptedTask: 'AI 任務已中斷',
  statusReadyToResume: '可繼續執行',
  bannerTitleAccountRemoved: '需要 AI 服務商 — 原方案已刪除',
  bannerTitleProviderRequired: '需要 AI 服務商 — 請重新指派以繼續',
  changeProviderAction: '更換 AI 服務商',
  confirmReassignAction: '確認並繼續專案',
  retryInterruptedAction: '重新指派並重試剩餘工作',
  cancelProjectAction: '取消專案',
  cancelLabel: '取消',
};

const JA_JP: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'AIプロバイダーが必要',
  statusAccountRemoved: 'アカウント削除済み',
  statusProviderUnavailable: 'プロバイダー利用不可',
  statusSubscriptionExpired: 'プラン期限切れ',
  statusModelUnavailable: 'モデル利用不可',
  statusQuotaExhausted: 'クォータ上限',
  statusBudgetExhausted: 'API残高不足',
  statusRateLimited: 'レート制限中',
  statusInterruptedTask: 'AI処理が中断',
  statusReadyToResume: '再開可能',
  bannerTitleAccountRemoved: 'AIプロバイダーが必要 — 割り当てプランが削除されました',
  bannerTitleProviderRequired: 'AIプロバイダーが必要 — 再割り当てして続行',
  changeProviderAction: 'AIプロバイダーを変更',
  confirmReassignAction: '確定してプロジェクトを再開',
  retryInterruptedAction: '再割り当てして残りを再試行',
  cancelProjectAction: 'プロジェクトを中止',
  cancelLabel: 'キャンセル',
};

const KO_KR: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'AI 공급자 필요',
  statusAccountRemoved: '계정 삭제됨',
  statusProviderUnavailable: '공급자 사용 불가',
  statusSubscriptionExpired: '요금제 만료됨',
  statusModelUnavailable: '모델 사용 불가',
  statusQuotaExhausted: '할당량 소진',
  statusBudgetExhausted: 'API 잔액 부족',
  statusRateLimited: '속도 제한됨',
  statusInterruptedTask: 'AI 작업 중단됨',
  statusReadyToResume: '재개 준비 완료',
  bannerTitleAccountRemoved: 'AI 공급자 필요 — 할당된 패키지가 삭제되었습니다',
  bannerTitleProviderRequired: 'AI 공급자 필요 — 계속하려면 다시 지정하세요',
  changeProviderAction: 'AI 공급자 변경',
  confirmReassignAction: '확인 및 프로젝트 재개',
  retryInterruptedAction: '재지정 및 남은 작업 재시도',
  cancelProjectAction: '프로젝트 취소',
  cancelLabel: '취소',
};

const ES_ES: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'Proveedor de IA requerido',
  statusAccountRemoved: 'Cuenta eliminada',
  statusProviderUnavailable: 'Proveedor no disponible',
  statusSubscriptionExpired: 'Plan caducado',
  statusModelUnavailable: 'Modelo no disponible',
  statusQuotaExhausted: 'Cuota agotada',
  statusBudgetExhausted: 'Saldo de API insuficiente',
  statusRateLimited: 'Límite de tasa alcanzado',
  statusInterruptedTask: 'Operación de IA interrumpida',
  statusReadyToResume: 'Listo para reanudar',
  bannerTitleAccountRemoved: 'Proveedor de IA requerido — Paquete eliminado',
  bannerTitleProviderRequired: 'Proveedor de IA requerido — Reasigna para continuar',
  changeProviderAction: 'Cambiar proveedor de IA',
  confirmReassignAction: 'Confirmar y reanudar proyecto',
  retryInterruptedAction: 'Reasignar y reintentar',
  cancelProjectAction: 'Cancelar proyecto',
  cancelLabel: 'Cancelar',
};

const PT_BR: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'Provedor de IA necessário',
  statusAccountRemoved: 'Conta removida',
  statusProviderUnavailable: 'Provedor indisponível',
  statusSubscriptionExpired: 'Plano expirado',
  statusModelUnavailable: 'Modelo indisponível',
  statusQuotaExhausted: 'Cota esgotada',
  statusBudgetExhausted: 'Saldo de API insuficiente',
  statusRateLimited: 'Limite de taxa atingido',
  statusInterruptedTask: 'Operação de IA interrompida',
  statusReadyToResume: 'Pronto para retomar',
  bannerTitleAccountRemoved: 'Provedor de IA necessário — Pacote removido',
  bannerTitleProviderRequired: 'Provedor de IA necessário — Reatribua para continuar',
  changeProviderAction: 'Alterar provedor de IA',
  confirmReassignAction: 'Confirmar e retomar projeto',
  retryInterruptedAction: 'Reatribuir e tentar novamente',
  cancelProjectAction: 'Cancelar projeto',
  cancelLabel: 'Cancelar',
};

const DE_DE: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'KI-Anbieter erforderlich',
  statusAccountRemoved: 'Konto gelöscht',
  statusProviderUnavailable: 'Anbieter nicht verfügbar',
  statusSubscriptionExpired: 'Tarif abgelaufen',
  statusModelUnavailable: 'Modell nicht verfügbar',
  statusQuotaExhausted: 'Kontingent erschöpft',
  statusBudgetExhausted: 'API-Guthaben unzureichend',
  statusRateLimited: 'Ratenlimit erreicht',
  statusInterruptedTask: 'KI-Vorgang unterbrochen',
  statusReadyToResume: 'Bereit zum Fortsetzen',
  bannerTitleAccountRemoved: 'KI-Anbieter erforderlich — Paket entfernt',
  bannerTitleProviderRequired: 'KI-Anbieter erforderlich — Neu zuweisen zum Fortsetzen',
  changeProviderAction: 'KI-Anbieter wechseln',
  confirmReassignAction: 'Bestätigen & Projekt fortsetzen',
  retryInterruptedAction: 'Neu zuweisen & wiederholen',
  cancelProjectAction: 'Projekt abbrechen',
  cancelLabel: 'Abbrechen',
};

const FR_FR: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'Fournisseur IA requis',
  statusAccountRemoved: 'Compte supprimé',
  statusProviderUnavailable: 'Fournisseur indisponible',
  statusSubscriptionExpired: 'Forfait expiré',
  statusModelUnavailable: 'Modèle indisponible',
  statusQuotaExhausted: 'Quota épuisé',
  statusBudgetExhausted: 'Solde API insuffisant',
  statusRateLimited: 'Limite de débit atteinte',
  statusInterruptedTask: 'Opération IA interrompue',
  statusReadyToResume: 'Prêt à reprendre',
  bannerTitleAccountRemoved: 'Fournisseur IA requis — Forfait supprimé',
  bannerTitleProviderRequired: 'Fournisseur IA requis — Réassignez pour continuer',
  changeProviderAction: 'Changer de fournisseur IA',
  confirmReassignAction: 'Confirmer et reprendre le projet',
  retryInterruptedAction: 'Réassigner et réessayer',
  cancelProjectAction: 'Annuler le projet',
  cancelLabel: 'Annuler',
};

const RU_RU: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'Требуется провайдер ИИ',
  statusAccountRemoved: 'Аккаунт удалён',
  statusProviderUnavailable: 'Провайдер недоступен',
  statusSubscriptionExpired: 'Подписка истекла',
  statusModelUnavailable: 'Модель недоступна',
  statusQuotaExhausted: 'Лимит исчерпан',
  statusBudgetExhausted: 'Недостаточно средств API',
  statusRateLimited: 'Превышен лимит запросов',
  statusInterruptedTask: 'Операция ИИ прервана',
  statusReadyToResume: 'Готово к продолжению',
  bannerTitleAccountRemoved: 'Требуется провайдер ИИ — Пакет удалён',
  bannerTitleProviderRequired: 'Требуется провайдер ИИ — Переназначьте для продолжения',
  changeProviderAction: 'Сменить провайдера ИИ',
  confirmReassignAction: 'Подтвердить и продолжить',
  retryInterruptedAction: 'Переназначить и повторить',
  cancelProjectAction: 'Отменить проект',
  cancelLabel: 'Отмена',
};

const PL_PL: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'Wymagany dostawca AI',
  statusAccountRemoved: 'Konto usunięte',
  statusProviderUnavailable: 'Dostawca niedostępny',
  statusSubscriptionExpired: 'Plan wygasł',
  statusModelUnavailable: 'Model niedostępny',
  statusQuotaExhausted: 'Limit wyczerpany',
  statusBudgetExhausted: 'Niewystarczające saldo API',
  statusRateLimited: 'Limit zapytań',
  statusInterruptedTask: 'Operacja AI przerwana',
  statusReadyToResume: 'Gotowy do wznowienia',
  bannerTitleAccountRemoved: 'Wymagany dostawca AI — Pakiet został usunięty',
  bannerTitleProviderRequired: 'Wymagany dostawca AI — Przypisz ponownie, aby kontynuować',
  changeProviderAction: 'Zmień dostawcę AI',
  confirmReassignAction: 'Potwierdź i wznów projekt',
  retryInterruptedAction: 'Przypisz ponownie i ponów',
  cancelProjectAction: 'Anuluj projekt',
  cancelLabel: 'Anuluj',
};

const TR_TR: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'AI Sağlayıcı Gerekli',
  statusAccountRemoved: 'Hesap Silindi',
  statusProviderUnavailable: 'Sağlayıcı Kullanılamıyor',
  statusSubscriptionExpired: 'Plan Süresi Doldu',
  statusModelUnavailable: 'Model Kullanılamıyor',
  statusQuotaExhausted: 'Kota Tükendi',
  statusBudgetExhausted: 'Yetersiz API Bakiyesi',
  statusRateLimited: 'Hız Sınırına Ulaşıldı',
  statusInterruptedTask: 'AI İşlemi Kesintiye Uğradı',
  statusReadyToResume: 'Devam Etmeye Hazır',
  bannerTitleAccountRemoved: 'AI Sağlayıcı Gerekli — Atanan Paket Silindi',
  bannerTitleProviderRequired: 'AI Sağlayıcı Gerekli — Devam Etmek İçin Yeniden Ata',
  changeProviderAction: 'AI Sağlayıcıyı Değiştir',
  confirmReassignAction: 'Onayla ve Projeyi Sürdür',
  retryInterruptedAction: 'Yeniden Ata ve Kalan İşi Tekrarla',
  cancelProjectAction: 'Projeyi İptal Et',
  cancelLabel: 'İptal',
};

const TH_TH: ProviderRecoveryCopy = {
  ...EN_US,
  statusProviderRequired: 'ต้องเลือกผู้ให้บริการ AI',
  statusAccountRemoved: 'บัญชีถูกลบแล้ว',
  statusProviderUnavailable: 'ผู้ให้บริการไม่พร้อมใช้งาน',
  statusSubscriptionExpired: 'แพ็กเกจหมดอายุ',
  statusModelUnavailable: 'โมเดลไม่พร้อมใช้งาน',
  statusQuotaExhausted: 'โควตาหมดแล้ว',
  statusBudgetExhausted: 'ยอดเงิน API ไม่เพียงพอ',
  statusRateLimited: 'ถึงขีดจำกัดความเร็ว',
  statusInterruptedTask: 'งาน AI ถูกขัดจังหวะ',
  statusReadyToResume: 'พร้อมดำเนินการต่อ',
  bannerTitleAccountRemoved: 'ต้องเลือกผู้ให้บริการ AI — แพ็กเกจเดิมถูกลบแล้ว',
  bannerTitleProviderRequired: 'ต้องเลือกผู้ให้บริการ AI — กำหนดใหม่เพื่อทำต่อ',
  changeProviderAction: 'เปลี่ยนผู้ให้บริการ AI',
  confirmReassignAction: 'ยืนยันและทำโปรเจกต์ต่อ',
  retryInterruptedAction: 'กำหนดใหม่และลองงานที่เหลืออีกครั้ง',
  cancelProjectAction: 'ยกเลิกโปรเจกต์',
  cancelLabel: 'ยกเลิก',
};

const COPY_BY_LOCALE: Record<SupportedLocale, ProviderRecoveryCopy> = {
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

export function getProviderRecoveryCopy(locale?: Locale): ProviderRecoveryCopy {
  return COPY_BY_LOCALE[normalizeLocale(locale, 'vi-VN')] ?? EN_US;
}
