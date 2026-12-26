import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createServer} from 'vite';

const palettes = [
  {background: '#f4f1ea', body: '#fffdf8', shade: '#cfd5dc', dark: '#202b3a', accent: '#b8955d'},
  {background: '#eaf0f1', body: '#f8fbfa', shade: '#c5d3d5', dark: '#263b43', accent: '#62878a'},
  {background: '#f0edf4', body: '#fbf9ff', shade: '#d1c9df', dark: '#342d45', accent: '#9983b4'},
  {background: '#eef0e8', body: '#fcfdf8', shade: '#d0d5c6', dark: '#303b32', accent: '#8b9864'},
  {background: '#f5ece7', body: '#fffaf7', shade: '#dfccc0', dark: '#40312e', accent: '#be8064'},
  {background: '#e9edf4', body: '#fafbff', shade: '#c9d1df', dark: '#27334b', accent: '#7187af'},
];

function escapeXml(value) {
  return value.replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character]);
}

function renderProductIllustration(product) {
  const hash = createHash('sha256').update(product.id).digest('hex');
  const basePalette = palettes[Number.parseInt(hash.slice(0, 2), 16) % palettes.length];
  const hue = Number.parseInt(hash.slice(4, 8), 16) % 360;
  const palette = {...basePalette, accent: `hsl(${hue}, 42%, 48%)`};
  const variant = Number.parseInt(hash.slice(2, 4), 16) % 4;
  const width = 166 + (variant * 8);
  const left = 240 - width / 2;
  const name = product.name.toLocaleLowerCase('fr-FR');
  let shape;

  if (product.category === 'robots' || /aspirateur|roomba|robot/.test(name)) {
    shape = `
      <ellipse cx="240" cy="254" rx="${width * 0.78}" ry="26" fill="${palette.shade}"/>
      <ellipse cx="240" cy="218" rx="${width * 0.78}" ry="72" fill="${palette.dark}"/>
      <ellipse cx="240" cy="207" rx="${width * 0.72}" ry="66" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <ellipse cx="240" cy="203" rx="${width * 0.44}" ry="39" fill="${palette.background}" stroke="${palette.shade}" stroke-width="4"/>
      <circle cx="240" cy="202" r="${11 + variant}" fill="${palette.dark}"/>
      <circle cx="240" cy="202" r="5" fill="${palette.accent}"/>
      <path d="M${left + 14} 237h${width * 1.65}" stroke="${palette.accent}" stroke-width="6" stroke-linecap="round"/>
    `;
  } else if (/air.?fryer|friteuse/.test(name)) {
    shape = `
      <rect x="${left}" y="67" width="${width}" height="236" rx="${22 + variant * 2}" fill="${palette.shade}"/>
      <rect x="${left + 8}" y="59" width="${width - 16}" height="226" rx="${18 + variant * 2}" fill="${palette.body}" stroke="${palette.shade}" stroke-width="4"/>
      <rect x="${left + 25}" y="158" width="${width - 50}" height="108" rx="14" fill="${palette.dark}"/>
      <rect x="${left + 38}" y="177" width="${width - 76}" height="65" rx="10" fill="${palette.background}"/>
      <rect x="${left + width / 2 - 35}" y="89" width="70" height="27" rx="13" fill="${palette.dark}"/>
      <circle cx="240" cy="102" r="${5 + variant}" fill="${palette.accent}"/>
    `;
  } else if (/cafeti|expresso|espresso|cafe|coffee/.test(name)) {
    shape = `
      <rect x="${left}" y="63" width="${width}" height="214" rx="21" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <rect x="${left + 20}" y="83" width="${width - 40}" height="37" rx="11" fill="${palette.dark}"/>
      <circle cx="240" cy="101" r="${5 + variant}" fill="${palette.accent}"/>
      <path d="M${left + 32} 137h${width - 64}v119h-${width - 64}z" fill="${palette.background}" stroke="${palette.shade}" stroke-width="4"/>
      <path d="M${left + 38} 211h${width - 76}v38h-${width - 76}z" fill="${palette.accent}" opacity=".72"/>
      <path d="M${left + width - 18} 163h22v48c0 16-10 25-22 25" fill="none" stroke="${palette.dark}" stroke-width="6"/>
      <path d="M${left + 30} 285h${width - 60}" stroke="${palette.dark}" stroke-width="8" stroke-linecap="round"/>
    `;
  } else if (/grille-pain|toaster/.test(name)) {
    shape = `
      <rect x="${left - 8}" y="116" width="${width + 16}" height="151" rx="24" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <rect x="${left + 20}" y="137" width="${width - 40}" height="29" rx="14" fill="${palette.dark}"/>
      <rect x="${left + 32}" y="178" width="${width - 64}" height="54" rx="11" fill="${palette.background}" stroke="${palette.shade}" stroke-width="4"/>
      <path d="M${left + 48} 196h${width - 96}" stroke="${palette.accent}" stroke-width="8" stroke-linecap="round"/>
      <circle cx="${left + width - 30}" cy="151" r="7" fill="${palette.accent}"/>
      <path d="M${left + 10} 280h${width - 20}" stroke="${palette.dark}" stroke-width="10" stroke-linecap="round"/>
    `;
  } else if (/glace|dolci|turbine/.test(name)) {
    shape = `
      <rect x="${left}" y="91" width="${width}" height="166" rx="20" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <rect x="${left + 18}" y="112" width="${width - 36}" height="88" rx="12" fill="${palette.background}" stroke="${palette.shade}" stroke-width="4"/>
      <path d="M${left + 44} 190c12-47 45-71 78-71 24 0 46 14 57 38-8-6-17-9-28-9-28 0-50 21-55 48z" fill="${palette.accent}" opacity=".78"/>
      <circle cx="${left + width / 2}" cy="193" r="16" fill="${palette.dark}"/>
      <rect x="${left + 24}" y="267" width="${width - 48}" height="24" rx="12" fill="${palette.dark}"/>
      <circle cx="240" cy="279" r="6" fill="${palette.accent}"/>
    `;
  } else if (/micro-ondes|microonde|four/.test(name)) {
    shape = `
      <rect x="${left}" y="82" width="${width}" height="194" rx="18" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <rect x="${left + 22}" y="112" width="${width - 78}" height="112" rx="8" fill="${palette.dark}"/>
      <circle cx="${left + width - 38}" cy="129" r="10" fill="${palette.accent}"/>
      <circle cx="${left + width - 38}" cy="167" r="10" fill="${palette.background}" stroke="${palette.shade}" stroke-width="3"/>
      <circle cx="${left + width - 38}" cy="205" r="10" fill="${palette.background}" stroke="${palette.shade}" stroke-width="3"/>
      <path d="M${left + 38} 197c18-35 43-54 72-54" fill="none" stroke="${palette.shade}" stroke-width="5" stroke-linecap="round"/>
      <path d="M${left + 18} 286h${width - 36}" stroke="${palette.dark}" stroke-width="9" stroke-linecap="round"/>
    `;
  } else if (/bouilloire|kettle/.test(name)) {
    shape = `
      <path d="M${left + 18} 154h${width - 36}c0 82-31 132-82 132s-82-50-82-132z" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <path d="M${left + width - 40} 174c48-34 66-4 43 36" fill="none" stroke="${palette.dark}" stroke-width="9" stroke-linecap="round"/>
      <path d="M${left + 45} 154c24-42 57-42 82 0" fill="${palette.dark}" opacity=".75"/>
      <circle cx="240" cy="219" r="21" fill="${palette.background}" stroke="${palette.accent}" stroke-width="7"/>
      <path d="M${left + 38} 294h${width - 76}" stroke="${palette.dark}" stroke-width="10" stroke-linecap="round"/>
    `;
  } else if (/robot patissier|petit menager|patisserie|bake essential/.test(name)) {
    shape = `
      <path d="M${left + 22} 244h${width - 44}l-18 44H${left + 40}z" fill="${palette.dark}"/>
      <rect x="${left + 58}" y="133" width="${width - 116}" height="111" rx="${22 + variant}" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <path d="M${left + width - 34} 150c54 18 35 90-8 90" fill="none" stroke="${palette.dark}" stroke-width="12" stroke-linecap="round"/>
      <path d="M${left + 70} 174c18-42 64-42 80 0" fill="${palette.shade}" opacity=".68"/>
      <circle cx="${left + width / 2}" cy="277" r="9" fill="${palette.accent}"/>
    `;
  } else if (/blender|mixeur|soupe|soupe|pied/.test(name)) {
    shape = `
      <path d="M${left + 22} 92h${width - 44}l-14 151c-2 20-19 36-40 36h-28c-21 0-38-16-40-36z" fill="${palette.background}" stroke="${palette.shade}" stroke-width="5"/>
      <path d="M${left + 31} 159h${width - 62}v87c0 17-13 30-30 30h-${width - 122}c-17 0-30-13-30-30z" fill="${palette.accent}" opacity=".34"/>
      <circle cx="240" cy="131" r="12" fill="${palette.dark}"/>
      <path d="M240 143v72" stroke="${palette.dark}" stroke-width="7"/>
      <path d="M${left + 36} 288h${width - 72}" stroke="${palette.dark}" stroke-width="9" stroke-linecap="round"/>
    `;
  } else if (product.category === 'nettoyage' || /nettoyage|vapeur|balai/.test(name)) {
    shape = `
      <path d="M250 74 190 259" stroke="${palette.dark}" stroke-width="${15 + variant}" stroke-linecap="round"/>
      <rect x="248" y="46" width="65" height="76" rx="19" transform="rotate(-18 248 46)" fill="${palette.body}" stroke="${palette.shade}" stroke-width="4"/>
      <path d="M${left - 15} 254h${width + 30}v47H${left - 15}z" rx="13" fill="${palette.dark}"/>
      <path d="M${left + 4} 265h${width + 4}" stroke="${palette.accent}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="220" cy="159" r="${10 + variant}" fill="${palette.accent}"/>
    `;
  } else if (/mixeur|blender|hachoir|batteur|companion|cookeo|multicuiseur|cuiseur/.test(name)) {
    shape = `
      <path d="M${left + 12} 83h${width - 24}l-12 118c-3 28-23 45-52 45h-12c-29 0-49-17-52-45z" fill="${palette.background}" stroke="${palette.shade}" stroke-width="5"/>
      <path d="M${left + 21} 182h${width - 42}l-5 25c-3 18-14 28-34 28h-10c-20 0-31-10-34-28z" fill="${palette.shade}" opacity=".72"/>
      <path d="M${left} 250h${width}l-13 51H${left + 13}z" fill="${palette.body}" stroke="${palette.shade}" stroke-width="4"/>
      <rect x="${left + 29}" y="269" width="${width - 58}" height="21" rx="10" fill="${palette.dark}"/>
      <circle cx="240" cy="279" r="${5 + variant}" fill="${palette.accent}"/>
      <rect x="${left + 36}" y="64" width="${width - 72}" height="17" rx="8" fill="${palette.dark}"/>
    `;
  } else {
    shape = `
      <rect x="${left}" y="86" width="${width}" height="172" rx="${18 + variant * 2}" fill="${palette.body}" stroke="${palette.shade}" stroke-width="5"/>
      <rect x="${left + 18}" y="107" width="${width - 36}" height="28" rx="10" fill="${palette.dark}"/>
      <rect x="${left + 29}" y="154" width="${width - 58}" height="76" rx="12" fill="${palette.background}" stroke="${palette.shade}" stroke-width="4"/>
      <path d="M${left + 42} 179h${width - 84}" stroke="${palette.accent}" stroke-width="7" stroke-linecap="round"/>
      <path d="M${left + 36} 276h${width - 72}" stroke="${palette.dark}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="240" cy="121" r="${5 + variant}" fill="${palette.accent}"/>
    `;
  }

  const illustration = shape.trim().split(/\r?\n/).map((line) => line.trim()).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" role="img" aria-label="${escapeXml(product.name)}" data-product-id="${product.id}">
  <rect width="480" height="360" rx="28" fill="${palette.background}"/>
  <circle cx="${80 + (variant * 90)}" cy="80" r="${32 + (variant * 5)}" fill="#fff" opacity=".34"/>
  <ellipse cx="240" cy="310" rx="142" ry="17" fill="${palette.shade}" opacity=".75"/>
  ${illustration}
</svg>
`;
}

const server = await createServer({
  appType: 'custom',
  server: {middlewareMode: true, hmr: false},
});

let products;
try {
  ({products} = await server.ssrLoadModule('/src/App.tsx'));
} finally {
  await server.close();
}

if (!Array.isArray(products) || products.length === 0) {
  throw new Error('The storefront product catalog is empty or unavailable.');
}

const publicApiDirectory = new URL('../public/api/', import.meta.url);
const productImageDirectory = new URL('../public/images/products/', import.meta.url);
const sourceMap = JSON.parse(await readFile(
  new URL('../public/images/source-product-map.json', import.meta.url),
  'utf8',
).catch(() => '{}'));
await mkdir(publicApiDirectory, {recursive: true});
await mkdir(productImageDirectory, {recursive: true});
await Promise.all(products.map((product) => {
  if (!/^[a-z0-9-]+$/i.test(product.id)) {
    throw new Error(`Product ID cannot be used as an image filename: ${product.id}`);
  }
  return writeFile(
    new URL(`${product.id}.svg`, productImageDirectory),
    renderProductIllustration(product),
  );
}));
await writeFile(
  new URL('../public/api/catalog.json', import.meta.url),
  `${JSON.stringify(
    products.map((product) =>
      Object.fromEntries([
        ...Object.entries(product).filter(([key]) => key !== 'catalogSource' && key !== 'image'),
        ['image', sourceMap[product.id] || `/images/products/${product.id}.svg`],
      ]),
    ),
    null,
    2,
  )}\n`,
);
console.log(`Exported ${products.length} products and unique local illustrations for the PHP API.`);
