const path = require('node:path');
function assetPath(root, rawUrl) {
  const url = new URL(rawUrl);
  if (url.protocol !== 'ics:' || url.hostname !== 'workbook') throw new Error('Invalid app origin');
  const decoded = decodeURIComponent(url.pathname);
  if (decoded.includes('\0') || decoded.includes('\\')) throw new Error('Invalid asset path');
  const file = path.resolve(root, '.' + (decoded === '/' ? '/index.html' : decoded));
  if (!file.startsWith(path.resolve(root) + path.sep)) throw new Error('Invalid asset path');
  return file;
}
module.exports = {assetPath};
