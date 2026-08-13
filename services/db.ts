import * as SQLite from 'expo-sqlite';

const DB_NAME = 'sporttime_catalog.db';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabaseInstance(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DB_NAME);
  }

  return databasePromise;
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDatabaseInstance();

  await db.execAsync('PRAGMA journal_mode = WAL;');

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS products_minimal (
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

    CREATE INDEX IF NOT EXISTS idx_products_series ON products_minimal(series);
    CREATE INDEX IF NOT EXISTS idx_products_price ON products_minimal(price);
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS product_details (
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
}
