const axios = require('axios');

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

function buildFallbackEmail({ name, website, hasWebsite, issuesSummary }) {
  const safeName = name || 'there';

  if (hasWebsite) {
    const issues = (issuesSummary || '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    const mainIssue =
      issues[0] || 'a few opportunities to make your site even more patient-friendly';

    const subject = `Quick idea for ${safeName}'s website`;
    const body = [
      `Hi ${safeName},`,
      '',
      `I came across your clinic online and noticed ${mainIssue.toLowerCase()}. Many people check a clinic's site before deciding, so this can quietly reduce calls and bookings.`,
      '',
      'I help clinics fix these small gaps so more patients reach out and book.',
      '',
      'For example, we can make it easier to book appointments, highlight key services clearly, and ensure the site works smoothly on mobile.',
      '',
      'Would you be open to a quick idea tailored to your site?',
      '',
      'Best regards,',
      'Manikesh',
    ].join('\n');

    return { subject, body };
  }

  const subject = `Quick idea to boost your online presence`;
  const body = [
    `Hi ${safeName},`,
    '',
    'I saw your clinic listed on Google and it looks like you may not have a website yet. Many people search online before choosing a doctor, so not having a simple site can mean lost inquiries.',
    '',
    'I help clinics set up clean, mobile-friendly sites with clear contact and booking options.',
    '',
    'Even a simple one-page site with your services, photos, and a Google map can make a big difference to how many people contact you.',
    '',
    'If you like, I can share one quick idea for you to start with.',
    '',
    'Best regards,',
    'Manikesh',
  ].join('\n');

  return { subject, body };
}

function parseEmailOutput(rawText, fallback) {
  if (!rawText || !rawText.trim()) {
    return fallback;
  }

  const lines = rawText.split(/\r?\n/);
  let subjectLineIndex = -1;
  let subject = '';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line.toLowerCase().startsWith('subject:')) {
      subjectLineIndex = i;
      subject = line.replace(/^[Ss]ubject:\s*/, '').trim();
      break;
    }
  }

  if (!subject) {
    return fallback;
  }

  const bodyLines = lines.slice(subjectLineIndex + 1);
  const body = bodyLines.join('\n').trim();

  if (!body) {
    return fallback;
  }

  return { subject, body };
}

async function generateEmailForLead({
  name,
  category,
  rating,
  reviews,
  website,
  analysis,
  hasWebsite,
  issuesSummary,
  googleSummary,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing Gemini API key. Set GEMINI_API_KEY env var.');
  }

  const safeName = name || 'there';
  const safeCategory = category || 'local business';
  const safeRating = rating != null ? String(rating) : 'N/A';
  const safeReviews = reviews != null ? String(reviews) : 'N/A';
  const safeWebsite = website || '';
  const safeGoogleSummary = googleSummary || 'N/A';

  const a = analysis || {};
  const hasViewport = a.hasViewport ?? 'N/A';
  const hasBookingFeature = a.hasBookingFeature ?? 'N/A';
  const loadTime = a.loadTime != null ? `${a.loadTime} ms` : 'N/A';
  const score = a.score != null ? String(a.score) : 'N/A';

  const prompt = `You are an expert web developer helping local businesses get more customers.

Business Details:

* Name: ${safeName}
* Category: ${safeCategory}
* Rating: ${safeRating}
* Reviews: ${safeReviews}
* Website: ${safeWebsite || 'N/A'}
* Google Presence Summary: ${safeGoogleSummary}

Website Analysis (if available):

* Mobile Friendly: ${hasViewport}
* Has Booking Feature: ${hasBookingFeature}
* Load Time: ${loadTime}
* Score: ${score}/10

INSTRUCTIONS:

1. Detect case:
- If "website" exists (not empty) → WEBSITE CASE
- If "website" is empty or "N/A" → NO WEBSITE CASE

2. WEBSITE CASE:
- Mention 1–2 real issues (mobile, booking, speed, etc.) based only on the data above.
- Connect the issue to lost customers or missed bookings.
- Keep it simple, no technical jargon.

3. NO WEBSITE CASE:
- Do NOT mention website problems.
- Highlight that there is little or no online presence, even if Google rating or reviews look good.
  - Use the Google Presence Summary line when making your observation about their current visibility (for example, strong reviews but no proper website).
- Mention that this can lose customers to competitors and miss Google search traffic.
- Focus on opportunity, not criticism.

4. Email Rules:
  - Aim for roughly 120–180 words so the email feels clear and detailed, not too short.
  - Use simple English that works well in India.
  - Friendly, human tone (not corporate, not spammy).
  - Personalize with the business name.
  - Include 2–3 short, concrete suggestions that fit their situation (e.g., clearer booking button, better mobile layout, stronger presence for key treatments).
  - Do NOT use buzzwords like "cutting-edge" or "synergy".

5. Structure:
- Subject: short, curiosity-driven.
- Body:
  - Line 1: Personal observation (reviews / presence).
  - Line 2–3: Problem or missed opportunity.
  - Line 4–5: A couple of specific improvements that would help them.
  - Line 6: Soft CTA (ask permission, not pushy).

OUTPUT FORMAT (STRICT):

Subject: <subject line>

Hi <name>,

<email body>

Return ONLY the email in the exact format above.`;

  try {
    const { data } = await axios.post(
      `${GEMINI_API_URL}?key=${apiKey}`,
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }
    );

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    const fallback = buildFallbackEmail({
      name: safeName,
      website: safeWebsite,
      hasWebsite,
      issuesSummary,
    });

    const { subject, body } = parseEmailOutput(text, fallback);

    return {
      emailSubject: subject,
      emailBody: body,
    };
  } catch (err) {
    console.error('Error calling Gemini API:', err.response?.data || err.message);
    const fallback = buildFallbackEmail({
      name,
      website,
      hasWebsite,
      issuesSummary,
    });

    return {
      emailSubject: fallback.subject,
      emailBody: fallback.body,
    };
  }
}

module.exports = {
  generateEmailForLead,
};
