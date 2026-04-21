import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { schemesData } from '@/data/schemes';

// POST /api/seed - Seed the database with mock scheme data
export async function POST() {
  try {
    // Create a demo user if none exists (use consistent id for the app)
    const DEMO_USER_ID = 'demo-user-001';
    let demoUser = await db.user.findUnique({
      where: { id: DEMO_USER_ID },
    });

    if (!demoUser) {
      // Also check by email in case user exists with auto-generated id
      const existingByEmail = await db.user.findFirst({
        where: { email: 'demo@yojana.gov.in' },
      });

      if (existingByEmail) {
        demoUser = existingByEmail;
      } else {
        demoUser = await db.user.create({
          data: {
            id: DEMO_USER_ID,
            email: 'demo@yojana.gov.in',
            name: 'Demo User',
            phone: '9999999999',
          },
        });
      }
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

    // Seed schemes (idempotent)
    const existingSchemeCount = await db.scheme.count();
    let schemesCreated = 0;

    if (existingSchemeCount === 0) {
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
      schemesCreated = createdSchemes.length;
    }

    // Seed demo notifications (idempotent)
    const existingNotifications = await db.notification.count({
      where: { userId: demoUser.id },
    });

    let notificationsCreated = 0;
    if (existingNotifications === 0) {
      const demoNotifications = [
        {
          title: 'PM Awas Yojana deadline approaching',
          message: 'The application deadline for PM Awas Yojana is approaching soon. Submit your application before the last date to avail housing benefits.',
          type: 'deadline' as const,
          isRead: false,
        },
        {
          title: 'Your application has been received',
          message: 'Your application for PM Kisan Samman Nidhi has been successfully received and is under review. You will be notified once it is processed.',
          type: 'status_update' as const,
          isRead: false,
        },
        {
          title: "Don't forget to upload your income certificate",
          message: 'To complete your profile and improve scheme matching, please upload your income certificate. This helps verify your eligibility for income-based schemes.',
          type: 'reminder' as const,
          isRead: false,
        },
        {
          title: 'New scheme available: PM Vishwakarma Yojana',
          message: 'A new scheme PM Vishwakarma Yojana is now available for traditional artisans and craftspeople. Check your eligibility and apply today!',
          type: 'info' as const,
          isRead: true,
        },
        {
          title: 'PM Kisan Yojana application deadline in 5 days',
          message: 'Only 5 days left to apply for PM Kisan Samman Nidhi Yojana. Get ₹6,000 per year in three installments. Apply now!',
          type: 'deadline' as const,
          isRead: false,
        },
        {
          title: 'Complete your profile for better scheme matching',
          message: 'Your profile is incomplete. Adding your education, occupation, and income details helps us find the most relevant schemes for you.',
          type: 'reminder' as const,
          isRead: true,
        },
      ];

      const now = new Date();
      const createdNotifs = await Promise.all(
        demoNotifications.map((notif, index) =>
          db.notification.create({
            data: {
              userId: demoUser.id,
              title: notif.title,
              message: notif.message,
              type: notif.type,
              isRead: notif.isRead,
              createdAt: new Date(now.getTime() - index * 3600000), // stagger by 1 hour each
            },
          })
        )
      );
      notificationsCreated = createdNotifs.length;
    }

    return NextResponse.json({
      success: true,
      data: {
        message: 'Database seeded successfully',
        schemesCreated,
        notificationsCreated,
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
