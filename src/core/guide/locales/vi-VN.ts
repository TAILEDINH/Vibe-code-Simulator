import { GUIDE_TOPICS } from '../guideCatalog';
import { GUIDED_WALKTHROUGHS } from '../walkthroughs';
import type {
  GuideLocaleBundle,
  GuideTopicId,
  LocalizedGuideTopicContent,
  LocalizedWalkthroughContent,
  LocalizedWalkthroughStepContent,
  WalkthroughId,
} from '../types';

const VI_TOPICS = GUIDE_TOPICS.reduce((acc, topic) => {
  acc[topic.id] = {
    category: topic.categoryVi,
    title: topic.titleVi,
    summary: topic.summaryVi,
    whatItDoes: topic.whatItDoesVi,
    whyItMatters: topic.whyItMattersVi,
    steps: topic.stepsVi,
    rules: topic.rulesVi,
    mistakes: topic.mistakesVi,
  };
  return acc;
}, {} as Record<GuideTopicId, LocalizedGuideTopicContent>);

const VI_WALKTHROUGHS = GUIDED_WALKTHROUGHS.reduce((acc, wt) => {
  const steps = wt.steps.reduce((stepAcc, step) => {
    stepAcc[step.id] = {
      title: step.titleVi,
      instruction: step.instructionVi,
      ...(step.tipVi ? { tip: step.tipVi } : {}),
    };
    return stepAcc;
  }, {} as Record<string, LocalizedWalkthroughStepContent>);
  acc[wt.id] = {
    title: wt.titleVi,
    steps,
  };
  return acc;
}, {} as Record<WalkthroughId, LocalizedWalkthroughContent>);

export const GUIDE_VI_VN: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Trung tâm Hướng dẫn',
    headerTitle: 'Trung tâm Hướng dẫn & Cầm tay chỉ việc',
    headerSubtitle: '{topics} chủ đề vận hành studio · {completed}/{total} hướng dẫn trực tiếp đã hoàn thành',
    closeBtn: 'Đóng',
    searchPlaceholder: 'Tìm chủ đề, token, studio...',
    emptySearch: 'Không tìm thấy chủ đề phù hợp.',
    walkthroughCompletedTooltip: 'Đã hoàn thành hướng dẫn trực tiếp',
    walkthroughAvailableTooltip: 'Có chế độ Cầm tay chỉ việc',
    startWalkthrough: 'Bắt đầu Cầm tay chỉ việc',
    replayWalkthrough: 'Chạy lại Cầm tay chỉ việc',
    watchConceptVideo: 'Xem Video Minh họa',
    whatItDoesHeading: 'Hệ thống này làm gì?',
    whyItMattersHeading: 'Vì sao quan trọng?',
    stepsHeading: 'Quy trình từng bước',
    rulesHeading: 'Quy tắc cốt lõi',
    mistakesHeading: 'Lỗi thường gặp cần tránh',
    relatedTopicsHeading: 'Chủ đề liên quan',
    walkthroughBadge: 'Hướng dẫn Trực tiếp · Bước {step}/{total}',
    walkthroughExitTooltip: 'Thoát hướng dẫn (Esc)',
    walkthroughOpenTargetPanel: 'Mở đúng bảng mục tiêu',
    walkthroughBack: 'Trước',
    walkthroughNext: 'Tiếp theo',
    walkthroughFinish: 'Hoàn tất',
    hintGuideBtn: 'Chi tiết',
    hintDismissTooltip: 'Ẩn mẹo này',
    windowGuideBtn: 'Hướng dẫn',
    windowGuideTooltip: 'Mở Hướng dẫn chi tiết cho mục này',
    objectiveLabel: 'Mục tiêu',
    objectiveOpenGuideAria: 'Xem hướng dẫn mục tiêu',
    glossaryExplainerBadge: 'Video Giải thích 16:9',
    glossaryTakeawaysHeading: 'Ứng dụng Thực tế trong Studio',
  },
  windowHints: {
    work: 'Nhận ca làm để tích vốn khởi đầu, sau đó chuyển sang xây sản phẩm AI có doanh thu định kỳ.',
    development: 'Chọn phạm vi dự án và tài khoản AI khỏe mạnh—dây chuyền tự chạy qua 10 giai đoạn kỹ thuật.',
    products: 'Xem đánh giá công khai và phàn nàn nổi bật để lên kế hoạch nâng cấp và marketing hiệu quả.',
    ai_agents: 'Quản lý hạn mức 5h, quỹ tuần, credit API và trần tháng tại đây—dự án tạm dừng sẽ tự chạy lại khi đủ hạn mức.',
    studio: 'Mở rộng Không gian Vật lý, Studio Ảo, Phần cứng và Máy chủ tương xứng với lượng người dùng.',
    academy: 'Kết hợp kinh nghiệm thực chiến với 6 phòng lab tương tác và 15 video thuật ngữ minh họa.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Hoàn thành Demo — Đã phát hành 2/2 Sản phẩm',
    demoCompleteDetail: 'Bạn đã xây dựng và phát hành 2 sản phẩm phần mềm! Xem lại báo cáo hoặc Wishlist Bản Đầy Đủ trên Steam.',
    demoCompleteCta: 'Xem Sản phẩm & Báo cáo',
    activeProduct1Title: 'Phát triển Sản phẩm #1: {title}',
    activeProduct2Title: 'Phát triển & ra mắt Sản phẩm #2: {title}',
    activeProductDetail: 'Điều phối lập kế hoạch, UI/UX, lập trình, sửa lỗi QA và nghiệm thu để phát hành sản phẩm.',
    activeProductCta: 'Mở Dự án Đang chạy',
    firstProductTitle: 'Tạo & phát hành Website hoặc App Di động đầu tiên',
    firstProductDetail: 'Chọn ý tưởng Website hoặc App Di động, chọn tài khoản và mô hình AI để bắt đầu Sản phẩm #1.',
    firstProductCta: 'Mở Ý tưởng Sản phẩm',
    academyLessonDetail: 'Hoàn thành 1 bài học tinh tuyển trong Học viện để nâng kỹ năng trước khi làm Sản phẩm #2.',
    secondProductTitle: 'Xây dựng & phát hành Website hoặc App Di động thứ hai',
    secondProductDetail: 'Áp dụng kinh nghiệm từ Sản phẩm #1 để xây dựng và ra mắt sản phẩm thứ hai, hoàn thành bản Demo.',
  },
  academyNav: {
    tabHub: 'Trung tâm 5 Học viện',
    tabSkills: 'Hồ sơ Kỹ năng Thực tế',
    tabLabs: 'Phòng Thí nghiệm Tương tác (6)',
    tabGlossary: 'Thư viện Video Minh họa ({count})',
    lessonsCompleted: 'Bài học Hoàn thành',
    openPracticalAcademies: 'Vào 5 Học viện Thực hành',
  },
  topics: VI_TOPICS,
  walkthroughs: VI_WALKTHROUGHS,
};
