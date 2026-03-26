const fs = require('fs');
const path = require('path');

function escapeCsvValue(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function getNextAvailablePath(outputFile) {
  const baseFullPath = path.resolve(process.cwd(), outputFile);
  if (!fs.existsSync(baseFullPath)) {
    return baseFullPath;
  }

  const ext = path.extname(outputFile);
  const baseName = path.basename(outputFile, ext);
  let counter = 1;

  while (true) {
    const candidateName = `${baseName}${counter}${ext}`;
    const candidatePath = path.resolve(process.cwd(), candidateName);
    if (!fs.existsSync(candidatePath)) {
      return candidatePath;
    }
    counter += 1;
  }
}

function exportToCsv(leads, outputFile = 'leads.csv') {
  const headers = [
    'Name',
    'Address',
    'Website',
    'Score',
    'Issues Summary',
    'Outreach Message',
    'Subject',
    'Email',
  ];

  const lines = [];
  lines.push(headers.map(escapeCsvValue).join(','));

  for (const lead of leads) {
    const row = [
      lead.name,
      lead.address,
      lead.website,
      lead.score,
      lead.issuesSummary,
      lead.message,
      lead.email_subject,
      lead.email_body,
    ];
    lines.push(row.map(escapeCsvValue).join(','));
  }

  const csvContent = lines.join('\n');
  const fullPath = getNextAvailablePath(outputFile);
  fs.writeFileSync(fullPath, csvContent, 'utf8');
  console.log(`Exported ${leads.length} leads to ${fullPath}`);
}

module.exports = {
  exportToCsv,
};
