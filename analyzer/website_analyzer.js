const axios = require('axios');
const cheerio = require('cheerio');

async function analyzeWebsite(url, timeoutMs = 8000) {
  const start = Date.now();
  let html;

  try {
    const response = await axios.get(url, { timeout: timeoutMs });
    html = response.data;
  } catch (err) {
    console.error(`Error fetching website ${url}:`, err.message);
    return {
      hasViewport: false,
      hasMetaDescription: false,
      missingAltCount: 0,
      hasBookingFeature: false,
      loadTime: timeoutMs,
      score: 3,
      error: 'Failed to load website',
    };
  }

  const loadTime = Date.now() - start;

  const $ = cheerio.load(html || '');

  const hasViewport = $('meta[name="viewport"]').length > 0;
  const hasMetaDescription = $('meta[name="description"]').length > 0;
  const bodyTextFull = $('body').text() || '';
  const bodyText = bodyTextFull.toLowerCase();

  const hasBookingFeature =
    bodyText.includes('booking') ||
    bodyText.includes('appointment') ||
    bodyText.includes('book now') ||
    bodyText.includes('schedule');

  const hasPhone =
    $('a[href^="tel:"]').length > 0 ||
    /\+?\d[\d\s().-]{7,}/.test(bodyTextFull);

  const hasEmail =
    $('a[href^="mailto:"]').length > 0 ||
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(bodyTextFull);

  const hasAddress =
    bodyText.includes('address') ||
    bodyText.includes('location') ||
    bodyText.includes('bengaluru') ||
    bodyText.includes('bangalore');

  const hasMapEmbed =
    $('iframe[src*="google.com/maps"]').length > 0 ||
    $('a[href*="google.com/maps"]').length > 0;

  const hasReviewsSection =
    bodyText.includes('testimonials') ||
    bodyText.includes('reviews') ||
    bodyText.includes('what our patients say');

  const isDentalSite =
    bodyText.includes('dental') ||
    bodyText.includes('dentist') ||
    bodyText.includes('teeth') ||
    bodyText.includes('orthodontic');

  // Heuristic owner name extraction, e.g. "Dr. John Doe"
  let ownerName = null;
  const ownerMatch = bodyTextFull.match(/Dr\.\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/);
  if (ownerMatch) {
    ownerName = ownerMatch[0].trim();
  }

  let score = 10;
  if (!hasViewport) score -= 2;
  if (!hasMetaDescription) score -= 1;
  if (loadTime > 3000) score -= 2;
  if (!hasBookingFeature) score -= 2;
  if (!hasPhone) score -= 2;
  if (!hasEmail) score -= 1;
  if (!hasAddress) score -= 1;
  if (!hasMapEmbed) score -= 1;
  if (!hasReviewsSection) score -= 1;
  if (!isDentalSite) score -= 2;
  if (score < 1) score = 1;

  return {
    hasViewport,
    hasMetaDescription,
    hasBookingFeature,
    hasPhone,
    hasEmail,
    hasAddress,
    hasMapEmbed,
    hasReviewsSection,
    isDentalSite,
    ownerName,
    loadTime,
    score,
  };
}

module.exports = {
  analyzeWebsite,
};
