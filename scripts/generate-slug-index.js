const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const symbolsBaseDir = path.join(process.cwd(), 'content', 'symbols');
const symbolsGzDir = path.join(process.cwd(), 'content', 'symbols-gz');
const indexFilePath = path.join(symbolsBaseDir, 'slug-index.json');
const lightFilePath = path.join(symbolsBaseDir, 'symbols-light.json');
const searchableFilePath = path.join(symbolsBaseDir, 'searchable-symbols.json');

const BUCKET_COUNT = 64;

function getBucketIndex(slug) {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    hash ^= slug.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash % BUCKET_COUNT;
}

function getBucketFileName(bucketIdx) {
  return `b-${String(bucketIdx).padStart(2, '0')}.json.gz`;
}

function generateIndexes() {
  console.log('Generating indexes and gzipped shards for fast serverless retrieval...');

  if (!fs.existsSync(symbolsBaseDir)) {
    console.warn(`Directory not found: ${symbolsBaseDir}`);
    return;
  }

  const slugMap = {}; // slug -> relative file path
  const symbolsLight = [];
  const searchableSymbols = [];
  const buckets = Array.from({ length: BUCKET_COUNT }, () => ({}));

  const rootFiles = fs
    .readdirSync(symbolsBaseDir, { withFileTypes: true })
    .filter(
      (dirent) =>
        !dirent.isDirectory() &&
        !dirent.name.startsWith('._') &&
        dirent.name.endsWith('.json') &&
        !['slug-index.json', 'symbols-light.json', 'searchable-symbols.json'].includes(dirent.name)
    )
    .map((dirent) => dirent.name);

  const subDirs = fs
    .readdirSync(symbolsBaseDir, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory() && !dirent.name.startsWith('._'))
    .map((dirent) => dirent.name);

  const allJsonFiles = [...rootFiles];
  for (const dirName of subDirs) {
    const dirPath = path.join(symbolsBaseDir, dirName);
    const files = fs
      .readdirSync(dirPath)
      .filter((f) => !f.startsWith('._') && f.endsWith('.json'))
      .map((f) => path.join(dirName, f));
    allJsonFiles.push(...files);
  }

  let totalSymbols = 0;

  function processSymbol(sym, relativePath) {
    if (!sym || !sym.slug) return;

    slugMap[sym.slug] = relativePath;
    buckets[getBucketIndex(sym.slug)][sym.slug] = sym;
    totalSymbols++;

    symbolsLight.push({
      slug: sym.slug,
      title: sym.title || '',
      category: sym.category || '',
      dateModified: sym.dateModified || new Date().toISOString(),
    });

    searchableSymbols.push({
      slug: sym.slug,
      title: sym.title || '',
      category: sym.category || '',
      shortDescription: sym.shortDescription || '',
      content: {
        introduction: '',
        generalMeaning: sym.content?.generalMeaning ? sym.content.generalMeaning.slice(0, 300) : '',
        variations: (sym.content?.variations || []).map((v) => ({
          title: v.title || '',
          content: v.content ? v.content.slice(0, 150) : '',
        })),
        religiousMeaning: sym.content?.religiousMeaning ? sym.content.religiousMeaning.slice(0, 450) : '',
        psychologicalMeaning: sym.content?.psychologicalMeaning ? sym.content.psychologicalMeaning.slice(0, 450) : '',
        faqs: [],
      },
      relatedSymbols: [],
    });
  }

  for (const relativePath of allJsonFiles) {
    const filePath = path.join(symbolsBaseDir, relativePath);
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(fileContent);

      if (Array.isArray(parsed)) {
        for (const sym of parsed) {
          processSymbol(sym, relativePath);
        }
      } else {
        processSymbol(parsed, relativePath);
      }
    } catch (e) {
      console.error(`Error parsing JSON for file ${filePath}:`, e);
    }
  }

  // Write legacy uncompressed index files (used by local SEO scripts)
  fs.writeFileSync(indexFilePath, JSON.stringify(slugMap), 'utf-8');
  fs.writeFileSync(lightFilePath, JSON.stringify(symbolsLight), 'utf-8');
  fs.writeFileSync(searchableFilePath, JSON.stringify(searchableSymbols), 'utf-8');

  // Write compact gzipped shards for serverless runtime (<10 MB total vs 208 MB)
  fs.rmSync(symbolsGzDir, { recursive: true, force: true });
  fs.mkdirSync(symbolsGzDir, { recursive: true });

  let totalGzBytes = 0;
  for (let i = 0; i < BUCKET_COUNT; i++) {
    const gz = zlib.gzipSync(Buffer.from(JSON.stringify(buckets[i]), 'utf-8'), { level: 6 });
    fs.writeFileSync(path.join(symbolsGzDir, getBucketFileName(i)), gz);
    totalGzBytes += gz.length;
  }

  const lightGz = zlib.gzipSync(Buffer.from(JSON.stringify(symbolsLight), 'utf-8'), { level: 6 });
  fs.writeFileSync(path.join(symbolsGzDir, 'symbols-light.json.gz'), lightGz);
  totalGzBytes += lightGz.length;

  const searchableGz = zlib.gzipSync(Buffer.from(JSON.stringify(searchableSymbols), 'utf-8'), { level: 6 });
  fs.writeFileSync(path.join(symbolsGzDir, 'searchable-symbols.json.gz'), searchableGz);
  totalGzBytes += searchableGz.length;

  console.log(`Successfully indexed ${totalSymbols} symbols from ${allJsonFiles.length} files.`);
  console.log(`Indexes saved to ${symbolsBaseDir}`);
  console.log(
    `Gzipped shards (${BUCKET_COUNT} buckets + light + searchable) saved to ${symbolsGzDir}: ${(totalGzBytes / (1024 * 1024)).toFixed(2)} MB`
  );
}

generateIndexes();
