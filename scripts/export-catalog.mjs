import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createServer} from 'vite';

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
const sourceMap = JSON.parse(await readFile(
  new URL('../public/images/source-product-map.json', import.meta.url),
  'utf8',
).catch(() => '{}'));

await mkdir(publicApiDirectory, {recursive: true});
await writeFile(
  new URL('../public/api/catalog.json', import.meta.url),
  `${JSON.stringify(
    products.map((product) => {
      const sourceImage = sourceMap[product.id];
      if (!sourceImage) {
        throw new Error(`No real source image mapped for product: ${product.id}`);
      }
      return Object.fromEntries([
        ...Object.entries(product).filter(([key]) => key !== 'catalogSource' && key !== 'image'),
        ['image', sourceImage],
      ]);
    }),
    null,
    2,
  )}\n`,
);
console.log(`Exported ${products.length} products with real local source images.`);
