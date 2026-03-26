const fs = require('fs');
const path = require('path');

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

function exportToJson(data, outputFile = 'output.json') {
  const fullPath = getNextAvailablePath(outputFile);
  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Exported JSON for ${data.length} items to ${fullPath}`);
}

module.exports = {
  exportToJson,
};
