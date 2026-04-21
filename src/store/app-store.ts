import { create } from 'zustand';
import type {
  AppView,
  CategoryType,
  UserProfile,
  Scheme,
  Application,
  Document,
  Notification,
  ChatMessage,
} from '@/types';

// =============================================================================
// Store State Interface
// =============================================================================

interface AppState {
  // Navigation
  currentView: AppView;
  sidebarOpen: boolean;

  // User
  userId: string;
  profile: UserProfile | null;
  isOnboarded: boolean;

  // Schemes
  schemes: Scheme[];
  filteredSchemes: Scheme[];
  selectedScheme: Scheme | null;

  // Applications
  applications: Application[];

  // Documents
  documents: Document[];

  // Notifications
  notifications: Notification[];

  // Chat
  chatMessages: ChatMessage[];

  // UI state
  isLoading: boolean;

  // Search / filter state
  searchQuery: string;
  activeCategory: CategoryType | null;

  // Favorites
  favoriteSchemeIds: string[];
}

// =============================================================================
// Store Actions Interface
// =============================================================================

interface AppActions {
  // Navigation
  setCurrentView: (view: AppView) => void;
  toggleSidebar: () => void;

  // User
  setUserId: (id: string) => void;
  setProfile: (profile: UserProfile | null) => void;
  setOnboarded: (value: boolean) => void;

  // Schemes
  setSchemes: (schemes: Scheme[]) => void;
  selectScheme: (scheme: Scheme | null) => void;

  // Applications
  setApplications: (applications: Application[]) => void;
  addApplication: (application: Application) => void;
  updateApplication: (id: string, updates: Partial<Application>) => void;

  // Documents
  setDocuments: (documents: Document[]) => void;
  addDocument: (document: Document) => void;
  removeDocument: (id: string) => void;

  // Notifications
  setNotifications: (notifications: Notification[]) => void;
  markNotificationRead: (id: string) => void;

  // Chat
  addChatMessage: (message: ChatMessage) => void;
  clearChat: () => void;

  // UI
  setLoading: (value: boolean) => void;

  // Search & Filter
  searchSchemes: (query: string) => void;
  filterByCategory: (category: CategoryType | null) => void;
  getEligibleSchemes: () => Scheme[];

  // Favorites
  toggleFavorite: (schemeId: string) => void;
}

// =============================================================================
// Eligibility Matching Helper
// =============================================================================

function computeEligibility(scheme: Scheme, profile: UserProfile): number {
  let score = 0;
  let maxScore = 0;

  // Age check
  if (scheme.eligibilityAge) {
    maxScore += 20;
    const ageRange = scheme.eligibilityAge.toLowerCase();
    // Try to parse patterns like "18-35", "above 60", "60+", "below 18"
    const rangeMatch = ageRange.match(/(\d+)\s*[-–]\s*(\d+)/);
    const aboveMatch = ageRange.match(/above\s*(\d+)/);
    const belowMatch = ageRange.match(/below\s*(\d+)/);
    const plusMatch = ageRange.match(/(\d+)\s*\+/);

    let eligible = false;
    if (rangeMatch) {
      const [, min, max] = rangeMatch.map(Number);
      eligible = profile.age >= min && profile.age <= max;
    } else if (aboveMatch) {
      eligible = profile.age > Number(aboveMatch[1]);
    } else if (belowMatch) {
      eligible = profile.age < Number(belowMatch[1]);
    } else if (plusMatch) {
      eligible = profile.age >= Number(plusMatch[1]);
    }

    if (eligible) score += 20;
  }

  // Gender check
  if (scheme.eligibilityGender) {
    maxScore += 15;
    const genderReq = scheme.eligibilityGender.toLowerCase();
    if (
      genderReq === 'any' ||
      genderReq === 'all' ||
      genderReq.includes(profile.gender.toLowerCase())
    ) {
      score += 15;
    }
  }

  // Category check
  if (scheme.eligibilityCategory) {
    maxScore += 15;
    const catReq = scheme.eligibilityCategory.toLowerCase();
    if (
      catReq === 'any' ||
      catReq === 'all' ||
      catReq.includes(profile.category.toLowerCase())
    ) {
      score += 15;
    }
  }

  // Income check
  if (scheme.eligibilityIncome && profile.income) {
    maxScore += 20;
    const incomeStr = scheme.eligibilityIncome.toLowerCase();
    const lakhMatch = incomeStr.match(/([\d.]+)\s*lakh/);
    const numberMatch = incomeStr.match(/below\s*([\d,]+)/);

    let incomeLimit = Infinity;
    if (lakhMatch) {
      incomeLimit = Number(lakhMatch[1]) * 100000;
    } else if (numberMatch) {
      incomeLimit = Number(numberMatch[1].replace(/,/g, ''));
    }

    if (profile.income <= incomeLimit) score += 20;
  }

  // State check
  if (scheme.eligibilityState) {
    maxScore += 15;
    const stateReq = scheme.eligibilityState.toLowerCase();
    if (
      stateReq === 'any' ||
      stateReq === 'all' ||
      stateReq === 'pan india' ||
      stateReq.includes(profile.state.toLowerCase())
    ) {
      score += 15;
    }
  } else if (!scheme.stateSpecific) {
    // National scheme - no state restriction
    maxScore += 15;
    score += 15;
  } else if (scheme.states) {
    maxScore += 15;
    const stateList = scheme.states.toLowerCase().split(',').map((s) => s.trim());
    if (stateList.includes(profile.state.toLowerCase())) {
      score += 15;
    }
  }

  // Education check
  if (scheme.eligibilityEducation && profile.educationLevel) {
    maxScore += 15;
    const eduReq = scheme.eligibilityEducation.toLowerCase();
    if (
      eduReq === 'any' ||
      eduReq === 'all' ||
      eduReq.includes(profile.educationLevel.toLowerCase())
    ) {
      score += 15;
    }
  }

  // If no eligibility criteria defined, give a default score
  if (maxScore === 0) return 50;

  return Math.round((score / maxScore) * 100);
}

// =============================================================================
// Zustand Store
// =============================================================================

export const useAppStore = create<AppState & AppActions>((set, get) => ({
  // ---- Initial State ----

  currentView: 'onboarding',
  sidebarOpen: false,

  userId: 'demo-user-001',
  profile: null,
  isOnboarded: false,

  schemes: [],
  filteredSchemes: [],
  selectedScheme: null,

  applications: [],
  documents: [],
  notifications: [],

  chatMessages: [],

  isLoading: false,

  searchQuery: '',
  activeCategory: null,

  favoriteSchemeIds: [],

  // ---- Navigation ----

  setCurrentView: (view) => set({ currentView: view }),

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  // ---- User ----

  setUserId: (id) => set({ userId: id }),

  setProfile: (profile) =>
    set({
      profile,
      isOnboarded: profile !== null,
    }),

  setOnboarded: (value) => set({ isOnboarded: value }),

  // ---- Schemes ----

  setSchemes: (schemes) => {
    const { profile, searchQuery, activeCategory } = get();

    // Compute match scores if profile exists
    const scoredSchemes = profile
      ? schemes.map((s) => ({ ...s, matchScore: computeEligibility(s, profile) }))
      : schemes;

    // Apply current filters
    let filtered = scoredSchemes;

    if (activeCategory) {
      filtered = filtered.filter((s) => s.category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.ministry.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.targetAudience.toLowerCase().includes(q) ||
          (s.tags && s.tags.toLowerCase().includes(q)) ||
          (s.nameHindi && s.nameHindi.toLowerCase().includes(q))
      );
    }

    // Sort by match score (highest first) if profile exists, then by name
    if (profile) {
      filtered.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
    } else {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    set({ schemes: scoredSchemes, filteredSchemes: filtered });
  },

  selectScheme: (scheme) => set({ selectedScheme: scheme }),

  // ---- Applications ----

  setApplications: (applications) => set({ applications }),

  addApplication: (application) =>
    set((state) => ({ applications: [...state.applications, application] })),

  updateApplication: (id, updates) =>
    set((state) => ({
      applications: state.applications.map((app) =>
        app.id === id ? { ...app, ...updates, updatedAt: new Date().toISOString() } : app
      ),
    })),

  // ---- Documents ----

  setDocuments: (documents) => set({ documents }),

  addDocument: (document) =>
    set((state) => ({ documents: [...state.documents, document] })),

  removeDocument: (id) =>
    set((state) => ({ documents: state.documents.filter((d) => d.id !== id) })),

  // ---- Notifications ----

  setNotifications: (notifications) => set({ notifications }),

  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    })),

  // ---- Chat ----

  addChatMessage: (message) =>
    set((state) => ({ chatMessages: [...state.chatMessages, message] })),

  clearChat: () => set({ chatMessages: [] }),

  // ---- UI ----

  setLoading: (value) => set({ isLoading: value }),

  // ---- Search & Filter ----

  searchSchemes: (query) => {
    const { schemes, activeCategory, profile } = get();
    set({ searchQuery: query });

    let filtered = [...schemes];

    if (activeCategory) {
      filtered = filtered.filter((s) => s.category === activeCategory);
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.ministry.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.targetAudience.toLowerCase().includes(q) ||
          (s.tags && s.tags.toLowerCase().includes(q)) ||
          (s.nameHindi && s.nameHindi.toLowerCase().includes(q))
      );
    }

    if (profile) {
      filtered.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
    } else {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    set({ filteredSchemes: filtered });
  },

  filterByCategory: (category) => {
    const { schemes, searchQuery, profile } = get();
    set({ activeCategory: category });

    let filtered = [...schemes];

    if (category) {
      filtered = filtered.filter((s) => s.category === category);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.ministry.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.targetAudience.toLowerCase().includes(q) ||
          (s.tags && s.tags.toLowerCase().includes(q)) ||
          (s.nameHindi && s.nameHindi.toLowerCase().includes(q))
      );
    }

    if (profile) {
      filtered.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
    } else {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    set({ filteredSchemes: filtered });
  },

  getEligibleSchemes: () => {
    const { schemes, profile } = get();
    if (!profile) return [];

    return schemes
      .map((s) => ({ ...s, matchScore: computeEligibility(s, profile) }))
      .filter((s) => (s.matchScore ?? 0) >= 50)
      .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  },

  // ---- Favorites ----

  toggleFavorite: (schemeId) =>
    set((state) => {
      const isFavorite = state.favoriteSchemeIds.includes(schemeId);
      return {
        favoriteSchemeIds: isFavorite
          ? state.favoriteSchemeIds.filter((id) => id !== schemeId)
          : [...state.favoriteSchemeIds, schemeId],
      };
    }),
}));
