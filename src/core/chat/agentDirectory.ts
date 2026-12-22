import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import type { ChatAgentIdentity } from './chatTypes';

export const COMPANY_AGENT_DIRECTORY: Record<string, ChatAgentIdentity> = {
  agent_planner: {
    agentId: 'agent_planner',
    name: 'Mia',
    roleEn: 'Product Planner',
    roleVi: 'Hoạch định Sản phẩm',
    departmentId: 'planning',
    archetype: 'planner',
    icon: '🧭',
    accentColor: '#0284c7',
    responsibilitiesEn: ['Scope alignment', 'Roadmap priorities', 'Milestone sequencing'],
    responsibilitiesVi: ['Chốt phạm vi', 'Ưu tiên lộ trình', 'Điều phối giai đoạn'],
  },
  agent_designer: {
    agentId: 'agent_designer',
    name: 'Alex',
    roleEn: 'UI/UX Designer',
    roleVi: 'Thiết kế UI/UX',
    departmentId: 'design',
    archetype: 'designer',
    icon: '🎨',
    accentColor: '#db2777',
    responsibilitiesEn: ['Interface architecture', 'Responsive flows', 'Usability polish'],
    responsibilitiesVi: ['Kiến trúc giao diện', 'Luồng responsive', 'Tối ưu trải nghiệm'],
  },
  agent_coder: {
    agentId: 'agent_coder',
    name: 'Codey',
    roleEn: 'Lead Engineer',
    roleVi: 'Kỹ sư Phát triển',
    departmentId: 'engineering',
    archetype: 'coder',
    icon: '💻',
    accentColor: '#2563eb',
    responsibilitiesEn: ['Core implementation', 'Data integration', 'Bug resolution'],
    responsibilitiesVi: ['Xây dựng tính năng', 'Kết nối dữ liệu', 'Sửa lỗi hệ thống'],
  },
  agent_qa: {
    agentId: 'agent_qa',
    name: 'Nova',
    roleEn: 'QA Engineer',
    roleVi: 'Kiểm thử QA',
    departmentId: 'qa',
    archetype: 'qa',
    icon: '🧪',
    accentColor: '#059669',
    responsibilitiesEn: ['Regression checks', 'Responsive testing', 'Defect triage'],
    responsibilitiesVi: ['Kiểm thử hồi quy', 'Test đa màn hình', 'Phát hiện lỗi'],
  },
  agent_analyst: {
    agentId: 'agent_analyst',
    name: 'Evan',
    roleEn: 'Business Analyst',
    roleVi: 'Phân tích Kinh doanh',
    departmentId: 'operations',
    archetype: 'operations',
    icon: '📊',
    accentColor: '#4f46e5',
    responsibilitiesEn: ['Conversion funnels', 'Unit economics', 'Quota & cost audits'],
    responsibilitiesVi: ['Phễu chuyển đổi', 'Hiệu quả doanh thu', 'Tối ưu chi phí AI'],
  },
  agent_marketing: {
    agentId: 'agent_marketing',
    name: 'Riley',
    roleEn: 'Growth & Marketing Lead',
    roleVi: 'Tăng trưởng & Marketing',
    departmentId: 'marketing',
    archetype: 'marketing',
    icon: '📣',
    accentColor: '#d97706',
    responsibilitiesEn: ['Campaign execution', 'SEO & content growth', 'Audience acquisition'],
    responsibilitiesVi: ['Chiến dịch truyền thông', 'Tăng trưởng SEO', 'Thu hút người dùng'],
  },
  agent_research: {
    agentId: 'agent_research',
    name: 'Sora',
    roleEn: 'Research Specialist',
    roleVi: 'Nghiên cứu Thị trường',
    departmentId: 'research',
    archetype: 'researcher',
    icon: '🔍',
    accentColor: '#7c3aed',
    responsibilitiesEn: ['Competitor benchmarking', 'User pain analysis', 'Market validation'],
    responsibilitiesVi: ['Nghiên cứu đối thủ', 'Phân tích nhu cầu', 'Kiểm chứng thị trường'],
  },
  agent_ops: {
    agentId: 'agent_ops',
    name: 'Kai',
    roleEn: 'Operations Manager',
    roleVi: 'Quản lý Vận hành',
    departmentId: 'operations',
    archetype: 'manager',
    icon: '⚙️',
    accentColor: '#0f766e',
    responsibilitiesEn: ['Post-launch reliability', 'Autonomous team cadence', 'Budget guardrails'],
    responsibilitiesVi: ['Ổn định sau ra mắt', 'Điều phối đội vận hành', 'Kiểm soát ngân sách'],
  },
};

export const ROLE_TO_CHAT_AGENT_ID: Record<string, string> = {
  planner: 'agent_planner',
  designer: 'agent_designer',
  architect: 'agent_coder',
  coder: 'agent_coder',
  qa: 'agent_qa',
  reviewer: 'agent_qa',
  researcher: 'agent_research',
  ops_manager: 'agent_ops',
  business_analytics: 'agent_analyst',
  marketing_strategy: 'agent_marketing',
  community_distribution: 'agent_marketing',
  content_creative: 'agent_designer',
  seo_growth: 'agent_marketing',
  social_media: 'agent_marketing',
  customer_feedback: 'agent_analyst',
  product_monitoring: 'agent_ops',
};

export function getChatAgentById(agentId: string): ChatAgentIdentity {
  return COMPANY_AGENT_DIRECTORY[agentId] ?? COMPANY_AGENT_DIRECTORY.agent_planner!;
}

export function getChatAgentByRole(role: string): ChatAgentIdentity {
  const mappedId = ROLE_TO_CHAT_AGENT_ID[role] ?? 'agent_planner';
  return getChatAgentById(mappedId);
}

export function formatAgentRoleLabel(agent: ChatAgentIdentity, locale: Locale): string {
  return isVietnameseLocale(locale) ? `${agent.name} — ${agent.roleVi}` : `${agent.name} — ${agent.roleEn}`;
}

export function getBossIdentity(locale: Locale): {
  senderId: string;
  senderName: string;
  senderRole: string;
  senderDepartment: string;
  avatarIcon: string;
} {
  return {
    senderId: 'boss_founder',
    senderName: 'Founder / CEO',
    senderRole: isVietnameseLocale(locale) ? 'Nhà sáng lập & Giám đốc' : 'Founder / CEO',
    senderDepartment: 'command_center',
    avatarIcon: '👑',
  };
}
