// =============================================================================
// Yojana Copilot - Comprehensive TypeScript Type Definitions
// =============================================================================

// -----------------------------------------------------------------------------
// View / Navigation
// -----------------------------------------------------------------------------

export type AppView =
  | 'onboarding'
  | 'dashboard'
  | 'schemes'
  | 'scheme-detail'
  | 'scheme-compare'
  | 'applications'
  | 'chat'
  | 'documents'
  | 'deadlines'
  | 'profile'
  | 'form-filling'
  | 'updates';

// -----------------------------------------------------------------------------
// Scheme Categories
// -----------------------------------------------------------------------------

export type CategoryType =
  | 'scholarship'
  | 'housing'
  | 'employment'
  | 'business'
  | 'agriculture'
  | 'healthcare'
  | 'pension'
  | 'education'
  | 'financial_inclusion'
  | 'women_empowerment';

// -----------------------------------------------------------------------------
// Application / Workflow Statuses
// -----------------------------------------------------------------------------

export type ApplicationStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'approved'
  | 'rejected';

export type NotificationType = 'deadline' | 'status_update' | 'reminder' | 'info';

// -----------------------------------------------------------------------------
// User & Profile
// -----------------------------------------------------------------------------

export interface UserProfile {
  id?: string;
  userId?: string;
  name: string;
  email: string;
  phone?: string;
  age: number;
  gender: string;
  state: string;
  district?: string;
  income?: number;
  category: string; // General, OBC, SC, ST, EWS
  educationLevel?: string;
  occupation?: string;
  disability: boolean;
  maritalStatus?: string;
  isStudent: boolean;
  isFarmer: boolean;
  isEntrepreneur: boolean;
}

// -----------------------------------------------------------------------------
// Scheme
// -----------------------------------------------------------------------------

export interface Scheme {
  id: string;
  name: string;
  nameHindi?: string;
  shortName?: string;
  ministry: string;
  category: CategoryType;
  targetAudience: string;
  description: string;
  descriptionHindi?: string;
  benefits: string;
  benefitAmount?: string;
  eligibilityAge?: string;
  eligibilityGender?: string;
  eligibilityCategory?: string;
  eligibilityIncome?: string;
  eligibilityState?: string;
  eligibilityEducation?: string;
  eligibilityOther?: string;
  documentsRequired: string;
  applicationProcess: string;
  applicationUrl?: string;
  deadline?: string;
  isOngoing: boolean;
  stateSpecific: boolean;
  states?: string;
  tags?: string;
  sourceUrl?: string;
  matchScore?: number; // computed by matching engine (0-100)
}

// -----------------------------------------------------------------------------
// Application (User applying to a Scheme)
// -----------------------------------------------------------------------------

export interface Application {
  id: string;
  userId: string;
  schemeId: string;
  scheme?: Scheme;
  status: ApplicationStatus;
  progress: number; // 0-100
  formData?: Record<string, unknown>;
  notes?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
  tasks?: Task[];
}

// -----------------------------------------------------------------------------
// Task (within an Application)
// -----------------------------------------------------------------------------

export interface Task {
  id: string;
  applicationId: string;
  title: string;
  description?: string;
  isCompleted: boolean;
  order: number;
  completedAt?: string;
}

// -----------------------------------------------------------------------------
// Document
// -----------------------------------------------------------------------------

export interface Document {
  id: string;
  userId: string;
  name: string;
  type: string; // aadhaar, pan, marksheets, income_certificate, caste_certificate, etc.
  fileUrl?: string;
  fileData?: string; // base64 for demo
  extractedData?: Record<string, unknown>;
  mimeType?: string;
  size?: number;
  createdAt: string;
}

// -----------------------------------------------------------------------------
// Notification
// -----------------------------------------------------------------------------

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  relatedId?: string; // scheme or application id
  createdAt: string;
}

// -----------------------------------------------------------------------------
// Chat / AI
// -----------------------------------------------------------------------------

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  context?: Record<string, unknown>;
}

export type AIInteractionType = 'chat' | 'eligibility_check' | 'form_assist' | 'scheme_explanation';

export interface AIInteraction {
  id: string;
  userId: string;
  type: AIInteractionType;
  query: string;
  response: string;
  context?: Record<string, unknown>;
  createdAt: string;
}

// -----------------------------------------------------------------------------
// Category Metadata (for UI rendering)
// -----------------------------------------------------------------------------

export interface CategoryInfo {
  id: CategoryType;
  name: string;
  nameHindi: string;
  icon: string; // lucide icon name
  color: string; // tailwind color class
  emoji: string; // category emoji icon
}

// -----------------------------------------------------------------------------
// Store-specific helper types
// -----------------------------------------------------------------------------

export interface EligibilityCheck {
  schemeId: string;
  isEligible: boolean;
  reasons: string[];
  warnings: string[];
}
