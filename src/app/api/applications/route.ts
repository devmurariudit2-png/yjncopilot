import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/applications?userId=xxx - List applications for a user
export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId query parameter is required' },
        { status: 400 }
      );
    }

    const applications = await db.application.findMany({
      where: { userId },
      include: {
        scheme: {
          select: {
            id: true,
            name: true,
            shortName: true,
            category: true,
            benefitAmount: true,
          },
        },
        tasks: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: applications });
  } catch (error) {
    console.error('Error fetching applications:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch applications' },
      { status: 500 }
    );
  }
}

// POST /api/applications - Create new application
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, schemeId, formData, notes } = body;

    if (!userId || !schemeId) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: userId, schemeId' },
        { status: 400 }
      );
    }

    // Verify user exists
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Verify scheme exists
    const scheme = await db.scheme.findUnique({ where: { id: schemeId } });
    if (!scheme) {
      return NextResponse.json(
        { success: false, error: 'Scheme not found' },
        { status: 404 }
      );
    }

    // Check if application already exists for this user-scheme combo
    const existingApplication = await db.application.findFirst({
      where: { userId, schemeId },
    });

    if (existingApplication) {
      return NextResponse.json(
        { success: false, error: 'Application already exists for this scheme' },
        { status: 409 }
      );
    }

    const application = await db.application.create({
      data: {
        userId,
        schemeId,
        status: 'not_started',
        progress: 0,
        formData: formData ? JSON.stringify(formData) : null,
        notes: notes || null,
      },
      include: {
        scheme: {
          select: {
            id: true,
            name: true,
            shortName: true,
            category: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, data: application }, { status: 201 });
  } catch (error) {
    console.error('Error creating application:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create application' },
      { status: 500 }
    );
  }
}
