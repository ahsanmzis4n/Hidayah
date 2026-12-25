// Downloads the Quran once at build time so the app reads it offline. Text is stored unmodified.
const fs = require('fs');
const get = async id => {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`https://api.alquran.cloud/v1/quran/${id}`);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return (await r.json()).data.surahs;
    } catch (e) { if (i === 4) throw e; await new Promise(s => setTimeout(s, i * 5000)); }
  }
};
(async () => {
  const [ar, en, bn] = [await get('quran-uthmani'), await get('en.pickthall'), await get('bn.bengali')];
  const surahs = ar.map((s, i) => ({
    n: s.number, name: s.englishName, arName: s.name,
    ayahs: s.ayahs.map((a, j) => [a.text, en[i].ayahs[j].text, bn[i].ayahs[j].text, a.juz])
  }));
  const count = surahs.reduce((t, s) => t + s.ayahs.length, 0);
  if (surahs.length !== 114 || count !== 6236) throw new Error(`Incomplete Quran: ${surahs.length} surahs, ${count} ayahs`);
  fs.mkdirSync('www/data', { recursive: true });
  fs.writeFileSync('www/data/quran.json', JSON.stringify(surahs));
  console.log('Saved', count, 'ayahs');
})();
require('./fetch-names');
