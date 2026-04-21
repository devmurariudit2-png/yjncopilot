import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface MatchRequest {
  userId?: string;
  age?: number;
  gender?: string;
  category?: string;
  income?: number;
  state?: string;
  educationLevel?: string;
  occupation?: string;
  isStudent?: boolean;
  isFarmer?: boolean;
  isEntrepreneur?: boolean;
  disability?: boolean;
}

interface ScoredScheme {
  scheme: Awaited<ReturnType<typeof db.scheme.findFirst>>;
  score: number;
  matchDetails: {
    field: string;
    matched: boolean;
    points: number;
  }[];
}

function parseAgeRange(ageRange: string | null): { min: number; max: number } | null {
  if (!ageRange) return null;

  // Handle patterns like "18-70", "18+", "0-10 (girl child)", "60+"
  const cleaned = ageRange.replace(/\s*\(.*?\)\s*/g, '').trim();

  // Pattern: "X+" (e.g., "18+", "60+")
  const plusMatch = cleaned.match(/^(\d+)\+$/);
  if (plusMatch) {
    return { min: parseInt(plusMatch[1]), max: 150 };
  }

  // Pattern: "X-Y" (e.g., "18-70", "15-45")
  const rangeMatch = cleaned.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (rangeMatch) {
    return { min: parseInt(rangeMatch[1]), max: parseInt(rangeMatch[2]) };
  }

  return null;
}

function parseIncomeRange(incomeStr: string | null): { max: number } | null {
  if (!incomeStr) return null;

  // Look for lakh/crore patterns
  const lakhMatch = incomeStr.match(/₹?\s*([\d.]+)\s*lakh/gi);
  if (lakhMatch && lakhMatch.length > 0) {
    // Find the highest income threshold mentioned
    let maxIncome = 0;
    for (const m of lakhMatch) {
      const num = parseFloat(m.match(/₹?\s*([\d.]+)/)?.[1] || '0');
      maxIncome = Math.max(maxIncome, num * 100000);
    }
    return { max: maxIncome };
  }

  // Check for "Below Poverty Line" or "BPL"
  if (/below poverty|bpl/i.test(incomeStr)) {
    return { max: 100000 }; // Approximate BPL threshold
  }

  return null;
}

function matchCategory(
  profileCategory: string | undefined,
  schemeCategory: string | null
): boolean {
  if (!profileCategory || !schemeCategory) return false;
  if (schemeCategory.toLowerCase() === 'any') return true;

  const categories = schemeCategory
    .split(/[,/]/)
    .map((c) => c.trim().toLowerCase());
  return categories.includes(profileCategory.toLowerCase());
}

function matchState(
  profileState: string | undefined,
  schemeEligibilityState: string | null,
  schemeStateSpecific: boolean,
  schemeStates: string | null
): boolean {
  if (!profileState) return false;

  // Scheme available nationwide
  if (!schemeStateSpecific) return true;

  // Check if scheme is available in user's state
  if (schemeStates && schemeStates.toLowerCase().includes(profileState.toLowerCase())) {
    return true;
  }

  // Check eligibility state field
  if (schemeEligibilityState) {
    if (schemeEligibilityState.toLowerCase() === 'any') return true;
    if (schemeEligibilityState.toLowerCase().includes(profileState.toLowerCase())) return true;
  }

  return false;
}

// POST /api/schemes/match - Match schemes based on user profile
export async function POST(request: NextRequest) {
  try {
    const body: MatchRequest = await request.json();
    const {
      userId,
      age,
      gender,
      category,
      income,
      state,
      educationLevel,
      occupation,
      isStudent,
      isFarmer,
      isEntrepreneur,
      disability,
    } = body;

    // If userId is provided, fetch profile from DB to supplement/override
    let profileData: MatchRequest = { ...body };
    if (userId) {
      const profile = await db.profile.findUnique({
        where: { userId },
      });
      if (profile) {
        // Use DB profile values as fallback if not provided in request body
        profileData.age = age ?? profile.age;
        profileData.gender = gender ?? profile.gender;
        profileData.category = category ?? profile.category;
        profileData.income = income ?? profile.income ?? undefined;
        profileData.state = state ?? profile.state;
        profileData.educationLevel = educationLevel ?? profile.educationLevel ?? undefined;
        profileData.occupation = occupation ?? profile.occupation ?? undefined;
        profileData.isStudent = isStudent ?? profile.isStudent;
        profileData.isFarmer = isFarmer ?? profile.isFarmer;
        profileData.isEntrepreneur = isEntrepreneur ?? profile.isEntrepreneur;
        profileData.disability = disability ?? profile.disability;
      }
    }

    // Fetch all active/ongoing schemes
    const schemes = await db.scheme.findMany();

    const scoredSchemes: ScoredScheme[] = [];

    for (const scheme of schemes) {
      let score = 0;
      const matchDetails: { field: string; matched: boolean; points: number }[] = [];
      const maxScore = 100;

      // 1. Age matching (max 20 points)
      const ageRange = parseAgeRange(scheme.eligibilityAge);
      if (ageRange && profileData.age) {
        const ageMatch = profileData.age >= ageRange.min && profileData.age <= ageRange.max;
        if (ageMatch) {
          score += 20;
        }
        matchDetails.push({ field: 'age', matched: ageMatch, points: ageMatch ? 20 : 0 });
      } else {
        // No age restriction = automatic match
        score += 20;
        matchDetails.push({ field: 'age', matched: true, points: 20 });
      }

      // 2. Gender matching (max 15 points)
      if (scheme.eligibilityGender) {
        const genderMatch =
          scheme.eligibilityGender.toLowerCase() === 'any' ||
          scheme.eligibilityGender.toLowerCase() === profileData.gender?.toLowerCase();
        if (genderMatch) {
          score += 15;
        }
        matchDetails.push({ field: 'gender', matched: genderMatch, points: genderMatch ? 15 : 0 });
      } else {
        score += 15;
        matchDetails.push({ field: 'gender', matched: true, points: 15 });
      }

      // 3. Category matching (max 15 points)
      if (scheme.eligibilityCategory) {
        const catMatch = matchCategory(profileData.category, scheme.eligibilityCategory);
        if (catMatch) {
          score += 15;
        }
        matchDetails.push({ field: 'category', matched: catMatch, points: catMatch ? 15 : 0 });
      } else {
        score += 15;
        matchDetails.push({ field: 'category', matched: true, points: 15 });
      }

      // 4. Income matching (max 15 points)
      const incomeRange = parseIncomeRange(scheme.eligibilityIncome);
      if (incomeRange && profileData.income) {
        const incomeMatch = profileData.income <= incomeRange.max;
        if (incomeMatch) {
          score += 15;
        }
        matchDetails.push({ field: 'income', matched: incomeMatch, points: incomeMatch ? 15 : 0 });
      } else {
        score += 10; // Partial credit if income data unavailable
        matchDetails.push({ field: 'income', matched: true, points: 10 });
      }

      // 5. State matching (max 15 points)
      const stateMatch = matchState(
        profileData.state,
        scheme.eligibilityState,
        scheme.stateSpecific,
        scheme.states
      );
      if (stateMatch) {
        score += 15;
      }
      matchDetails.push({ field: 'state', matched: stateMatch, points: stateMatch ? 15 : 0 });

      // 6. Education matching (max 10 points)
      if (scheme.eligibilityEducation) {
        const eduMatch: boolean =
          scheme.eligibilityEducation.toLowerCase() === 'any' ||
          (!!profileData.educationLevel &&
            scheme.eligibilityEducation
              .toLowerCase()
              .includes(profileData.educationLevel.toLowerCase()));
        if (eduMatch) {
          score += 10;
        }
        matchDetails.push({ field: 'education', matched: eduMatch, points: eduMatch ? 10 : 0 });
      } else {
        score += 10;
        matchDetails.push({ field: 'education', matched: true, points: 10 });
      }

      // 7. Occupation/profile flags matching (max 10 points)
      let occupationPoints = 0;
      if (profileData.isFarmer && scheme.category === 'agriculture') {
        occupationPoints += 3;
      }
      if (profileData.isStudent && (scheme.category === 'scholarship' || scheme.category === 'education')) {
        occupationPoints += 3;
      }
      if (profileData.isEntrepreneur && scheme.category === 'business') {
        occupationPoints += 3;
      }
      if (profileData.disability && scheme.eligibilityOther?.toLowerCase().includes('disability')) {
        occupationPoints += 4;
      }
      // Cap at 10
      occupationPoints = Math.min(occupationPoints, 10);
      score += occupationPoints;
      matchDetails.push({
        field: 'occupation',
        matched: occupationPoints > 0,
        points: occupationPoints,
      });

      // Only include schemes with meaningful match score (>30%)
      const normalizedScore = Math.round((score / maxScore) * 100);
      if (normalizedScore >= 30) {
        scoredSchemes.push({
          scheme,
          score: normalizedScore,
          matchDetails,
        });
      }
    }

    // Sort by score descending
    scoredSchemes.sort((a, b) => b.score - a.score);

    return NextResponse.json({
      success: true,
      data: {
        matches: scoredSchemes.map((s) => ({
          scheme: s.scheme,
          score: s.score,
          matchDetails: s.matchDetails,
        })),
        total: scoredSchemes.length,
        profileUsed: {
          age: profileData.age,
          gender: profileData.gender,
          category: profileData.category,
          income: profileData.income,
          state: profileData.state,
          educationLevel: profileData.educationLevel,
          occupation: profileData.occupation,
          isStudent: profileData.isStudent,
          isFarmer: profileData.isFarmer,
          isEntrepreneur: profileData.isEntrepreneur,
          disability: profileData.disability,
        },
      },
    });
  } catch (error) {
    console.error('Error matching schemes:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to match schemes' },
      { status: 500 }
    );
  }
}
