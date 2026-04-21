import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/profile?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId query parameter is required' },
        { status: 400 }
      );
    }

    const profile = await db.profile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'Profile not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: profile });
  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

// POST /api/profile - Create or update profile
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userId,
      age,
      gender,
      state,
      district,
      income,
      category,
      educationLevel,
      occupation,
      disability,
      maritalStatus,
      isStudent,
      isFarmer,
      isEntrepreneur,
    } = body;

    if (!userId || !age || !gender || !state || !category) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: userId, age, gender, state, category',
        },
        { status: 400 }
      );
    }

    // Verify user exists, create if not (for demo/first-time flow)
    let user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      // Try to find by email from the body
      const email = body.email || `${userId}@yojana.gov.in`;
      const name = body.name || 'User';
      user = await db.user.create({
        data: { id: userId, email, name, phone: body.phone || null },
      });
    }

    // Upsert profile - create if not exists, update if exists
    const profile = await db.profile.upsert({
      where: { userId },
      update: {
        age,
        gender,
        state,
        district,
        income,
        category,
        educationLevel,
        occupation,
        disability: disability ?? false,
        maritalStatus,
        isStudent: isStudent ?? false,
        isFarmer: isFarmer ?? false,
        isEntrepreneur: isEntrepreneur ?? false,
      },
      create: {
        userId,
        age,
        gender,
        state,
        district,
        income,
        category,
        educationLevel,
        occupation,
        disability: disability ?? false,
        maritalStatus,
        isStudent: isStudent ?? false,
        isFarmer: isFarmer ?? false,
        isEntrepreneur: isEntrepreneur ?? false,
      },
    });

    return NextResponse.json({ success: true, data: profile });
  } catch (error) {
    console.error('Error creating/updating profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create/update profile' },
      { status: 500 }
    );
  }
}
