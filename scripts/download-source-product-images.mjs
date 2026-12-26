import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';

const root = new URL('../', import.meta.url);
const firecrawl = new URL('../.firecrawl/', import.meta.url);
const outputRoot = new URL('../public/images/sources/', import.meta.url);

function slug(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

async function readJson(name) {
  return JSON.parse(await readFile(new URL(name, firecrawl), 'utf8'));
}

async function download(url, directory, filename) {
  let response = await fetch(url);
  let resolvedUrl = url;
  if (!response.ok && url.includes('/image/list/') && url.includes('.json')) {
    resolvedUrl = url.replace(/\.json(?=\?|$)/, '.jpg');
    response = await fetch(resolvedUrl);
  }
  if (!response.ok) {
    throw new Error(`Image download failed (${response.status}): ${resolvedUrl}`);
  }
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.startsWith('image/') && !url.includes('image/list')) {
    throw new Error(`Not an image (${contentType}): ${url}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1000) {
    throw new Error(`Downloaded asset is unexpectedly small (${bytes.length} bytes): ${url}`);
  }
  const isJpeg = bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes.length > 8
    && bytes[0] === 0x89
    && bytes[1] === 0x50
    && bytes[2] === 0x4e
    && bytes[3] === 0x47;
  if (!isJpeg && !isPng) {
    throw new Error(`Downloaded asset is not a valid JPEG or PNG: ${resolvedUrl}`);
  }
  const extension = contentType.includes('png') ? 'png'
    : contentType.includes('webp') ? 'webp'
      : contentType.includes('svg') ? 'svg'
        : 'jpg';
  const target = new URL(`${filename}.${extension}`, directory);
  await writeFile(target, bytes);
  return {url: resolvedUrl, file: target.pathname.replaceAll('\\', '/').split('/public/')[1]};
}

const manifest = {};

async function downloadBoulanger() {
  const data = await readJson('boulanger-images.json');
  const itemList = (data.metadata?.jsonLd || []).find((entry) =>
    entry['@type'] === 'ItemList',
  ) || (data.jsonLd || []).find((entry) => entry['@type'] === 'ItemList');
  const items = itemList?.itemListElement || [];
  const directory = new URL('boulanger/', outputRoot);
  await mkdir(directory, {recursive: true});
  const records = [];
  const seen = new Set();
  for (const item of items) {
    const name = item.name;
    const image = item.image;
    if (!name || !image || seen.has(image)) continue;
    seen.add(image);
    const downloaded = await download(image, directory, `${String(item.position).padStart(3, '0')}-${slug(name)}`);
    records.push({...downloaded, name});
  }
  manifest.boulanger = records;
}

async function downloadMoulinex() {
  const data = await readJson('moulinex-images.json');
  const objects = (data.metadata?.jsonLd || data.jsonLd || []).filter((entry) =>
    entry['@type'] === 'ImageObject'
    && typeof entry.contentUrl === 'string'
    && typeof entry.creditText === 'string'
    && entry.creditText.trim()
  );
  const directory = new URL('moulinex/', outputRoot);
  await mkdir(directory, {recursive: true});
  const records = [];
  const seen = new Set();
  let index = 1;
  for (const object of objects) {
    const url = object.contentUrl.replaceAll('&amp;', '&');
    if (
      seen.has(url)
      || /picto|categoryheader|sharing-moment|footer|banner|temps-forts|pack-visual|visual-player/i.test(url)
    ) continue;
    seen.add(url);
    const downloaded = await download(
      url,
      directory,
      `${String(index++).padStart(3, '0')}-${slug(object.creditText)}`,
    );
    records.push({...downloaded, name: object.creditText});
  }
  manifest.moulinex = records;
}

async function downloadIRobot() {
  const data = await readJson('irobot-images.json');
  const directory = new URL('irobot/', outputRoot);
  await mkdir(directory, {recursive: true});
  const records = [];
  const seen = new Set();
  let index = 1;
  for (const image of data.images || []) {
    if (
      seen.has(image)
      || !image.includes('/images/large/')
      || /logo|icon|banner|footer|EMEA/i.test(image)
    ) continue;
    seen.add(image);
    const code = image.match(/\/([^/]+)_1(?:_[^.]*)?\.(?:jpg|png)/i)?.[1]
      || image.match(/\/([^/]+)\.(?:jpg|png)/i)?.[1]
      || `product-${index}`;
    const downloaded = await download(image, directory, `${String(index++).padStart(3, '0')}-${slug(code)}`);
    records.push({...downloaded, code});
  }
  manifest.irobot = records;
}

async function downloadSharkNinja() {
  const data = await readJson('sharkninja-images.json');
  const directory = new URL('sharkninja/', outputRoot);
  await mkdir(directory, {recursive: true});
  const records = [];
  const seen = new Set();
  let index = 1;
  for (const image of data.images || []) {
    if (
      seen.has(image)
      || (!image.includes('/image/upload/'))
      || /logo|icon|footer|banner|stripheader|navflyout|social|swatch/i.test(image)
    ) continue;
    const code = image.match(/-([A-Z][A-Z0-9]+)\?_i=/i)?.[1]
      || image.match(/\/([A-Z][A-Z0-9]+)(?:-MASTER|-fr-FR|-lot|-E[U0-9]|\.json)/i)?.[1]
      || image.match(/([A-Z]{1,4}[0-9]{2,6}[A-Z]*)/i)?.[1]
      || `product-${index}`;
    if (/logo|icon|footer|banner|navflyout|stripheader/i.test(code)) continue;
    seen.add(image);
    try {
      const downloaded = await download(image, directory, `${String(index++).padStart(3, '0')}-${slug(code)}`);
      records.push({...downloaded, code});
    } catch (error) {
      console.warn(`Skipped SharkNinja asset: ${error.message}`);
    }
  }
  manifest.sharkninja = records;
}

await mkdir(outputRoot, {recursive: true});
await downloadBoulanger();
await downloadMoulinex();
await downloadIRobot();
await downloadSharkNinja();
await writeFile(
  new URL('../public/images/source-product-images.json', import.meta.url),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

for (const [brand, records] of Object.entries(manifest)) {
  console.log(`${brand}: ${records.length} product images downloaded`);
}
