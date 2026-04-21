import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/schemes/[id] - Get scheme by ID
export async function GET(
  _request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;

    const scheme = await db.scheme.findUnique({
      where: { id },
      include: {
        applications: {
          select: {
            id: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });

    if (!scheme) {
      return NextResponse.json(
        { success: false, error: 'Scheme not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: scheme });
  } catch (error) {
    console.error('Error fetching scheme:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch scheme' },
      { status: 500 }
    );
  }
}
