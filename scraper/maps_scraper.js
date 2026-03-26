const axios = require('axios');

const GOOGLE_MAPS_BASE_URL = 'https://maps.googleapis.com/maps/api/place';

async function fetchPlaces(keyword, location, apiKey, maxResults = 20) {
  if (!apiKey) {
    throw new Error('Missing Google Maps API key. Set GOOGLE_MAPS_API_KEY env var.');
  }

  const query = `${keyword} in ${location}`;
  const url = `${GOOGLE_MAPS_BASE_URL}/textsearch/json`;

  const results = [];
  let pageToken = undefined;

  try {
    while (results.length < maxResults) {
      const params = {
        query,
        key: apiKey,
      };
      if (pageToken) params.pagetoken = pageToken;

      const { data } = await axios.get(url, { params });

      if (!data.results) break;

      for (const place of data.results) {
        if (results.length >= maxResults) break;
        results.push({
          name: place.name,
          address: place.formatted_address,
          rating: place.rating || null,
          reviews: place.user_ratings_total || null,
          place_id: place.place_id,
        });
      }

      if (!data.next_page_token || results.length >= maxResults) {
        break;
      }

      pageToken = data.next_page_token;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }

    return results;
  } catch (err) {
    console.error('Error fetching places from Google Maps:', err.message);
    throw err;
  }
}

async function fetchPlaceWebsite(placeId, apiKey) {
  if (!apiKey) {
    throw new Error('Missing Google Maps API key. Set GOOGLE_MAPS_API_KEY env var.');
  }

  const url = `${GOOGLE_MAPS_BASE_URL}/details/json`;

  try {
    const { data } = await axios.get(url, {
      params: {
        place_id: placeId,
        fields: 'website',
        key: apiKey,
      },
    });

    return data.result && data.result.website ? data.result.website : null;
  } catch (err) {
    console.error('Error fetching place details:', err.message);
    return null;
  }
}

async function getLeads(keyword, location, maxResults = 20) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  const places = await fetchPlaces(keyword, location, apiKey, maxResults);

  const leads = [];

  for (const place of places) {
    const website = await fetchPlaceWebsite(place.place_id, apiKey);
    leads.push({
      name: place.name,
      address: place.address,
      rating: place.rating,
      reviews: place.reviews,
      website,
    });
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  return leads;
}

module.exports = {
  getLeads,
};
