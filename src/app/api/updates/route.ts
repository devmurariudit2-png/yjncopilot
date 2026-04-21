import { NextResponse } from 'next/server';

// ---------------------------------------------------------------------------
// Mock Sarkari Yojana Updates Data
// ---------------------------------------------------------------------------

const updates = [
  {
    id: 'update-001',
    title: 'PM Kisan 18th Installment Released',
    titleHindi: 'PM किसान 18वीं किस्त जारी',
    description:
      'The 18th installment of PM Kisan Samman Nidhi has been released. Eligible farmers will receive ₹2,000 directly in their bank accounts. Verify your status on the PM Kisan portal.',
    category: 'agriculture',
    date: new Date(Date.now() - 1 * 86400000).toISOString(),
    source: 'PIB',
    isUrgent: false,
    emoji: '📰',
  },
  {
    id: 'update-002',
    title: 'New Ayushman Card Registration Drive Launched',
    titleHindi: 'नई आयुष्मान कार्ड पंजीकरण अभियान शुरू',
    description:
      'A special registration drive for Ayushman Bharat health cards has been launched across 15 states. Citizens without cards can register at nearby Common Service Centers. Last date: March 31, 2026.',
    category: 'healthcare',
    date: new Date(Date.now() - 2 * 86400000).toISOString(),
    source: 'MoHFW',
    isUrgent: true,
    emoji: '📢',
  },
  {
    id: 'update-003',
    title: 'PM Awas Yojana Extended to March 2027',
    titleHindi: 'PM आवास योजना मार्च 2027 तक बढ़ाई गई',
    description:
      'The Pradhan Mantri Awas Yojana has been extended until March 2027. New applicants can apply through the official portal. Priority will be given to families without pucca houses.',
    category: 'housing',
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
    source: 'MoHUA',
    isUrgent: false,
    emoji: '📰',
  },
  {
    id: 'update-004',
    title: 'Sukanya Samriddhi Interest Rate Hiked to 9.2%',
    titleHindi: 'सुकन्या समृद्धि ब्याज दर बढ़ाकर 9.2% किया गया',
    description:
      'The Government has increased the interest rate on Sukanya Samriddhi Yojana to 9.2% for Q1 2026-27. This is the highest interest rate among small savings schemes. Open an account at your nearest post office.',
    category: 'financial_inclusion',
    date: new Date(Date.now() - 5 * 86400000).toISOString(),
    source: 'MoF',
    isUrgent: false,
    emoji: '📰',
  },
  {
    id: 'update-005',
    title: 'PM Vishwakarma Scheme: Last Date Extended',
    titleHindi: 'PM विश्वकर्मा योजना: अंतिम तिथि बढ़ाई गई',
    description:
      'The last date for applying to PM Vishwakarma Scheme has been extended to June 30, 2026. Artisans and craftspeople in 18 trades can avail loans up to ₹3 lakh at subsidized interest rates.',
    category: 'business',
    date: new Date(Date.now() - 12 * 3600000).toISOString(),
    source: 'MSME',
    isUrgent: true,
    emoji: '📢',
  },
  {
    id: 'update-006',
    title: 'National Scholarship Portal 2026-27 Applications Open',
    titleHindi: 'राष्ट्रीय छात्रवृत्ति पोर्टल 2026-27 आवेदन खुले',
    description:
      'Applications for various central and state scholarships for the academic year 2026-27 are now open on the National Scholarship Portal. Students from SC/ST/OBC/minority communities can apply.',
    category: 'scholarship',
    date: new Date(Date.now() - 4 * 86400000).toISOString(),
    source: 'MoE',
    isUrgent: false,
    emoji: '📰',
  },
  {
    id: 'update-007',
    title: 'PM Shram Yogi Maandhan New Enrollment Rules',
    titleHindi: 'PM श्रम योगी मानधन नए एनरोलमेंट नियम',
    description:
      'New simplified enrollment rules for PM Shram Yogi Maandhan Yojana have been notified. Unorganized workers aged 18-40 can now enroll with just Aadhaar and bank account details.',
    category: 'pension',
    date: new Date(Date.now() - 6 * 86400000).toISOString(),
    source: 'MoLE',
    isUrgent: false,
    emoji: '📰',
  },
  {
    id: 'update-008',
    title: 'MUDRA Loan Limit Increased to ₹20 Lakh',
    titleHindi: 'मुद्रा ऋण सीमा बढ़ाकर ₹20 लाख की गई',
    description:
      'The Government has increased the MUDRA loan limit under the Tarun category from ₹10 lakh to ₹20 lakh. This will benefit small business owners and entrepreneurs seeking expansion capital.',
    category: 'employment',
    date: new Date(Date.now() - 8 * 86400000).toISOString(),
    source: 'MoF',
    isUrgent: false,
    emoji: '📰',
  },
];

// ---------------------------------------------------------------------------
// GET /api/updates
// ---------------------------------------------------------------------------

export async function GET() {
  return NextResponse.json({
    success: true,
    data: updates,
  });
}
