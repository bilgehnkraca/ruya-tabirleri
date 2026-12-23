const fs = require('fs');
const path = require('path');

const symbolsDir = path.join(process.cwd(), 'content', 'symbols');
const indexPath = path.join(symbolsDir, 'slug-index.json');
const lightPath = path.join(symbolsDir, 'symbols-light.json');
const outDir = path.join(process.cwd(), 'mobile', 'assets', 'data');
const outPath = path.join(outDir, 'dreams.json');

const TARGET_TOTAL = 600;
const MAX_FIELD_LEN = 1400;

const PRIORITY_SLUGS = [
  'yilan', 'su', 'altin', 'bebek', 'dis-dusmesi', 'kopek', 'kedi', 'ev', 'para', 'olum',
  'ucmak', 'dusmek', 'hamile', 'kan', 'deniz', 'araba', 'at', 'kus', 'aglamak', 'gulmek',
  'namaz', 'kabe', 'cami', 'kuran', 'dua', 'oruc', 'bal', 'ekmek', 'ayakkabi', 'gelinlik',
  'dugun', 'mezar', 'anne', 'baba', 'cocuk', 'yangin', 'yagmur', 'kar', 'agac', 'cicek',
  'elma', 'balik', 'fare', 'orumcek', 'akrep', 'aslan', 'kurt', 'ayi', 'koyun', 'inek',
  'deve', 'yumurta', 'sut', 'et', 'yuzuk', 'anahtar', 'kapi', 'merdiven', 'yol', 'ucak',
  'gemi', 'tren', 'hastane', 'doktor', 'sevgili', 'evlenmek', 'sac', 'goz', 'kahve', 'cay',
  'eski-sevgili', 'kiz-bebek', 'erkek-bebek', 'siyah-yilan', 'beyaz-at', 'para-bulmak',
  'altin-bilezik', 'yuzmek', 'kosmak', 'kaybolmak', 'okul', 'sinav', 'polis', 'asker',
  'denizde-yuzmek', 'abdest', 'ezan', 'zemzem', 'cennet', 'cehennem', 'melek', 'seytan',
  'ay', 'gunes', 'yildiz', 'gokkusagi', 'firtina', 'deprem', 'sel', 'dag', 'orman', 'nehir',
  'gol', 'bahce', 'tarla', 'gul', 'uzum', 'incir', 'zeytin', 'nar', 'kiraz', 'cilek',
  'karpuz', 'kavun', 'portakal', 'limon', 'domates', 'biber', 'sogan', 'sarimsak', 'pilav',
  'corba', 'pasta', 'tatli', 'cikolata', 'seker', 'tuz', 'su-icmek', 'yemek-yemek',
  'elbise', 'gomlek', 'pantolon', 'mont', 'canta', 'saat', 'gozluk', 'telefon', 'kitap',
  'kalem', 'ayna', 'yatak', 'masa', 'sandalye', 'pencere', 'balkon', 'mutfak', 'banyo',
  'tuvalet', 'sokak', 'kopru', 'park', 'mezarlik', 'pazar', 'market', 'magaza', 'otel',
  'is-yeri', 'ofis', 'kardes', 'dede', 'nine', 'arkadas', 'ogretmen', 'misafir', 'duygu',
  'korkmak', 'sevinmek', 'kavga', 'barismak', 'sarilmak', 'opmek', 'hediye', 'mektup',
  'kaza', 'hirsiz', 'ates', 'duman', 'buz', 'toprak', 'tas', 'kum', 'camur', 'ruzgar',
  'kartal', 'guvercin', 'karga', 'baykus', 'leylek', 'tavuk', 'horoz', 'ordek', 'kaz',
  'keçi', 'keci', 'kuzu', 'boga', 'esek', 'katir', 'maymun', 'fil', 'zurafa', 'kaplan',
  'tilki', 'tavsan', 'sincap', 'kirpi', 'kaplumbaga', 'kurbaga', 'kertenkele', 'timsah',
  'yunus', 'balina', 'kopekbaligi', 'ari', 'kelebek', 'karinca', 'bocek', 'sinek', 'sineklik',
  'kanarya', 'papağan', 'papagan', 'serce', 'marti', 'kugu', 'geyik', 'ceylan', 'cakal',
  'bit', 'pire', 'kene', 'solucan', 'salyangoz', 'istiridye', 'midye', 'karides', 'ahtapot',
  'bilezik', 'kolye', 'kupe', 'taki', 'gumus', 'elmas', 'inci', 'altin-yuzuk', 'altin-kolye',
  'cuzdan', 'kimlik', 'pasaport', 'bilet', 'harita', 'pusula', 'bayrak', 'silah', 'bicak',
  'makas', 'igne', 'iplik', 'tarak', 'sabun', 'havlu', 'yastik', 'yorgan', 'hali', 'perde',
  'lamba', 'mum', 'fener', 'kilit', 'zincir', 'halat', 'kutu', 'sis', 'gokyuzu', 'bulut',
  'şimşek', 'simsek', 'yildirim', 'cöl', 'col', 'ada', 'volkan', 'magara', 'selale', 'kuyu',
  'cesme', 'havuz', 'hamam', 'kopek-yavrusu', 'yavru-kedi', 'yavru-kopek', 'dis-cekilmesi',
  'sac-kesmek', 'tirnak', 'el', 'ayak', 'parmak', 'kalp', 'kan-gormek', 'yara', 'ameliyat',
  'ilac', 'dis', 'burun', 'kulak', 'agiz', 'dil', 'yuz', 'boyun', 'omuz', 'sirt', 'karin',
  'diz', 'kol', 'bacak', 'bas', 'gece', 'gunduz', 'sabah', 'aksam', 'ruya', 'hayal',
  'ask', 'mutluluk', 'huzun', 'korku', 'ofke', 'umut', 'sabir', 'bereket', 'rizik', 'zenginlik',
  'fakirlik', 'borc', 'miras', 'sinir', 'basari', 'ozgurluk', 'yolculuk', 'tatil', 'goc',
  'misafirlik', 'ziyaret', 'dogum', 'dogum-gunu', 'nisan', 'soz', 'kina', 'bosanmak', 'hamilelik',
  'emzirmek', 'banyo-yapmak', 'temizlik', 'supurmek', 'yikamak', 'camasir', 'bulasik', 'utulemek',
  'yemek-pisirmek', 'alisveris', 'satmak', 'satin-almak', 'bulmak', 'kaybetmek', 'calmak',
  'kirilmak', 'dokulmek', 'yakmak', 'sondurmek', 'kazmak', 'dikmek', 'sulamak', 'toplamak',
  'kesmek', 'acmak', 'kapatmak', 'binmek', 'inmek', 'gitmek', 'gelmek', 'beklemek', 'aramak',
  'gormek', 'duymak', 'konusmak', 'susmak', 'uyumak', 'uyanmak', 'yuruyus', 'spor', 'dans',
  'muzik', 'sarki', 'resim', 'fotograf', 'film', 'oyun', 'bahar', 'yaz', 'sonbahar', 'kis'
];

function cleanText(text, maxLen = MAX_FIELD_LEN) {
  if (!text || typeof text !== 'string') return '';
  let t = text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (t.length <= maxLen) return t;
  const sliced = t.slice(0, maxLen);
  const lastPeriod = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf('.\n'));
  if (lastPeriod > maxLen * 0.6) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced).trim() + '…';
}

function cleanName(title, slug) {
  let name = (title || '').trim();
  name = name.replace(/\s*[-–—|]\s*.+$/, '');
  name = name.replace(/^Rüyada\s+/i, '').replace(/^Ruyada\s+/i, '');
  name = name.replace(/\s+Görmek$/i, '').replace(/\s+Gormek$/i, '');
  name = name.trim();
  if (!name || name.length < 2) {
    name = slug
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toLocaleUpperCase('tr-TR'));
  }
  return name;
}

const fileCache = new Map();
function readJsonCached(filePath) {
  if (fileCache.has(filePath)) return fileCache.get(filePath);
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  fileCache.set(filePath, parsed);
  return parsed;
}

function getSymbolBySlug(slugMap, slug) {
  const rel = slugMap[slug];
  if (!rel) return null;
  const fullPath = path.join(symbolsDir, rel);
  if (!fs.existsSync(fullPath)) return null;
  try {
    const parsed = readJsonCached(fullPath);
    if (Array.isArray(parsed)) {
      return parsed.find((item) => item && item.slug === slug) || null;
    }
    return parsed && parsed.slug === slug ? parsed : null;
  } catch {
    return null;
  }
}

function main() {
  const slugMap = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const lightList = JSON.parse(fs.readFileSync(lightPath, 'utf8'));

  const selectedSlugs = [];
  const seen = new Set();

  function addIfValid(slug) {
    if (!slug || seen.has(slug) || !slugMap[slug]) return false;
    seen.add(slug);
    selectedSlugs.push(slug);
    return true;
  }

  // 1) Add priority core dream symbols first
  for (const slug of PRIORITY_SLUGS) {
    if (selectedSlugs.length >= TARGET_TOTAL) break;
    addIfValid(slug);
  }

  // 2) Fill remaining slots evenly across all categories, preferring concise core slugs
  const byCategory = new Map();
  for (const item of lightList) {
    if (!item || !item.slug || !item.category || seen.has(item.slug) || !slugMap[item.slug]) continue;
    if (item.slug.startsWith('-') || item.slug.length > 48) continue;
    if (!byCategory.has(item.category)) byCategory.set(item.category, []);
    byCategory.get(item.category).push(item.slug);
  }

  for (const [cat, slugs] of byCategory.entries()) {
    slugs.sort((a, b) => a.length - b.length || a.localeCompare(b));
    byCategory.set(cat, slugs);
  }

  const categories = Array.from(byCategory.keys()).sort();
  let round = 0;
  let addedInRound = true;
  while (selectedSlugs.length < TARGET_TOTAL && addedInRound) {
    addedInRound = false;
    for (const cat of categories) {
      if (selectedSlugs.length >= TARGET_TOTAL) break;
      const list = byCategory.get(cat);
      if (round < list.length) {
        if (addIfValid(list[round])) {
          addedInRound = true;
        }
      }
    }
    round++;
  }

  const selectedSet = new Set(selectedSlugs);
  const output = [];
  const categoryCounts = {};

  for (const slug of selectedSlugs) {
    const sym = getSymbolBySlug(slugMap, slug);
    if (!sym || !sym.content) continue;

    const name = cleanName(sym.title, sym.slug);
    const general = cleanText(sym.content.generalMeaning || sym.shortDescription);
    const religious = cleanText(sym.content.religiousMeaning || '');
    const psychological = cleanText(sym.content.psychologicalMeaning || '');
    if (!general || general.length < 30) continue;

    const variations = Array.isArray(sym.content.variations)
      ? sym.content.variations
          .filter((v) => v && v.title && v.content)
          .slice(0, 4)
          .map((v) => ({
            t: cleanText(v.title, 120),
            c: cleanText(v.content, 520),
          }))
      : [];

    const related = Array.isArray(sym.relatedSymbols)
      ? sym.relatedSymbols.filter((rs) => selectedSet.has(rs) && rs !== sym.slug).slice(0, 6)
      : [];

    const category = sym.category || 'genel';
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;

    output.push({
      slug: sym.slug,
      name,
      category,
      shortDescription: cleanText(sym.shortDescription || general, 180),
      general,
      religious: religious || general,
      psychological: psychological || general,
      variations,
      related,
    });
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(output), 'utf8');

  const sizeBytes = fs.statSync(outPath).size;
  console.log(`Exported ${output.length} dream symbols to ${outPath}`);
  console.log(`File size: ${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log('Categories:', categoryCounts);
}

main();
