import {readFile, writeFile} from 'node:fs/promises';

const catalogUrl = new URL('../public/api/catalog.json', import.meta.url);
const manifestUrl = new URL('../public/images/source-product-images.json', import.meta.url);
const mapUrl = new URL('../public/images/source-product-map.json', import.meta.url);

const catalog = JSON.parse(await readFile(catalogUrl, 'utf8'));
const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'));

function normalize(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function findByName(sourceName) {
  const source = normalize(sourceName);
  const sourceTokens = new Set(source.split(' ').filter((token) => token.length > 2));
  let best = null;
  let bestScore = 0;
  for (const product of catalog) {
    const target = normalize(product.name);
    if (source === target) return {product, score: 1};
    if (source.includes(target) || target.includes(source)) {
      const score = 0.9;
      if (score > bestScore) best = product;
      bestScore = Math.max(bestScore, score);
      continue;
    }
    const targetTokens = new Set(target.split(' ').filter((token) => token.length > 2));
    const overlap = [...sourceTokens].filter((token) => targetTokens.has(token)).length;
    const score = overlap / Math.max(sourceTokens.size, targetTokens.size);
    if (score > bestScore) {
      best = product;
      bestScore = score;
    }
  }
  return bestScore >= 0.72 ? {product: best, score: bestScore} : null;
}

const map = {};
let matched = 0;

for (const record of [...(manifest.boulanger || []), ...(manifest.moulinex || [])]) {
  if (!record.name) continue;
  const match = findByName(record.name);
  if (match && !map[match.product.id]) {
    map[match.product.id] = `/${record.file}`;
    matched++;
  }
}

for (const record of manifest.sharkninja || []) {
  if (!record.code) continue;
  const code = record.code.toLowerCase();
  const product = catalog.find((item) =>
    item.id.includes(code) || normalize(item.name).includes(normalize(code)),
  );
  if (product && !map[product.id]) {
    map[product.id] = `/${record.file}`;
    matched++;
  }
}

await writeFile(mapUrl, `${JSON.stringify(map, null, 2)}\n`);
console.log(`Matched ${matched} source product photos to catalog entries.`);
