const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const ROOT = path.resolve(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'data', 'catalog.json');
const ASSETS_DIR = path.join(ROOT, 'assets');
const DB_OUTPUT_PATH = path.join(ASSETS_DIR, 'sporttime_catalog.db');

function compileCatalogToSqlite() {
  console.log('🚀 Початок компіляції товарного каталогу в SQLite для бандлу...');

  if (!fs.existsSync(CATALOG_PATH)) {
    console.error(`❌ Помилка: Вихідний файл ${CATALOG_PATH} не знайдено! Спочатку запустіть імпорт фідів.`);
    process.exit(1);
  }

  if (!fs.existsSync(ASSETS_DIR)) {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_OUTPUT_PATH)) {
    fs.unlinkSync(DB_OUTPUT_PATH);
  }

  const db = new Database(DB_OUTPUT_PATH);

  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = OFF');

  db.exec(`
    CREATE TABLE products_minimal (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      series TEXT NOT NULL,
      sku TEXT NOT NULL,
      price INTEGER NOT NULL,
      oldPrice INTEGER,
      discount INTEGER,
      inStock INTEGER NOT NULL,
      isNew INTEGER,
      image TEXT NOT NULL,
      rating REAL NOT NULL,
      reviewCount INTEGER NOT NULL
    );

    CREATE INDEX idx_products_series ON products_minimal(series);
    CREATE INDEX idx_products_price ON products_minimal(price);

    CREATE TABLE product_details (
      id TEXT PRIMARY KEY NOT NULL,
      images TEXT NOT NULL,
      description TEXT NOT NULL,
      descriptionHtml TEXT NOT NULL,
      descriptionHtmlRu TEXT,
      shortDescription TEXT,
      shortDescriptionRu TEXT,
      seo TEXT NOT NULL,
      specs TEXT NOT NULL,
      supplementalSpecs TEXT NOT NULL,
      merchantData TEXT NOT NULL
    );
  `);

  const rawCatalog = fs.readFileSync(CATALOG_PATH, 'utf8');
  const products = JSON.parse(rawCatalog);

  if (!Array.isArray(products)) {
    throw new Error('Catalog JSON root must be an array of product objects.');
  }

  const insertMinimal = db.prepare(`
    INSERT INTO products_minimal (
      id, name, series, sku, price, oldPrice, discount, inStock, isNew, image, rating, reviewCount
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertDetails = db.prepare(`
    INSERT INTO product_details (
      id, images, description, descriptionHtml, descriptionHtmlRu, shortDescription, shortDescriptionRu,
      seo, specs, supplementalSpecs, merchantData
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const runTransaction = db.transaction((catalogData) => {
    for (const p of catalogData) {
      insertMinimal.run(
        p.id,
        p.name,
        p.series || 'Garmin',
        p.sku || '',
        parseInt(p.price || 0, 10),
        p.oldPrice ? parseInt(p.oldPrice, 10) : null,
        p.discount ? parseInt(p.discount, 10) : null,
        p.inStock ? 1 : 0,
        p.isNew ? 1 : 0,
        p.image || '',
        parseFloat(p.rating || 0),
        parseInt(p.reviewCount || 0, 10)
      );

      insertDetails.run(
        p.id,
        JSON.stringify(p.images || []),
        p.description || '',
        p.descriptionHtml || '',
        p.descriptionHtmlRu || '',
        p.shortDescription || '',
        p.shortDescriptionRu || '',
        JSON.stringify(p.seo || {}),
        JSON.stringify(p.specs || []),
        JSON.stringify(p.supplementalSpecs || []),
        JSON.stringify(p.merchantData || {})
      );
    }
  });

  runTransaction(products);
  db.close();

  console.log(`✓ Компіляцію завершено. Базу даних збережено за шляхом: assets/sporttime_catalog.db`);
}

try {
  compileCatalogToSqlite();
} catch (error) {
  console.error('❌ Не вдалося скомпілювати SQLite базу даних:', error);
  process.exit(1);
}
