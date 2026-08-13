import { Product } from '@/data/products';
import { getDatabaseInstance } from './db';

export async function seedCatalogToSQLite(catalog: Product[]): Promise<void> {
  const db = await getDatabaseInstance();

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM products_minimal;');
    await db.runAsync('DELETE FROM product_details;');

    const insertMinimalStmt = await db.prepareAsync(`
      INSERT INTO products_minimal (
        id, name, series, sku, price, oldPrice, discount, inStock, isNew, image, rating, reviewCount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `);

    const insertDetailsStmt = await db.prepareAsync(`
      INSERT INTO product_details (
        id, images, description, descriptionHtml, descriptionHtmlRu, shortDescription, shortDescriptionRu,
        seo, specs, supplementalSpecs, merchantData
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `);

    try {
      for (const product of catalog) {
        await insertMinimalStmt.executeAsync([
          product.id,
          product.name,
          product.series,
          product.sku,
          Number(product.price ?? 0),
          product.oldPrice ?? null,
          product.discount ?? null,
          product.inStock ? 1 : 0,
          product.isNew ? 1 : 0,
          product.image || '',
          Number(product.rating ?? 0),
          Number(product.reviewCount ?? 0),
        ]);

        await insertDetailsStmt.executeAsync([
          product.id,
          JSON.stringify(Array.isArray(product.images) ? product.images.filter(Boolean) : [product.image || '']),
          product.description ?? '',
          product.descriptionHtml ?? '',
          product.descriptionHtmlRu ?? '',
          product.shortDescription ?? '',
          product.shortDescriptionRu ?? '',
          JSON.stringify(product.seo ?? {}),
          JSON.stringify(product.specs ?? []),
          JSON.stringify(product.supplementalSpecs ?? []),
          JSON.stringify(product.merchantData ?? {}),
        ]);
      }
    } finally {
      await insertMinimalStmt.finalizeAsync();
      await insertDetailsStmt.finalizeAsync();
    }
  });

  console.log(`✓ Успішно синхронізовано ${catalog.length} товарів з SQLite.`);
}
