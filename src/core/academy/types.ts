export type AcademyTrackId = 'design' | 'technical' | 'product' | 'business' | 'ai';

export type ConceptMasteryStatus =
  | 'unknown'
  | 'introduced'
  | 'practicing'
  | 'competent'
  | 'mastered';

export type QuestionKind =
  | 'single_choice'
  | 'multiple_select'
  | 'true_false'
  | 'scenario_decision'
  | 'match_concept'
  | 'order_steps'
  | 'spot_error'
  | 'compare_designs'
  | 'diagnose_bug'
  | 'business_strategy'
  | 'short_answer';

export type AcademyLevelNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type VisualDemoType =
  | 'token_splitter'
  | 'context_window'
  | 'rag_pipeline'
  | 'agent_workflow'
  | 'ui_hierarchy_compare'
  | 'responsive_breakpoints'
  | 'http_api_flow'
  | 'db_relations'
  | 'product_mvp_scope'
  | 'business_funnel_breakeven'
  | 'provider_quota_billing'
  | 'load_balancing';

export type SubtitleHighlightTone =
  | 'blue'
  | 'green'
  | 'amber'
  | 'violet'
  | 'teal'
  | 'red';

export interface DynamicSubtitleWord {
  text: string;
  startSec: number;
  endSec: number;
  highlight?: SubtitleHighlightTone;
  isKeyword?: boolean;
}

export interface DynamicSubtitleSegment {
  id: string;
  sceneId: string;
  startSec: number;
  endSec: number;
  placement: 'bottom' | 'top' | 'lower-third';
  en: {
    text: string;
    words: DynamicSubtitleWord[];
  };
  vi: {
    text: string;
    words: DynamicSubtitleWord[];
  };
}

export interface VideoSceneChapter {
  id: string;
  sceneNumber: number;
  titleEn: string;
  titleVi: string;
  startSec: number;
  endSec: number;
  learningPurposeEn: string;
  cameraStyle: string;
  keyConcepts: string[];
}

export interface VideoStoryboardManifest {
  videoId: string;
  lessonId: string;
  slug: string;
  contentVersion: number;
  aspectRatio: '16:9';
  resolution: string;
  fps: number;
  durationSec: number;
  narrationLang: 'en';
  subtitleLanguages: ('en' | 'vi')[];
  chapters: VideoSceneChapter[];
  segments: DynamicSubtitleSegment[];
  keyConceptTimestamps: { term: string; timeSec: number }[];
  references: string[];
}

export interface LessonVideoAsset {
  videoId: string;
  lessonId: string;
  mp4Path: string;
  metaPath: string;
  aspectRatio: '16:9';
  contentVersion: number;
  narrationLang: 'en';
  durationSec: number;
  titleEn: string;
  titleVi: string;
  subtitles: {
    en: string;
    vi: string;
  };
  chapters?: VideoSceneChapter[];
  posterPlate?: string;
  isDedicatedClip: boolean;
}

export interface ExternalMediaReference {
  id: string;
  titleVi: string;
  titleEn: string;
  mediaType: 'video' | 'interactive_doc' | 'guide';
  sourceUrl: string;
  creatorOrPublisher: string;
  licenseOrUsageNote: string;
  dateReviewed: string;
  durationLabel?: string;
  offlineFallbackNoteVi: string;
  offlineFallbackNoteEn: string;
}

export interface AcademyTrackMeta {
  id: AcademyTrackId;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  purposeVi: string;
  purposeEn: string;
  accentHex: string;
  surfaceTint: string;
  borderTint: string;
  badgeClass: string;
  linkedSkill: 'design' | 'technical' | 'product' | 'business' | 'ai';
  progressiveDiscoveryTree?: boolean;
}

export interface AcademyLearningPath {
  id: string;
  level: AcademyLevelNumber;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  summaryEn: string;
  linkedSkill: 'aiPrompting' | 'design' | 'technical' | 'testing' | 'business' | 'product';
}

export interface AcademyAnswerOption {
  id: string;
  labelVi: string;
  labelEn: string;
  distractorExplanationVi?: string;
  distractorExplanationEn?: string;
}

export interface MatchConceptPair {
  leftId: string;
  leftVi: string;
  leftEn: string;
  rightId: string;
  rightVi: string;
  rightEn: string;
}

export interface AcademyLesson {
  id: string;
  academyId: AcademyTrackId;
  moduleNumber: AcademyLevelNumber;
  pathId: string;
  level: AcademyLevelNumber;
  conceptId: string;
  linkedSkill: 'aiPrompting' | 'design' | 'technical' | 'testing' | 'business' | 'product';
  titleVi: string;
  titleEn: string;
  learningObjectivesVi: string[];
  learningObjectivesEn: string[];
  /** Step 1: Familiar problem the learner already recognizes before jargon is introduced */
  familiarProblemVi: string;
  familiarProblemEn: string;
  /** Clearly marked analogy (kept distinct from formal technical mechanism) */
  analogyVi?: string;
  analogyEn?: string;
  /** Formal accurate technical mechanism */
  formalMechanismVi: string;
  formalMechanismEn: string;
  visualType:
    | 'llm_core'
    | 'tokens'
    | 'context_window'
    | 'prompt_blueprint'
    | 'provider_vs_model'
    | 'accounts_quota'
    | 'agents_tools'
    | 'memory_archive'
    | 'orchestration'
    | 'router_node'
    | 'hitl_gate'
    | 'qa_station'
    | 'hallucination'
    | 'temperature'
    | 'ui_hierarchy'
    | 'ui_styles'
    | 'agi_frontier'
    | 'responsive_layout'
    | 'api_backend'
    | 'database_schema'
    | 'product_discovery'
    | 'mvp_scope'
    | 'business_funnel'
    | 'unit_economics'
    | 'load_balancing';
  visualDemoType: VisualDemoType;
  videoAsset?: LessonVideoAsset;
  keyTerms?: Array<{ term: string; plainVi: string; plainEn: string }>;
  contentVersion?: string;
  visualCaptionVi: string;
  visualCaptionEn: string;
  transcriptVi: string;
  transcriptEn: string;
  definitionVi: string;
  definitionEn: string;
  exampleVi: string;
  exampleEn: string;
  misconceptionVi: string;
  misconceptionEn: string;
  gameplayBenefitVi: string;
  gameplayBenefitEn: string;
  sourceReference: string;
  externalReferences: ExternalMediaReference[];
  lastReviewedDate: string;
  prerequisites?: string[];
  unlocksCapabilityVi?: string;
  unlocksCapabilityEn?: string;
}

export interface AcademyQuestion {
  questionId: string;
  lessonId: string;
  conceptId: string;
  kind: QuestionKind;
  difficulty: 'foundational' | 'applied' | 'mastery';
  questionVi: string;
  questionEn: string;
  visualAsset?: AcademyLesson['visualType'];
  visualPromptKind?:
    | 'dashboard_flaw'
    | 'mobile_layout'
    | 'code_bug'
    | 'funnel_bottleneck'
    | 'prompt_compare';
  visualSnippet?: string;
  options: AcademyAnswerOption[];
  matchPairs?: MatchConceptPair[];
  acceptedKeywords?: string[];
  numericTarget?: { value: number; tolerance: number };
  /** Canonical answer payload matching `kind`: string for single/true_false/scenario/spot_error/short_answer, string[] for multiple_select/order_steps/match_concept. */
  correctAnswer: string | string[];
  explanationVi: string;
  explanationEn: string;
  learningObjectiveVi: string;
  learningObjectiveEn: string;
  gameplayTipVi: string;
  gameplayTipEn: string;
  sourceReference?: string;
}

export interface PlayerConceptMastery {
  conceptId: string;
  status: ConceptMasteryStatus;
  attempts: number;
  correctCount: number;
  firstAttemptCorrect: boolean | null;
  recentStreak: number;
  answeredQuestionIds: string[];
  incorrectQuestionIds: string[];
  practicalApplications: number;
  lastReviewedSimMs: number | null;
  nextReviewDueSimMs: number | null;
}

export interface PlayerLessonProgress {
  lessonId: string;
  viewedAtSimMs: number;
  completedAtSimMs: number | null;
  bestScorePct: number;
  /** Monotonic maximum video playback ratio [0..1] captured from actual media playback */
  videoWatchedPct?: number;
  /** Simulated timestamp when actual video playback completed (>=85% or ended) */
  videoCompletedAtSimMs?: number | null;
}

export interface PlayerLessonDraft {
  lessonId: string;
  currentStep: number;
  savedAtSimMs: number;
}

export interface LearningRecommendation {
  id: string;
  mistakeType:
    | 'weak_prompt'
    | 'bloated_context'
    | 'poor_ui_hierarchy'
    | 'bug_regression'
    | 'redundant_agents'
    | 'hallucination_claim'
    | 'weak_scope'
    | 'poor_unit_economics';
  lessonId: string;
  conceptId: string;
  sourceProjectId: string;
  titleVi: string;
  titleEn: string;
  reasonVi: string;
  reasonEn: string;
  createdAtSimMs: number;
  dismissed: boolean;
}

export interface PlayerAcademyState {
  curriculumVersion: number;
  conceptMastery: Record<string, PlayerConceptMastery>;
  lessonProgress: Record<string, PlayerLessonProgress>;
  lessonDrafts?: Record<string, PlayerLessonDraft>;
  unlockedAiLevels?: number[];
  watchedGlossaryVideoIds?: string[];
  recommendations: LearningRecommendation[];
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
}

export interface QuizSubmissionEvaluation {
  questionId: string;
  isCorrect: boolean;
  correctAnswer: string | string[];
  explanationVi: string;
  explanationEn: string;
  selectedFeedbackVi?: string;
  selectedFeedbackEn?: string;
  gameplayTipVi: string;
  gameplayTipEn: string;
  alternativeQuestionId: string | null;
}
