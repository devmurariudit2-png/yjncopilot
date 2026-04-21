import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/applications/[id] - Get application detail
export async function GET(
  _request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;

    const application = await db.application.findUnique({
      where: { id },
      include: {
        scheme: true,
        tasks: {
          orderBy: { order: 'asc' },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    if (!application) {
      return NextResponse.json(
        { success: false, error: 'Application not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: application });
  } catch (error) {
    console.error('Error fetching application:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch application' },
      { status: 500 }
    );
  }
}

// PATCH /api/applications/[id] - Update application status, progress, form data
export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, progress, formData, notes } = body;

    // Verify application exists
    const existing = await db.application.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Application not found' },
        { status: 404 }
      );
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    if (status !== undefined) {
      const validStatuses = ['not_started', 'in_progress', 'submitted', 'approved', 'rejected'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { success: false, error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
          { status: 400 }
        );
      }
      updateData.status = status;

      // Set submittedAt when status changes to submitted
      if (status === 'submitted' && existing.status !== 'submitted') {
        updateData.submittedAt = new Date();
      }
    }

    if (progress !== undefined) {
      if (progress < 0 || progress > 100) {
        return NextResponse.json(
          { success: false, error: 'Progress must be between 0 and 100' },
          { status: 400 }
        );
      }
      updateData.progress = progress;
    }

    if (formData !== undefined) {
      updateData.formData = JSON.stringify(formData);
    }

    if (notes !== undefined) {
      updateData.notes = notes;
    }

    const application = await db.application.update({
      where: { id },
      data: updateData,
      include: {
        scheme: {
          select: {
            id: true,
            name: true,
            shortName: true,
            category: true,
          },
        },
        tasks: {
          orderBy: { order: 'asc' },
        },
      },
    });

    return NextResponse.json({ success: true, data: application });
  } catch (error) {
    console.error('Error updating application:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update application' },
      { status: 500 }
    );
  }
}

// DELETE /api/applications/[id] - Remove application
export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { id } = await params;

    // Verify application exists
    const existing = await db.application.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Application not found' },
        { status: 404 }
      );
    }

    await db.application.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      data: { message: 'Application deleted successfully' },
    });
  } catch (error) {
    console.error('Error deleting application:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete application' },
      { status: 500 }
    );
  }
}
