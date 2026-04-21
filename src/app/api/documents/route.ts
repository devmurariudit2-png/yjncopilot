import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/documents?userId=xxx - List documents for user
export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId query parameter is required' },
        { status: 400 }
      );
    }

    const documents = await db.document.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    // Omit fileData from list response for performance
    const sanitized = documents.map(({ fileData, ...doc }) => ({
      ...doc,
      hasFile: !!fileData,
    }));

    return NextResponse.json({ success: true, data: sanitized });
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

// POST /api/documents - Upload document (store base64 in fileData for demo)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, name, type, fileData, fileUrl, mimeType, size, extractedData } = body;

    if (!userId || !name || !type) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: userId, name, type' },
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

    const document = await db.document.create({
      data: {
        userId,
        name,
        type,
        fileData: fileData || null,
        fileUrl: fileUrl || null,
        mimeType: mimeType || null,
        size: size || null,
        extractedData: extractedData ? JSON.stringify(extractedData) : null,
      },
    });

    // Return without fileData in response
    const { fileData: _, ...responseDoc } = document;

    return NextResponse.json({ success: true, data: responseDoc }, { status: 201 });
  } catch (error) {
    console.error('Error uploading document:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to upload document' },
      { status: 500 }
    );
  }
}
