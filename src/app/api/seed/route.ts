import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { schemesData } from '@/data/schemes';

// POST /api/seed - Seed the database with mock scheme data
export async function POST() {
  try {
    // Check if schemes already exist (idempotent)
    const existingCount = await db.scheme.count();

    if (existingCount > 0) {
      return NextResponse.json({
        success: true,
        data: {
          message: `Database already has ${existingCount} schemes. Skipping seed.`,
          existingCount,
        },
      });
    }

    // Create a demo user if none exists
    let demoUser = await db.user.findFirst({
      where: { email: 'demo@yojana.gov.in' },
    });

    if (!demoUser) {
      demoUser = await db.user.create({
        data: {
          email: 'demo@yojana.gov.in',
          name: 'Demo User',
          phone: '9999999999',
        },
      });
    }

    // Create demo profile if none exists
    const existingProfile = await db.profile.findUnique({
      where: { userId: demoUser.id },
    });

    if (!existingProfile) {
      await db.profile.create({
        data: {
          userId: demoUser.id,
          age: 28,
          gender: 'Male',
          state: 'UP',
          district: 'Lucknow',
          income: 300000,
          category: 'OBC',
          educationLevel: 'Graduate',
          occupation: 'Farmer',
          disability: false,
          maritalStatus: 'Single',
          isStudent: false,
          isFarmer: true,
          isEntrepreneur: false,
        },
      });
    }

    // Seed schemes
    const createdSchemes = await Promise.all(
      schemesData.map((scheme) =>
        db.scheme.create({
          data: {
            name: scheme.name,
            nameHindi: scheme.nameHindi || null,
            shortName: scheme.shortName || null,
            ministry: scheme.ministry,
            category: scheme.category,
            targetAudience: scheme.targetAudience,
            description: scheme.description,
            descriptionHindi: scheme.descriptionHindi || null,
            benefits: scheme.benefits,
            eligibilityAge: scheme.eligibilityAge || null,
            eligibilityGender: scheme.eligibilityGender || null,
            eligibilityCategory: scheme.eligibilityCategory || null,
            eligibilityIncome: scheme.eligibilityIncome || null,
            eligibilityState: scheme.eligibilityState || null,
            eligibilityEducation: scheme.eligibilityEducation || null,
            eligibilityOther: scheme.eligibilityOther || null,
            documentsRequired: scheme.documentsRequired,
            applicationProcess: scheme.applicationProcess,
            applicationUrl: scheme.applicationUrl || null,
            deadline: scheme.deadline ? new Date(scheme.deadline) : null,
            isOngoing: scheme.isOngoing ?? false,
            benefitAmount: scheme.benefitAmount || null,
            stateSpecific: scheme.stateSpecific ?? false,
            states: scheme.states || null,
            tags: scheme.tags || null,
            sourceUrl: scheme.sourceUrl || null,
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      data: {
        message: 'Database seeded successfully',
        schemesCreated: createdSchemes.length,
        demoUser: {
          id: demoUser.id,
          email: demoUser.email,
        },
      },
    });
  } catch (error) {
    console.error('Error seeding database:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to seed database' },
      { status: 500 }
    );
  }
}
