const fs = require('fs');
fetch('https://api.aladhan.com/v1/asmaAlHusna').then(r => r.json()).then(({ data }) => {
  if (data.length !== 99) throw new Error('Expected 99 names, got ' + data.length);
  fs.mkdirSync('www/data', { recursive: true });
  fs.writeFileSync('www/data/names.json', JSON.stringify(data.map(n => [n.name, n.transliteration, n.en.meaning])));
}).catch(e => console.warn('99 names not saved:', e.message));
