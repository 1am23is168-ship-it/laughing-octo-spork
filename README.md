# Local Client Hunter (Backend)

This backend script finds local businesses from Google Maps, analyses their online presence, generates personalized outreach emails using Gemini, and exports results to CSV and JSON files.

## 1. Setup

1. Install Node.js (v18+ recommended).
2. In a terminal, go to the backend folder:
   - `cd backend`
3. Install dependencies:
   - `npm install`
4. Create a `.env` file in the backend folder with your keys:
   - `GOOGLE_MAPS_API_KEY=your_google_maps_key_here`
   - `GEMINI_API_KEY=your_gemini_key_here`

## 2. Running the script

From the backend folder:

- Basic usage (default dentists in Bangalore):
  - `node index.js`
- With your own niche and city:
  - `node index.js "dermatologists" "Bangalore"`
  - `node index.js "cosmetic clinic" "Bangalore"`
  - `node index.js "aesthetic clinic" "Bangalore"`
  - `node index.js "interior designers" "Bangalore"`

You can replace the first argument with any business keyword (e.g. `dentists`, `plumbers`, `interior designers`) and the second with any city/area.

## 3. What the script does

For each run:

- Uses Google Maps Places API to fetch businesses that match your keyword and location.
- Fetches each website (if available) and analyses:
  - Mobile friendliness
  - Meta description
  - Contact and booking options
  - Address, map, and review/testimonial sections
  - Overall website score (1–10)
- If there is no website, it analyses Google rating and review count instead and builds a Google presence score.
- Sends the business and analysis data to Gemini and generates a detailed cold email (subject + body) tailored to their situation.
- Saves all leads (with and without websites) including the email in CSV and JSON.

## 4. Outputs

All output files are written into the backend folder:

- CSV
  - Base name: `leads.csv`
  - Auto-increments: `leads1.csv`, `leads2.csv`, `leads3.csv`, ...
  - Columns include: name, address, website, score, issues summary, outreach message, email subject, email body.

- JSON
  - Base name: `output.json`
  - Auto-increments: `output1.json`, `output2.json`, `output3.json`, ...
  - Each item has:
    - Business details: name, address, website, rating, reviews.
    - Website analysis (if any): score, issues summary, owner name.
    - Google-only analysis for no-website leads: google_score, google_summary.
    - Email fields: email_subject, email_body, message, hasWebsite.

## 5. Typical workflow

1. Pick a niche and city you want to target.
2. Run the script with the right keyword and location.
3. Open the latest `output*.json` to inspect leads and emails.
4. Open the latest `leads*.csv` in Excel/Sheets to filter/sort and send emails from your preferred tool.

## 6. Notes

- Be mindful of Google Maps API usage limits and billing.
- Gemini responses are parsed into a strict "Subject + email body" format with a fixed sign-off: `Best regards,` followed by `Manikesh`.
- You can run the script multiple times with different niches/locations; new CSV/JSON files will be created without overwriting previous runs.
