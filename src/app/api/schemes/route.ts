import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// GET /api/schemes - List schemes with optional filters and pagination
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get('category');
    const state = searchParams.get('state');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);

    const skip = (page - 1) * limit;

    // Build where clause with filters
    const where: Prisma.SchemeWhereInput = {};

    if (category) {
      where.category = category;
    }

    if (state) {
      where.OR = [
        { stateSpecific: false },
        {
          stateSpecific: true,
          states: { contains: state },
        },
      ];
    }

    if (search) {
      const searchFilter: Prisma.SchemeWhereInput = {
        OR: [
          { name: { contains: search } },
          { nameHindi: { contains: search } },
          { shortName: { contains: search } },
          { description: { contains: search } },
          { ministry: { contains: search } },
          { tags: { contains: search } },
          { targetAudience: { contains: search } },
        ],
      };

      // Combine with existing filters
      if (where.OR) {
        // If we already have state OR filter, we need AND combination
        const stateFilter = where.OR;
        delete where.OR;
        where.AND = [{ OR: stateFilter }, searchFilter];
      } else {
        where.OR = searchFilter.OR;
      }
    }

    const [schemes, total] = await Promise.all([
      db.scheme.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.scheme.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        schemes,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching schemes:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch schemes' },
      { status: 500 }
    );
  }
}
