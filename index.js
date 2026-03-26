require('dotenv').config();

const { getLeads } = require('./scraper/maps_scraper');
const { analyzeWebsite } = require('./analyzer/website_analyzer');
const { generateEmailForLead } = require('./ai/gemini_generator');
const { exportToCsv } = require('./export/export_csv');
const { exportToJson } = require('./export/export_json');
const { delay } = require('./utils/delay');

function analyzeGoogleListing(lead) {
  const rating = lead.rating != null ? Number(lead.rating) : null;
  const reviews = lead.reviews != null ? Number(lead.reviews) : 0;

  let score = 5;
  const parts = [];

  if (rating == null || Number.isNaN(rating)) {
    parts.push('No Google rating visible');
    score -= 1;
  } else if (rating >= 4.5) {
    parts.push(`Strong rating (${rating})`);
    score += 2;
  } else if (rating >= 4.0) {
    parts.push(`Good rating (${rating})`);
    score += 1;
  } else if (rating >= 3.5) {
    parts.push(`Average rating (${rating})`);
  } else {
    parts.push(`Low rating (${rating})`);
    score -= 2;
  }

  if (!reviews || Number.isNaN(reviews)) {
    parts.push('No Google reviews yet');
    score -= 1;
  } else if (reviews < 10) {
    parts.push(`${reviews} reviews (early stage presence)`);
  } else if (reviews < 50) {
    parts.push(`${reviews} reviews (decent presence)`);
    score += 1;
  } else if (reviews < 200) {
    parts.push(`${reviews} reviews (strong presence)`);
    score += 2;
  } else {
    parts.push(`${reviews}+ reviews (very strong presence)`);
    score += 3;
  }

  if (score > 10) score = 10;
  if (score < 1) score = 1;

  return {
    googleScore: score,
    googleSummary: parts.join('; '),
  };
}

async function run() {
  const keyword = process.argv[2] || 'dentists';
  const location = process.argv[3] || 'Bangalore';

  console.log(`Fetching leads for "${keyword}" in "${location}"...`);

  const leads = await getLeads(keyword, location, 30);

  console.log(`Fetched ${leads.length} leads from Google Maps.`);

  const uniqueByName = new Map();
  for (const lead of leads) {
    if (!uniqueByName.has(lead.name)) {
      uniqueByName.set(lead.name, lead);
    }
  }

  const dedupedLeads = Array.from(uniqueByName.values());
  console.log(`After de-duplication: ${dedupedLeads.length} leads.`);

  const processed = [];
  const allLeads = [];

  for (const lead of dedupedLeads) {
    const hasWebsite = !!lead.website;
    let analysis = null;
    let issuesSummary = 'No website found from Google Maps details';
    let googlePresence = null;

    if (hasWebsite) {
      console.log(`Analyzing website for ${lead.name}: ${lead.website}`);
      analysis = await analyzeWebsite(lead.website);

      const issuesSummaryParts = [];
      if (!analysis.hasViewport) issuesSummaryParts.push('No mobile viewport');
      if (!analysis.hasMetaDescription) issuesSummaryParts.push('Missing meta description');
      if (!analysis.hasBookingFeature) issuesSummaryParts.push('No clear booking/online appointment option');
      if (!analysis.hasPhone) issuesSummaryParts.push('No clear phone number for calls');
      if (!analysis.hasEmail) issuesSummaryParts.push('No email or contact form visible');
      if (!analysis.hasAddress) issuesSummaryParts.push('Clinic address not clearly shown');
      if (!analysis.hasMapEmbed) issuesSummaryParts.push('No map or directions section');
      if (!analysis.hasReviewsSection) issuesSummaryParts.push('No patient reviews/testimonials section');
      if (!analysis.isDentalSite) issuesSummaryParts.push('Website content not clearly focused on the clinic services');
      if (analysis.loadTime > 3000) issuesSummaryParts.push(`Slow load (${analysis.loadTime} ms)`);
      if (analysis.error) issuesSummaryParts.push(analysis.error);

      issuesSummary =
        issuesSummaryParts.length > 0
          ? issuesSummaryParts.join('; ')
          : 'Core clinic website basics look good: contact, booking, and trust signals are present.';
    } else {
      console.log(`No website for ${lead.name}, analysing Google rating & reviews and generating email based on listing only.`);
      googlePresence = analyzeGoogleListing(lead);
      if (googlePresence && googlePresence.googleSummary) {
        issuesSummary = `No website found from Google Maps details; ${googlePresence.googleSummary}`;
      }
    }

    console.log(`Generating outreach email for ${lead.name}...`);
    const { emailSubject, emailBody } = await generateEmailForLead({
      name: lead.name,
      category: keyword,
      rating: lead.rating,
      reviews: lead.reviews,
      website: lead.website || '',
      analysis,
      hasWebsite,
      issuesSummary,
      googleSummary: googlePresence ? googlePresence.googleSummary : null,
    });

    const enrichedLead = {
      name: lead.name,
      address: lead.address,
      website: lead.website || '',
      ownerName: analysis && analysis.ownerName ? analysis.ownerName : null,
      rating: lead.rating ?? null,
      reviews: lead.reviews ?? null,
      score: analysis ? analysis.score : googlePresence ? googlePresence.googleScore : null,
      issuesSummary,
      google_score: googlePresence ? googlePresence.googleScore : null,
      google_summary: googlePresence ? googlePresence.googleSummary : null,
      message: emailBody,
      email_subject: emailSubject,
      email_body: emailBody,
      hasWebsite,
    };

    if (hasWebsite) {
      processed.push(enrichedLead);
    }
    allLeads.push(enrichedLead);

    await delay(1000);
  }

  console.log(`\nProcessed ${processed.length} leads with websites out of ${dedupedLeads.length} total. Exporting all leads (including those without websites) to CSV and JSON...`);
  exportToCsv(allLeads, 'leads.csv');
  exportToJson(allLeads, 'output.json');

  console.log('Done.');
}

run().catch((err) => {
  console.error('Fatal error in pipeline:', err.message);
  process.exit(1);
});
