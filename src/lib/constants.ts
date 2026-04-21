import type { CategoryInfo, CategoryType } from '@/types';

// =============================================================================
// Yojana Copilot - Application Constants
// =============================================================================

// -----------------------------------------------------------------------------
// Scheme Categories
// -----------------------------------------------------------------------------

export const CATEGORY_LIST: CategoryInfo[] = [
  {
    id: 'scholarship',
    name: 'Scholarship',
    nameHindi: 'छात्रवृत्ति',
    icon: 'GraduationCap',
    color: 'bg-blue-500',
    emoji: '🎓',
  },
  {
    id: 'housing',
    name: 'Housing',
    nameHindi: 'आवास',
    icon: 'Home',
    color: 'bg-green-500',
    emoji: '🏠',
  },
  {
    id: 'employment',
    name: 'Employment',
    nameHindi: 'रोज़गार',
    icon: 'Briefcase',
    color: 'bg-orange-500',
    emoji: '💼',
  },
  {
    id: 'business',
    name: 'Business',
    nameHindi: 'व्यापार',
    icon: 'Building2',
    color: 'bg-purple-500',
    emoji: '🏢',
  },
  {
    id: 'agriculture',
    name: 'Agriculture',
    nameHindi: 'कृषि',
    icon: 'Wheat',
    color: 'bg-amber-500',
    emoji: '🌾',
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    nameHindi: 'स्वास्थ्य',
    icon: 'Heart',
    color: 'bg-red-500',
    emoji: '🏥',
  },
  {
    id: 'pension',
    name: 'Pension',
    nameHindi: 'पेंशन',
    icon: 'Landmark',
    color: 'bg-teal-500',
    emoji: '🏦',
  },
  {
    id: 'education',
    name: 'Education',
    nameHindi: 'शिक्षा',
    icon: 'BookOpen',
    color: 'bg-indigo-500',
    emoji: '📚',
  },
  {
    id: 'financial_inclusion',
    name: 'Financial Inclusion',
    nameHindi: 'वित्तीय समावेशन',
    icon: 'Banknote',
    color: 'bg-emerald-500',
    emoji: '💰',
  },
  {
    id: 'women_empowerment',
    name: 'Women Empowerment',
    nameHindi: 'महिला सशक्तिकरण',
    icon: 'Sparkles',
    color: 'bg-pink-500',
    emoji: '👩‍💼',
  },
];

export const CATEGORY_MAP: Record<CategoryType, CategoryInfo> = Object.fromEntries(
  CATEGORY_LIST.map((c) => [c.id, c])
) as Record<CategoryType, CategoryInfo>;

// -----------------------------------------------------------------------------
// Indian States & UTs
// -----------------------------------------------------------------------------

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  // Union Territories
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

export type IndianState = (typeof INDIAN_STATES)[number];

// -----------------------------------------------------------------------------
// Education Levels
// -----------------------------------------------------------------------------

export const EDUCATION_LEVELS = [
  'No Formal Education',
  'Primary (1-5)',
  'Middle (6-8)',
  'Secondary (9-10)',
  'Higher Secondary (11-12)',
  'Diploma',
  'ITI/Vocational',
  'Graduate',
  'Post Graduate',
  'Professional (CA/CS/ICWA)',
  'Doctorate/PhD',
] as const;

// -----------------------------------------------------------------------------
// Occupation Options
// -----------------------------------------------------------------------------

export const OCCUPATION_LIST = [
  'Student',
  'Farmer',
  'Agricultural Labourer',
  'Daily Wage Worker',
  'Private Sector Employee',
  'Government Employee',
  'Self-Employed',
  'Business Owner',
  'Entrepreneur',
  'Homemaker',
  'Retired',
  'Unemployed',
  'Skilled Worker/Artisan',
  'Fisherman',
  'Teacher',
  'Healthcare Worker',
  'Other',
] as const;

// -----------------------------------------------------------------------------
// Social Category Options
// -----------------------------------------------------------------------------

export const CATEGORY_OPTIONS = [
  { value: 'General', label: 'General', labelHindi: 'सामान्य' },
  { value: 'OBC', label: 'OBC', labelHindi: 'अन्य पिछड़ा वर्ग' },
  { value: 'SC', label: 'SC', labelHindi: 'अनुसूचित जाति' },
  { value: 'ST', label: 'ST', labelHindi: 'अनुसूचित जनजाति' },
  { value: 'EWS', label: 'EWS', labelHindi: 'आर्थिक रूप से कमजोर वर्ग' },
] as const;

// -----------------------------------------------------------------------------
// Gender Options
// -----------------------------------------------------------------------------

export const GENDER_OPTIONS = [
  { value: 'Male', label: 'Male', labelHindi: 'पुरुष' },
  { value: 'Female', label: 'Female', labelHindi: 'महिला' },
  { value: 'Other', label: 'Other', labelHindi: 'अन्य' },
] as const;

// -----------------------------------------------------------------------------
// Marital Status Options
// -----------------------------------------------------------------------------

export const MARITAL_STATUS_OPTIONS = [
  { value: 'Unmarried', label: 'Unmarried', labelHindi: 'अविवाहित' },
  { value: 'Married', label: 'Married', labelHindi: 'विवाहित' },
  { value: 'Widowed', label: 'Widowed', labelHindi: 'विधवा/विधुर' },
  { value: 'Divorced', label: 'Divorced', labelHindi: 'तलाकशुदा' },
  { value: 'Separated', label: 'Separated', labelHindi: 'अलग' },
] as const;

// -----------------------------------------------------------------------------
// Document Types
// -----------------------------------------------------------------------------

export const DOCUMENT_TYPES = [
  { value: 'aadhaar', label: 'Aadhaar Card', labelHindi: 'आधार कार्ड' },
  { value: 'pan', label: 'PAN Card', labelHindi: 'पैन कार्ड' },
  { value: 'voter_id', label: 'Voter ID', labelHindi: 'मतदाता पहचान पत्र' },
  { value: 'driving_license', label: 'Driving License', labelHindi: 'ड्राइविंग लाइसेंस' },
  { value: 'passport', label: 'Passport', labelHindi: 'पासपोर्ट' },
  { value: 'ration_card', label: 'Ration Card', labelHindi: 'राशन कार्ड' },
  { value: 'income_certificate', label: 'Income Certificate', labelHindi: 'आय प्रमाण पत्र' },
  { value: 'caste_certificate', label: 'Caste Certificate', labelHindi: 'जाति प्रमाण पत्र' },
  { value: 'domicile_certificate', label: 'Domicile Certificate', labelHindi: 'निवास प्रमाण पत्र' },
  { value: 'birth_certificate', label: 'Birth Certificate', labelHindi: 'जन्म प्रमाण पत्र' },
  { value: 'marksheets', label: 'Marksheets', labelHindi: 'अंकतालिका' },
  { value: 'degree', label: 'Degree Certificate', labelHindi: 'डिग्री प्रमाण पत्र' },
  { value: 'bank_passbook', label: 'Bank Passbook', labelHindi: 'बैंक पासबुक' },
  { value: 'photo', label: 'Passport Size Photo', labelHindi: 'पासपोर्ट साइज़ फोटो' },
  { value: 'disability_certificate', label: 'Disability Certificate', labelHindi: 'विकलांगता प्रमाण पत्र' },
  { value: 'death_certificate', label: 'Death Certificate', labelHindi: 'मृत्यु प्रमाण पत्र' },
  { value: 'marriage_certificate', label: 'Marriage Certificate', labelHindi: 'विवाह प्रमाण पत्र' },
  { value: 'land_record', label: 'Land Record', labelHindi: 'भूमि रिकॉर्ड' },
  { value: 'other', label: 'Other', labelHindi: 'अन्य' },
] as const;

// -----------------------------------------------------------------------------
// App Metadata
// -----------------------------------------------------------------------------

export const APP_NAME = 'Yojana Copilot';
export const APP_NAME_HINDI = 'योजना कोपायलट';
export const APP_DESCRIPTION = 'AI-powered assistant for Indian government schemes';
export const APP_DESCRIPTION_HINDI = 'भारत सरकारी योजनाओं के लिए AI-संचालित सहायक';
