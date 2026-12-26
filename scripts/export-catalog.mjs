import {mkdir, writeFile} from 'node:fs/promises';
import {createServer} from 'vite';

const server = await createServer({
  appType: 'custom',
  server: {middlewareMode: true, hmr: false},
});

try {
  const {products} = await server.ssrLoadModule('/src/App.tsx');
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error('The storefront product catalog is empty or unavailable.');
  }

  const publicApiDirectory = new URL('../public/api/', import.meta.url);
  await mkdir(publicApiDirectory, {recursive: true});
  await writeFile(
    new URL('../public/api/catalog.json', import.meta.url),
    `${JSON.stringify(
      products.map((product) =>
        Object.fromEntries(Object.entries(product).filter(([key]) => key !== 'catalogSource')),
      ),
      null,
      2,
    )}\n`,
  );
  console.log(`Exported ${products.length} products for the PHP API.`);
} finally {
  await server.close();
}
