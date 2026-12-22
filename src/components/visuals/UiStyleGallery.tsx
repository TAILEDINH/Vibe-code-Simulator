import { isVietnameseLocale } from '../../i18n/locales';
import { useState } from 'react';
import { Locale } from '../../i18n/types';

export function UiHierarchyComparisonSvg({ locale }: { locale: Locale }) {
  const isVi = isVietnameseLocale(locale);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg
        viewBox="0 0 640 240"
        width="100%"
        role="img"
        aria-label={isVi ? 'So sánh Bố cục Tốt và Bố cục Kém' : 'Good vs Poor UI Hierarchy Comparison'}
        style={{ borderRadius: 12, border: '1px solid #d7e2ec', background: '#f8fafc' }}
      >
        {/* Left: Poor Hierarchy */}
        <g transform="translate(12, 12)">
          <rect width="296" height="216" rx="10" fill="#fff5f5" stroke="#ef4444" strokeWidth="1.5" />
          <rect x="0" y="0" width="296" height="28" rx="10" fill="#fee2e2" />
          <text x="12" y="18" fontSize="11.5" fontWeight="800" fill="#b91c1c">
            {isVi ? 'XẤU: Rối mắt & Thiếu phân cấp' : 'POOR: Cluttered & Flat Hierarchy'}
          </text>
          {/* Crowded text & tiny equal buttons */}
          <rect x="10" y="38" width="66" height="18" rx="3" fill="#fca5a5" />
          <rect x="80" y="38" width="66" height="18" rx="3" fill="#fca5a5" />
          <rect x="150" y="38" width="66" height="18" rx="3" fill="#fca5a5" />
          <rect x="220" y="38" width="66" height="18" rx="3" fill="#fca5a5" />
          <text x="14" y="51" fontSize="8.5" fontWeight="700" fill="#7f1d1d">BTN A</text>
          <text x="84" y="51" fontSize="8.5" fontWeight="700" fill="#7f1d1d">BTN B</text>
          <text x="154" y="51" fontSize="8.5" fontWeight="700" fill="#7f1d1d">BTN C</text>
          <text x="224" y="51" fontSize="8.5" fontWeight="700" fill="#7f1d1d">BTN D</text>

          <rect x="10" y="64" width="276" height="16" rx="2" fill="#e5e7eb" />
          <rect x="10" y="84" width="276" height="14" rx="2" fill="#d1d5db" />
          <rect x="10" y="102" width="276" height="14" rx="2" fill="#e5e7eb" />
          <rect x="10" y="120" width="276" height="14" rx="2" fill="#d1d5db" />
          <rect x="10" y="138" width="276" height="14" rx="2" fill="#e5e7eb" />
          <rect x="10" y="156" width="134" height="22" rx="3" fill="#9ca3af" />
          <rect x="152" y="156" width="134" height="22" rx="3" fill="#9ca3af" />
          <text x="16" y="198" fontSize="9.5" fill="#991b1b">
            {isVi
              ? 'Không khoảng thở • Mọi nút giống nhau • Khó thấy CTA'
              : 'Zero whitespace • Identical buttons • Unclear primary CTA'}
          </text>
        </g>

        {/* Right: Good Hierarchy */}
        <g transform="translate(332, 12)">
          <rect width="296" height="216" rx="10" fill="#f0fdfa" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="0" y="0" width="296" height="28" rx="10" fill="#ccfbf1" />
          <text x="12" y="18" fontSize="11.5" fontWeight="800" fill="#0f766e">
            {isVi ? 'TỐT: Phân cấp rõ & Khoảng thở' : 'GOOD: Clear Focal CTA & Spacing'}
          </text>
          {/* Big clear heading + subtle subtitle + generous whitespace + crisp cards */}
          <rect x="16" y="42" width="170" height="14" rx="4" fill="#0f172a" />
          <rect x="16" y="62" width="220" height="8" rx="3" fill="#64748b" />
          {/* Primary metric card */}
          <rect x="16" y="84" width="126" height="58" rx="8" fill="#ffffff" stroke="#99f6e4" />
          <rect x="26" y="96" width="60" height="8" rx="3" fill="#64748b" />
          <rect x="26" y="112" width="84" height="16" rx="4" fill="#0d9488" />
          {/* Secondary card */}
          <rect x="154" y="84" width="126" height="58" rx="8" fill="#ffffff" stroke="#cbd5e1" />
          <rect x="164" y="96" width="60" height="8" rx="3" fill="#64748b" />
          <rect x="164" y="112" width="70" height="14" rx="4" fill="#334155" />
          {/* Clear single primary CTA + quiet secondary */}
          <rect x="16" y="156" width="146" height="26" rx="7" fill="#0d9488" />
          <text x="48" y="173" fontSize="10" fontWeight="800" fill="#ffffff">
            {isVi ? 'HÀNH ĐỘNG CHÍNH' : 'PRIMARY ACTION'}
          </text>
          <rect x="172" y="156" width="108" height="26" rx="7" fill="#ffffff" stroke="#94a3b8" />
          <text x="195" y="173" fontSize="10" fontWeight="700" fill="#475569">
            {isVi ? 'Phụ / Hủy' : 'Secondary'}
          </text>
          <text x="16" y="200" fontSize="9.5" fill="#115e59">
            {isVi
              ? 'Thang cỡ chữ 3 bậc • Tương phản cao • 1 CTA nổi bật'
              : '3-tier type scale • Clean alignment • 1 dominant CTA'}
          </text>
        </g>
      </svg>
    </div>
  );
}

interface UiStyleSpecimen {
  id: string;
  nameVi: string;
  nameEn: string;
  traitsVi: string;
  traitsEn: string;
  bestForVi: string;
  bestForEn: string;
  palette: [string, string, string, string];
  bg: string;
  accent: string;
  radius: number;
  border: string;
  dark?: boolean;
}

const UI_STYLE_SPECIMENS: UiStyleSpecimen[] = [
  {
    id: 'minimalist_clean',
    nameVi: '1. Tối giản Sạch (Minimalist Clean)',
    nameEn: '1. Minimalist Clean',
    traitsVi: 'Khoảng trắng rộng, chữ rõ nét, tối đa 1 màu nhấn.',
    traitsEn: 'Generous whitespace, crisp typography, single accent color.',
    bestForVi: 'Công cụ viết lách, Tài liệu, Portfolio',
    bestForEn: 'Writing tools, Docs, Portfolio sites',
    palette: ['#ffffff', '#f8fafc', '#0f172a', '#2563eb'],
    bg: '#ffffff',
    accent: '#2563eb',
    radius: 8,
    border: '1px solid #e2e8f0',
  },
  {
    id: 'modern_saas',
    nameVi: '2. SaaS Dashboard Hiện đại',
    nameEn: '2. Modern SaaS Dashboard',
    traitsVi: 'Thẻ KPI, thanh bên gọn gàng, bảng biểu & phân tầng trạng thái.',
    traitsEn: 'KPI strips, sidebar navigation, tabular density, clean badges.',
    bestForVi: 'Phần mềm B2B, CRM, AI Analytics',
    bestForEn: 'B2B SaaS, CRM, AI Analytics',
    palette: ['#f8fafc', '#ffffff', '#0f766e', '#1e293b'],
    bg: '#f8fafc',
    accent: '#0f766e',
    radius: 10,
    border: '1px solid #cbd5e1',
  },
  {
    id: 'cozy_isometric',
    nameVi: '3. Mô phỏng 2.5D Ấm áp (Cozy Sim)',
    nameEn: '3. Cozy Isometric Studio Sim',
    traitsVi: 'Nền kem/gỗ ấm, góc bo mềm, viền đậm nhẹ & badge nổi.',
    traitsEn: 'Warm cream/wood tones, friendly rounded cards, HUD badges.',
    bestForVi: 'Game quản lý, EdTech sáng tạo, Công cụ Studio',
    bestForEn: 'Management games, Creative EdTech',
    palette: ['#fbf7ef', '#f3ead9', '#0d9488', '#d97706'],
    bg: '#fbf7ef',
    accent: '#d97706',
    radius: 14,
    border: '1.5px solid #d6c7b2',
  },
  {
    id: 'editorial_mag',
    nameVi: '4. Tạp chí Biên tập (Editorial UI)',
    nameEn: '4. Editorial Magazine UI',
    traitsVi: 'Tiêu đề Serif lớn, đường kẻ mảnh, nhịp đọc dạng cột báo.',
    traitsEn: 'Expressive serif headlines, hairline rules, editorial columns.',
    bestForVi: 'Tin tức, Tạp chí nghiên cứu, Storytelling',
    bestForEn: 'Publications, Research essays, Brand stories',
    palette: ['#faf8f5', '#1c1917', '#b45309', '#e7e5e4'],
    bg: '#faf8f5',
    accent: '#9a3412',
    radius: 2,
    border: '1px solid #78716c',
  },
  {
    id: 'bento_grid',
    nameVi: '5. Lưới Bento (Bento Grid)',
    nameEn: '5. Bento Grid Showcase',
    traitsVi: 'Các khối mô-đun kích thước bất đối xứng xếp khít thẩm mỹ.',
    traitsEn: 'Asymmetric modular tiles highlighting features & metrics.',
    bestForVi: 'Trang ra mắt sản phẩm, Bộ công cụ AI',
    bestForEn: 'Product launch pages, Feature showcases',
    palette: ['#f1f5f9', '#ffffff', '#4f46e5', '#10b981'],
    bg: '#f1f5f9',
    accent: '#4f46e5',
    radius: 14,
    border: '1px solid #cbd5e1',
  },
  {
    id: 'glassmorphism',
    nameVi: '6. Kính mờ (Glassmorphism)',
    nameEn: '6. Glassmorphism HUD',
    traitsVi: 'Bề mặt bán trong suốt, viền sáng mảnh trên nền gradient sâu.',
    traitsEn: 'Translucent frosted layers, subtle light borders over depth.',
    bestForVi: 'Overlay trực quan, AI Copilot nổi, App sáng tạo',
    bestForEn: 'Spatial overlays, Floating AI Copilots',
    palette: ['#1e1b4b', '#312e81', '#38bdf8', '#c084fc'],
    bg: '#1e1b4b',
    accent: '#38bdf8',
    radius: 14,
    border: '1px solid rgba(255,255,255,0.28)',
    dark: true,
  },
  {
    id: 'claymorphism',
    nameVi: '7. Đất nặn 3D Mềm (Claymorphism)',
    nameEn: '7. Soft 3D Claymorphism',
    traitsVi: 'Bo tròn lớn, bóng đổ mềm bên trong, cảm giác chạm nảy mượt.',
    traitsEn: 'Pillowy corners, soft inner depth, friendly tactile cards.',
    bestForVi: 'Ứng dụng học tập, Sức khỏe, Trợ lý cá nhân',
    bestForEn: 'Learning apps, Wellness, Friendly assistants',
    palette: ['#fff1f2', '#ffe4e6', '#fb7185', '#f59e0b'],
    bg: '#fff1f2',
    accent: '#e11d48',
    radius: 18,
    border: '2px solid #fecdd3',
  },
  {
    id: 'neubrutalism',
    nameVi: '8. Tân Thô mộc (Neubrutalism)',
    nameEn: '8. Neubrutalism Bold',
    traitsVi: 'Viền đen dày 2-3px, bóng cứng không mờ, màu tương phản mạnh.',
    traitsEn: 'Thick black outlines, hard offset shadows, vivid punchy hues.',
    bestForVi: 'Sản phẩm Gen Z, Công cụ Indie cá tính, Creator Tools',
    bestForEn: 'Indie creator tools, Expressive consumer apps',
    palette: ['#fef08a', '#ffffff', '#18181b', '#ec4899'],
    bg: '#fef9c3',
    accent: '#18181b',
    radius: 4,
    border: '2.5px solid #18181b',
  },
  {
    id: 'retro_pixel',
    nameVi: '9. Retro Terminal / Pixel CRT',
    nameEn: '9. Retro Pixel & Terminal UI',
    traitsVi: 'Font monospace, viền vuông sắc cạnh, màu phosphor hoài niệm.',
    traitsEn: 'Monospace grids, sharp pixel geometry, phosphor green accents.',
    bestForVi: 'Game indie, Dev CLI Dashboard, Hệ thống giám sát',
    bestForEn: 'Indie pixel games, Dev CLI dashboards',
    palette: ['#090d0a', '#142419', '#22c55e', '#facc15'],
    bg: '#090d0a',
    accent: '#22c55e',
    radius: 0,
    border: '2px solid #22c55e',
    dark: true,
  },
  {
    id: 'dark_cyber',
    nameVi: '10. Dark Analytics Chuyên sâu',
    nameEn: '10. Dark High-Contrast Analytics',
    traitsVi: 'Nền tối giảm mỏi mắt, đường biểu đồ neon rõ trên đồ thị dày.',
    traitsEn: 'Deep slate canvas, luminous telemetry charts, crisp status lines.',
    bestForVi: 'AI Router Ops, Quan sát Hệ thống, Tài chính',
    bestForEn: 'AI Router Ops, Observability, FinTech',
    palette: ['#0b1120', '#1e293b', '#06b6d4', '#a855f7'],
    bg: '#0b1120',
    accent: '#06b6d4',
    radius: 8,
    border: '1px solid #334155',
    dark: true,
  },
  {
    id: 'mobile_card',
    nameVi: '11. Thẻ Di động Một tay (Mobile Card UI)',
    nameEn: '11. Mobile-First Thumb Card UI',
    traitsVi: 'Mục tiêu chạm ≥44px, thẻ dọc 1 cột, nút điều hướng đáy.',
    traitsEn: 'Single-column stacked cards, large touch targets, bottom nav.',
    bestForVi: 'Ứng dụng di động, Đặt lịch, Thương mại nhanh',
    bestForEn: 'Mobile apps, Quick booking, Commerce',
    palette: ['#ffffff', '#ecfeff', '#0284c7', '#16a34a'],
    bg: '#ecfeff',
    accent: '#0284c7',
    radius: 16,
    border: '1px solid #bae6fd',
  },
  {
    id: 'playful_edtech',
    nameVi: '12. Trò chơi hóa Học tập (Gamified EdTech)',
    nameEn: '12. Playful Gamified EdTech',
    traitsVi: 'Thanh XP, chuỗi streak, phản hồi trực quan & huy hiệu tiến độ.',
    traitsEn: 'XP progress tracks, milestone badges, motivating micro-feedback.',
    bestForVi: 'Học viện Tương tác, Ứng dụng kỹ năng & ngoại ngữ',
    bestForEn: 'Interactive academies, Skill & language platforms',
    palette: ['#fefce8', '#ffffff', '#16a34a', '#7c3aed'],
    bg: '#fefce8',
    accent: '#16a34a',
    radius: 14,
    border: '1.5px solid #fde047',
  },
];

export function UiStyleGallery({ locale }: { locale: Locale }) {
  const isVi = isVietnameseLocale(locale);
  const [selectedId, setSelectedId] = useState<string>(UI_STYLE_SPECIMENS[0].id);
  const selected =
    UI_STYLE_SPECIMENS.find((s) => s.id === selectedId) ?? UI_STYLE_SPECIMENS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <UiHierarchyComparisonSvg locale={locale} />

      <div
        style={{
          fontSize: 12.5,
          fontWeight: 800,
          color: 'var(--ink-primary)',
          marginTop: 2,
        }}
      >
        {isVi
          ? 'Thư viện 12 Phong cách UI/UX Thực chiến (chạm để xem chi tiết):'
          : '12 Production UI/UX Styles Reference (click any specimen):'}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
          gap: 8,
        }}
      >
        {UI_STYLE_SPECIMENS.map((st) => {
          const isSel = st.id === selected.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedId(st.id)}
              style={{
                textAlign: 'left',
                padding: 8,
                borderRadius: 10,
                background: st.bg,
                color: st.dark ? '#f8fafc' : '#0f172a',
                border: isSel ? `2.5px solid ${st.accent}` : st.border,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                boxShadow:
                  st.id === 'neubrutalism'
                    ? '3px 3px 0 #18181b'
                    : isSel
                    ? '0 4px 12px rgba(15, 23, 42, 0.14)'
                    : 'none',
              }}
            >
              {/* Mini SVG specimen preview */}
              <svg viewBox="0 0 140 54" width="100%" aria-hidden="true">
                <rect
                  x="2"
                  y="2"
                  width="136"
                  height="50"
                  rx={Math.min(10, st.radius)}
                  fill={st.dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)'}
                />
                <rect x="8" y="8" width="52" height="7" rx="3" fill={st.accent} />
                <rect
                  x="8"
                  y="19"
                  width="86"
                  height="5"
                  rx="2"
                  fill={st.dark ? '#94a3b8' : '#64748b'}
                />
                <rect
                  x="8"
                  y="30"
                  width="58"
                  height="16"
                  rx={Math.min(6, st.radius)}
                  fill={st.palette[3]}
                  opacity="0.88"
                />
                <rect
                  x="72"
                  y="30"
                  width="58"
                  height="16"
                  rx={Math.min(6, st.radius)}
                  fill={st.palette[1]}
                  stroke={st.accent}
                  strokeWidth="1"
                />
              </svg>
              <div style={{ fontSize: 11.5, fontWeight: 800, lineHeight: 1.25 }}>
                {isVi ? st.nameVi : st.nameEn}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {st.palette.map((c) => (
                  <span
                    key={c}
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 99,
                      background: c,
                      border: '1px solid rgba(15,23,42,0.2)',
                    }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Style Detail Box */}
      <div
        className="inset-panel"
        style={{
          background: '#f8fafc',
          borderLeft: `4px solid ${selected.accent}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          fontSize: 12.5,
        }}
      >
        <div style={{ fontWeight: 800, color: 'var(--ink-primary)' }}>
          {isVi ? selected.nameVi : selected.nameEn}
        </div>
        <div>
          <strong>{isVi ? 'Đặc trưng thị giác:' : 'Visual Traits:'}</strong>{' '}
          {isVi ? selected.traitsVi : selected.traitsEn}
        </div>
        <div style={{ color: 'var(--ink-secondary)' }}>
          <strong>{isVi ? 'Phù hợp nhất cho:' : 'Best suited for:'}</strong>{' '}
          {isVi ? selected.bestForVi : selected.bestForEn}
        </div>
      </div>
    </div>
  );
}
