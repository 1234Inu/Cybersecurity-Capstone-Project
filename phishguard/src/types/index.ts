export type UserRole = 'admin' | 'learner';

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  department: string | null;
  user_type: 'student' | 'faculty' | 'staff' | 'employee' | null;
  batch_or_grade: string | null;
  is_active?: number;
  created_at?: string;
}

export interface QuizQuestion {
  id: number;
  question_text: string;
  options: string[];
  correct_option_index?: number;
  explanation?: string;
  answered?: boolean;
  selected_option?: number;
  is_correct?: boolean;
  answered_at?: string;
}

export type TemplateType = 'phishing' | 'non_phishing';

export interface PhishingTemplate {
  id: number;
  title: string;
  template_type: TemplateType;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  scenario: string;
  sender_name: string;
  sender_address: string;
  email_subject: string;
  email_body: string;
  has_link: number;
  has_attachment: number;
  collects_credentials: number;
  red_flags: string[];
  teachable_content: string;
  correct_action: string;
  is_active: number;
  created_at: string;
  quiz: QuizQuestion | null;
}

export type CampaignStatus = 'draft' | 'scheduled' | 'active' | 'completed' | 'cancelled';

export interface CampaignSummary {
  id: number;
  admin_id: number;
  title: string;
  description: string | null;
  template_id: number;
  template_title: string;
  template_type?: TemplateType;
  template_category: string;
  template_difficulty: 'easy' | 'medium' | 'hard';
  admin_name: string;
  audience_type: 'all' | 'department' | 'role' | 'custom_list';
  audience_filter: {
    department?: string;
    user_type?: string;
    user_ids?: number[];
  } | null;
  scheduled_at: string | null;
  deadline_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  status: CampaignStatus;
  created_at: string;
  recipient_count: number;
  delivered_count: number;
  opened_count: number;
  clicked_count: number;
  reported_count: number;
  lesson_completed_count: number;
  click_rate: number;
  report_rate: number;
  lesson_completion_rate: number;
}

export interface ComputedMetrics {
  deliveredCount: number;
  openedCount: number;
  clickedCount: number;
  reportedCount: number;
  lessonCompletedCount: number;
  quizTotalCount: number;
  quizCorrectCount: number;
  clickRate: number;
  reportRate: number;
  lessonCompletionRate: number;
  quizAccuracy: number;
  securityScore: number;
}

export interface DepartmentStat extends ComputedMetrics {
  department: string;
  totalRecipients: number;
}

export interface InboxEmail {
  recipient_id: number;
  campaign_id: number;
  campaign_title: string;
  template_type?: TemplateType;
  delivery_status: string;
  delivered_at: string | null;
  first_opened_at: string | null;
  first_clicked_at: string | null;
  reported_at: string | null;
  marked_safe_at: string | null;
  lesson_completed_at: string | null;
  current_state: 'delivered' | 'opened' | 'clicked' | 'reported' | 'lesson_completed';
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  sender_name: string;
  sender_address: string;
  email_subject: string;
  email_body: string;
  has_link: number;
  has_attachment: number;
  collects_credentials: number;
  is_unread: boolean;
  preview: string;
}

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface LearnerBadge {
  id: string;
  name: string;
  description: string;
  criteria: string;
  tier: BadgeTier;
  progressCurrent: number;
  progressTarget: number;
  progressLabel: string;
  earned: boolean;
}
