import { UpgradeId } from '../types/game';

export type UpgradeProgressionFamily =
  | 'workstation'
  | 'wellness_learning'
  | 'qa_testing'
  | 'ai_research'
  | 'network_cloud'
  | 'studio_department';

export interface UpgradeVisualAssetMeta {
  id: UpgradeId;
  imagePath: string;
  tierLevel: 1 | 2 | 3 | 4;
  progressionFamily: UpgradeProgressionFamily;
  footprintTiles: { w: number; h: number };
  realWorldReference: string;
  altVi: string;
  altEn: string;
  accentHex: string;
}

/**
 * Centralized registry mapping all 16 Workshop & Factory upgrades to their
 * research-based 2.5D isometric PNG artwork under /public/assets/upgrades/.
 */
export const UPGRADE_VISUAL_ASSETS: Record<UpgradeId, UpgradeVisualAssetMeta> = {
  dual_monitors: {
    id: 'dual_monitors',
    imagePath: '/assets/upgrades/dual_monitors.png',
    tierLevel: 1,
    progressionFamily: 'workstation',
    footprintTiles: { w: 2, h: 1 },
    realWorldReference: 'Electric sit-stand oak desk with 32" landscape + 27" portrait monitors on gas-spring arm',
    altVi: 'Bàn làm việc nâng hạ với hai màn hình ngang và dọc cùng ghế công thái học',
    altEn: 'Sit-stand oak developer desk with dual landscape and portrait monitors on articulated arm',
    accentHex: '#38bdf8',
  },
  learning_corner: {
    id: 'learning_corner',
    imagePath: '/assets/upgrades/learning_corner.png',
    tierLevel: 1,
    progressionFamily: 'wellness_learning',
    footprintTiles: { w: 2, h: 1 },
    realWorldReference: 'Breville-style stainless espresso station, burr grinder, oak bookshelf & reading armchair',
    altVi: 'Quầy pha Espresso bằng thép không gỉ cạnh kệ sách gỗ sồi và ghế đọc sách',
    altEn: 'Stainless espresso bar credenza beside an oak technical bookshelf and reading armchair',
    accentHex: '#f59e0b',
  },
  qa_sandbox: {
    id: 'qa_sandbox',
    imagePath: '/assets/upgrades/qa_sandbox.png',
    tierLevel: 1,
    progressionFamily: 'qa_testing',
    footprintTiles: { w: 2, h: 1 },
    realWorldReference: 'Steel lab bench with angled aluminum multi-phone/tablet QA rig, USB-C hub & test laptop',
    altVi: 'Bàn kiểm thử QA với giá đỡ nhiều điện thoại, máy tính bảng, hub USB-C và laptop kiểm thử',
    altEn: 'Mobile QA workbench with multi-device aluminum stand, USB-C debugging hub and test laptop',
    accentHex: '#2dd4bf',
  },
  prompt_playbook: {
    id: 'prompt_playbook',
    imagePath: '/assets/upgrades/prompt_playbook.png',
    tierLevel: 1,
    progressionFamily: 'ai_research',
    footprintTiles: { w: 1, h: 1 },
    realWorldReference: 'Walnut technical documentation console with ring-bound manual cradle, binders & e-ink tablet',
    altVi: 'Bàn tài liệu kỹ thuật gỗ óc chó với sổ tay Prompt mở sẵn, bìa lưu trữ và máy đọc e-ink',
    altEn: 'Walnut reference console with open ring-bound engineering playbook, archival binders and e-ink tablet',
    accentHex: '#fbbf24',
  },
  cloud_autoscaler: {
    id: 'cloud_autoscaler',
    imagePath: '/assets/upgrades/cloud_autoscaler.png',
    tierLevel: 1,
    progressionFamily: 'network_cloud',
    footprintTiles: { w: 1, h: 1 },
    realWorldReference: '42U perforated-mesh enterprise server cabinet (Dell PowerEdge style) with stacked blade nodes',
    altVi: 'Tủ server 42U lưới tản nhiệt với các khay máy chủ phiến và bó cáp quản lý bên hông',
    altEn: '42U enterprise perforated-mesh server cabinet housing stacked 2U blade nodes and side cable tray',
    accentHex: '#14b8a6',
  },
  micro_studio: {
    id: 'micro_studio',
    imagePath: '/assets/upgrades/micro_studio.png',
    tierLevel: 2,
    progressionFamily: 'studio_department',
    footprintTiles: { w: 3, h: 3 },
    realWorldReference: 'Boutique startup micro-studio cutaway with glass partition, two workstations & client lounge',
    altVi: 'Mặt cắt không gian xưởng phát triển nhỏ với vách kính, khu làm việc và sofa tiếp khách',
    altEn: 'Architectural isometric cutaway of a modern micro-studio office with glass partition and client lounge',
    accentHex: '#10b981',
  },
  ergonomic_workstation: {
    id: 'ergonomic_workstation',
    imagePath: '/assets/upgrades/ergonomic_workstation.png',
    tierLevel: 2,
    progressionFamily: 'workstation',
    footprintTiles: { w: 2, h: 2 },
    realWorldReference: 'Curved acoustic felt command pod with 49" ultrawide + side monitors, boom mic & ergonomic chair',
    altVi: 'Buồng làm việc tiêu âm công thái học với màn hình cong siêu rộng và ghế lưới chuyên dụng',
    altEn: 'Acoustic felt ergonomic command pod with curved ultrawide triple-display array and mesh task chair',
    accentHex: '#818cf8',
  },
  fiber_gateway: {
    id: 'fiber_gateway',
    imagePath: '/assets/upgrades/fiber_gateway.png',
    tierLevel: 2,
    progressionFamily: 'network_cloud',
    footprintTiles: { w: 1, h: 1 },
    realWorldReference: 'Cisco Catalyst-style open telco rack with high-density SFP+ switches, dual fiber patch panels & UPS',
    altVi: 'Khung tủ mạng cáp quang kép với switch SFP+, khay đấu nối quang vàng-xanh và bộ lưu điện UPS',
    altEn: 'Enterprise open telco rack with high-density SFP+ switches, dual fiber patch panels and redundant UPS',
    accentHex: '#06b6d4',
  },
  design_system_suite: {
    id: 'design_system_suite',
    imagePath: '/assets/upgrades/design_system_suite.png',
    tierLevel: 2,
    progressionFamily: 'studio_department',
    footprintTiles: { w: 2, h: 1 },
    realWorldReference: 'UI/UX design lab with hooded color-calibrated reference display, pen tablet, swatches & device stands',
    altVi: 'Bàn thiết kế giao diện với màn hình chuẩn màu có nắp chắn sáng, bảng vẽ điện tử và bảng mẫu màu',
    altEn: 'UI design lab desk with hooded color-calibrated monitor, pen display tablet, color swatch fan and device cradles',
    accentHex: '#a78bfa',
  },
  ci_cd_pipeline: {
    id: 'ci_cd_pipeline',
    imagePath: '/assets/upgrades/ci_cd_pipeline.png',
    tierLevel: 2,
    progressionFamily: 'qa_testing',
    footprintTiles: { w: 1, h: 1 },
    realWorldReference: 'Half-height industrial CI/CD build runner blade appliance stack with overhead pipeline status display',
    altVi: 'Hệ thống tủ máy chủ chạy build CI/CD công nghiệp với màn hình trạng thái pipeline phía trên',
    altEn: 'Industrial half-rack CI/CD build runner appliance stack with overhead green pipeline telemetry display',
    accentHex: '#22c55e',
  },
  analytics_telemetry: {
    id: 'analytics_telemetry',
    imagePath: '/assets/upgrades/analytics_telemetry.png',
    tierLevel: 3,
    progressionFamily: 'studio_department',
    footprintTiles: { w: 2, h: 2 },
    realWorldReference: 'Curved L-shaped product analytics command desk with triple-monitor KPI & cohort display wall',
    altVi: 'Bàn phân tích dữ liệu sản phẩm hình chữ L với hệ thống 3 màn hình biểu đồ tăng trưởng',
    altEn: 'Curved executive analytics workstation with triple-monitor telemetry charts and dashboard tablet',
    accentHex: '#38bdf8',
  },
  dedicated_qa_lab: {
    id: 'dedicated_qa_lab',
    imagePath: '/assets/upgrades/dedicated_qa_lab.png',
    tierLevel: 3,
    progressionFamily: 'qa_testing',
    footprintTiles: { w: 2, h: 1 },
    realWorldReference: 'OpenSTF-style glass-fronted climate-controlled mobile device farm cabinet with 12 mounted phones & tablets',
    altVi: 'Tủ phòng lab kiểm thử đa thiết bị cửa kính chứa dàn 12 điện thoại và máy tính bảng gắn ray',
    altEn: 'Glass-fronted mobile device farm QA chamber housing twelve mounted smartphones and tablets on rails',
    accentHex: '#60a5fa',
  },
  local_inference_rack: {
    id: 'local_inference_rack',
    imagePath: '/assets/upgrades/local_inference_rack.png',
    tierLevel: 3,
    progressionFamily: 'ai_research',
    footprintTiles: { w: 1, h: 1 },
    realWorldReference: 'NVIDIA DGX-style anodized-gold 4U GPU inference & vector-indexing server rack with copper busbars',
    altVi: 'Tủ máy chủ GPU suy luận cục bộ kiểu DGX với khung lưới tổ ong vàng đồng và cáp quang tốc độ cao',
    altEn: 'DGX-class local AI GPU inference server rack with gold honeycomb grilles and copper power busbars',
    accentHex: '#f59e0b',
  },
  multi_region_mesh: {
    id: 'multi_region_mesh',
    imagePath: '/assets/upgrades/multi_region_mesh.png',
    tierLevel: 3,
    progressionFamily: 'network_cloud',
    footprintTiles: { w: 2, h: 2 },
    realWorldReference: 'Modular prefabricated multi-region edge micro-datacenter cabinets with rooftop HVAC & fiber bridges',
    altVi: 'Cụm tủ micro-datacenter Edge đa vùng với quạt điều hòa nóc và cầu dẫn cáp quang liên kết',
    altEn: 'Cluster of prefabricated modular edge micro-datacenter cabinets linked by overhead fiber conduits',
    accentHex: '#22d3ee',
  },
  ai_safety_eval_lab: {
    id: 'ai_safety_eval_lab',
    imagePath: '/assets/upgrades/ai_safety_eval_lab.png',
    tierLevel: 4,
    progressionFamily: 'ai_research',
    footprintTiles: { w: 3, h: 2 },
    realWorldReference: 'Glass-partitioned AI safety & alignment evaluation booth with isolated air-gapped rack & dual console',
    altVi: 'Phòng lab đánh giá an toàn AI có vách kính cách ly, tủ server độc lập và bàn giám sát 3 màn hình',
    altEn: 'Glass-partitioned AI safety evaluation booth with isolated test rack and triple-screen monitoring console',
    accentHex: '#fb923c',
  },
  autonomous_compute_cluster: {
    id: 'autonomous_compute_cluster',
    imagePath: '/assets/upgrades/autonomous_compute_cluster.png',
    tierLevel: 4,
    progressionFamily: 'network_cloud',
    footprintTiles: { w: 3, h: 2 },
    realWorldReference: 'NVIDIA SuperPOD-style liquid-cooled AI supercomputer aisle with chilled-water manifolds & spine switches',
    altVi: 'Hành lang siêu máy tính AI làm mát bằng chất lỏng với hai dãy tủ compute và ống dẫn nước lạnh trên cao',
    altEn: 'Liquid-cooled hyperscale AI compute aisle with dual rack rows, overhead chilled-water manifolds and spine switches',
    accentHex: '#38bdf8',
  },
};

export const ALL_UPGRADE_VISUAL_IDS = Object.keys(UPGRADE_VISUAL_ASSETS) as UpgradeId[];
