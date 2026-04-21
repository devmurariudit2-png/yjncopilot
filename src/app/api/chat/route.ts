import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';
import { db } from '@/lib/db';

const SYSTEM_PROMPT = `You are Yojana Copilot, an AI assistant specialized in Indian government schemes. You help users:
1. Find relevant schemes based on their profile
2. Understand eligibility criteria in simple language
3. Guide them through application processes
4. Answer questions about schemes, benefits, and documents needed

Always respond in a helpful, simple language. Use Hindi (Devanagari) when the user asks in Hindi.
Be specific about scheme names, benefit amounts, and application steps.
If you're unsure about specific details, suggest the user verify on the official scheme portal.`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, userId, schemeId } = body as {
      message: string;
      userId: string;
      schemeId?: string;
    };

    if (!message || !userId) {
      return NextResponse.json(
        { success: false, error: 'message and userId are required' },
        { status: 400 }
      );
    }

    // Build context-aware system prompt
    let contextPrompt = SYSTEM_PROMPT;

    // Add user profile context if available
    try {
      const profile = await db.profile.findUnique({
        where: { userId },
        include: { user: true },
      });

      if (profile) {
        contextPrompt += `\n\nUser Profile Context:
- Name: ${profile.user.name}
- Age: ${profile.age}
- Gender: ${profile.gender}
- State: ${profile.state}${profile.district ? `, District: ${profile.district}` : ''}
- Category: ${profile.category}
- Income: ${profile.income ? `₹${profile.income.toLocaleString('en-IN')} annually` : 'Not specified'}
- Education: ${profile.educationLevel || 'Not specified'}
- Occupation: ${profile.occupation || 'Not specified'}
- Is Student: ${profile.isStudent ? 'Yes' : 'No'}
- Is Farmer: ${profile.isFarmer ? 'Yes' : 'No'}
- Is Entrepreneur: ${profile.isEntrepreneur ? 'Yes' : 'No'}
- Disability: ${profile.disability ? 'Yes' : 'No'}

Use this profile information to give personalized scheme recommendations and eligibility assessments.`;
      }
    } catch {
      // Profile lookup failed, continue without profile context
    }

    // Add scheme context if schemeId is provided
    if (schemeId) {
      try {
        const scheme = await db.scheme.findUnique({
          where: { id: schemeId },
        });

        if (scheme) {
          contextPrompt += `\n\nCurrent Scheme Context (user is viewing this scheme):
- Name: ${scheme.name}${scheme.nameHindi ? ` (${scheme.nameHindi})` : ''}
- Ministry: ${scheme.ministry}
- Category: ${scheme.category}
- Target Audience: ${scheme.targetAudience}
- Description: ${scheme.description}
- Benefits: ${scheme.benefits}${scheme.benefitAmount ? ` (Amount: ${scheme.benefitAmount})` : ''}
- Eligibility Age: ${scheme.eligibilityAge || 'Any'}
- Eligibility Gender: ${scheme.eligibilityGender || 'Any'}
- Eligibility Category: ${scheme.eligibilityCategory || 'Any'}
- Eligibility Income: ${scheme.eligibilityIncome || 'Any'}
- Eligibility State: ${scheme.eligibilityState || 'Any'}${scheme.stateSpecific ? ` (States: ${scheme.states})` : ''}
- Documents Required: ${scheme.documentsRequired}
- Application Process: ${scheme.applicationProcess}${scheme.applicationUrl ? `\n- Apply at: ${scheme.applicationUrl}` : ''}

Help the user understand this scheme, check their eligibility, and guide them through the application process.`;
        }
      } catch {
        // Scheme lookup failed, continue without scheme context
      }
    }

    // Call LLM API
    const apiKey = process.env.ZAI_API_KEY;

    if (!apiKey) {
      // Fallback response when API key is not configured
      const fallbackResponse = generateFallbackResponse(message, schemeId);

      // Store the interaction
      let interactionId = 'local-' + Date.now();
      try {
        const interaction = await db.aIInteraction.create({
          data: {
            userId,
            type: 'chat',
            query: message,
            response: fallbackResponse,
            context: schemeId ? JSON.stringify({ schemeId }) : null,
          },
        });
        interactionId = interaction.id;
      } catch {
        // DB write failed, use local ID
      }

      return NextResponse.json({
        success: true,
        data: {
          response: fallbackResponse,
          interactionId,
        },
      });
    }

    const zai = await ZAI.create();
    const llmResponse = await zai.chat.completions.create({
      model: 'glm-5-turbo',
      messages: [
        { role: 'system', content: contextPrompt },
        { role: 'user', content: message },
      ],
      temperature: 0.7,
      max_tokens: 2048,
    });

    const aiResponse =
      llmResponse.choices?.[0]?.message?.content ??
      'I apologize, but I was unable to generate a response. Please try again.';

    // Store the interaction
    let interactionId = 'local-' + Date.now();
    try {
      const interaction = await db.aIInteraction.create({
        data: {
          userId,
          type: 'chat',
          query: message,
          response: aiResponse,
          context: schemeId ? JSON.stringify({ schemeId }) : null,
        },
      });
      interactionId = interaction.id;
    } catch {
      // DB write failed, use local ID
    }

    return NextResponse.json({
      success: true,
      data: {
        response: aiResponse,
        interactionId,
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process chat message' },
      { status: 500 }
    );
  }
}

/**
 * Generate a helpful fallback response when the LLM API is not available
 */
function generateFallbackResponse(message: string, schemeId?: string): string {
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes('eligible') ||
    lowerMessage.includes('eligibility') ||
    lowerMessage.includes('qualify')
  ) {
    return `To check your eligibility for government schemes, I recommend:

1. **Complete your profile** - Fill in your age, income, category, state, and education details so I can match you with the right schemes.

2. **Use the Scheme Matching feature** - Go to the Schemes section and click "Find My Schemes" to get personalized recommendations.

3. **Check individual scheme pages** - Each scheme lists its eligibility criteria clearly.

Would you like me to help you understand any specific scheme's eligibility requirements?`;
  }

  if (
    lowerMessage.includes('pm awas') ||
    lowerMessage.includes('housing') ||
    lowerMessage.includes('awas yojana')
  ) {
    return `**PM Awas Yojana (पीएम आवास योजना)**

This is a flagship housing scheme by the Government of India.

**Key Details:**
- **Benefit:** Subsidy on home loan interest (up to ₹2.67 lakh)
- **Eligibility:** Economically Weaker Sections (EWS), Low Income Groups (LIG), Middle Income Groups (MIG)
- **Income Criteria:** EWS/LIG up to ₹6 lakh, MIG-I up to ₹12 lakh, MIG-II up to ₹18 lakh
- **Documents:** Aadhaar, Income Certificate, Caste Certificate (if applicable), Bank Passbook

**How to Apply:**
1. Visit the official portal: pmaymis.gov.in
2. Register with your Aadhaar number
3. Fill in the application form
4. Submit required documents

Would you like to check your eligibility for this scheme?`;
  }

  if (
    lowerMessage.includes('pm kisan') ||
    lowerMessage.includes('kisan') ||
    lowerMessage.includes('farmer')
  ) {
    return `**PM Kisan Samman Nidhi (पीएम किसान सम्मान निधि)**

This scheme provides income support to farmer families.

**Key Details:**
- **Benefit:** ₹6,000 per year in 3 installments of ₹2,000 each
- **Eligibility:** All landholding farmer families
- **Exclusions:** Institutional landholders, former/retired government employees

**Documents Needed:**
- Aadhaar Card
- Land Records/Ownership documents
- Bank Passbook (for DBT)
- Ration Card

**How to Apply:**
1. Visit pmkisan.gov.in
2. Click "New Farmer Registration"
3. Enter Aadhaar and land details
4. Verify and submit

Shall I help you start an application?`;
  }

  if (
    lowerMessage.includes('document') ||
    lowerMessage.includes('papers') ||
    lowerMessage.includes('certificate')
  ) {
    return `**Common Documents Required for Government Schemes:**

📄 **Identity Documents:**
- Aadhaar Card (most commonly required)
- PAN Card
- Voter ID

📋 **Category & Income:**
- Caste Certificate (for SC/ST/OBC schemes)
- Income Certificate
- BPL Card (for poverty alleviation schemes)

🎓 **Education:**
- Mark sheets and Degree certificates
- Bonafide certificate (for students)

🏠 **Property & Land:**
- Land records (for agricultural schemes)
- Domicile Certificate

💳 **Banking:**
- Bank Passbook (for Direct Benefit Transfer)

You can upload and manage your documents in the Documents section. Would you like help with a specific scheme's document requirements?`;
  }

  if (
    lowerMessage.includes('apply') ||
    lowerMessage.includes('application') ||
    lowerMessage.includes('process')
  ) {
    return `**General Application Process for Government Schemes:**

1️⃣ **Check Eligibility** - Use our scheme matching tool to find schemes you qualify for.

2️⃣ **Gather Documents** - Each scheme page lists the required documents. Upload them in the Documents section.

3️⃣ **Fill Application Form** - Use our Form Assistant for step-by-step guidance.

4️⃣ **Submit Application** - Apply through the official portal or common service center.

5️⃣ **Track Status** - Monitor your application in the "My Applications" section.

**Tips for Successful Applications:**
- Keep all documents scanned and ready
- Ensure your profile is complete and accurate
- Apply before the deadline
- Double-check all information before submission

Would you like help with applying for a specific scheme?`;
  }

  if (schemeId) {
    return `I'd be happy to help you with this scheme! You can:

1. **Check eligibility** - I can help you understand if you qualify based on your profile
2. **Understand benefits** - Learn about the financial assistance and other benefits
3. **Prepare documents** - Get a checklist of required documents
4. **Start application** - Use the Form Assistant to begin your application

What would you like to know specifically?`;
  }

  return `Hello! I'm Yojana Copilot, your AI assistant for Indian government schemes. I can help you:

🔍 **Find Schemes** - Discover schemes you're eligible for based on your profile
📋 **Understand Eligibility** - Get clear explanations of who qualifies
📝 **Apply for Schemes** - Step-by-step guidance through applications
📄 **Document Help** - Know what documents you need and how to get them
💰 **Learn About Benefits** - Understand the financial assistance available

You can ask me about specific schemes like PM Awas Yojana, PM Kisan, Ayushman Bharat, or any other government scheme.

What would you like help with today?`;
}
