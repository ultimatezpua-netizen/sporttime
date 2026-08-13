import { Product, ProductSpec, SupplementalProductSpec } from '@/data/products';
import { getDatabaseInstance } from './db';

export interface ProductMinimal {
  id: string;
  name: string;
  series: string;
  sku: string;
  price: number;
  oldPrice?: number;
  discount?: number;
  inStock: boolean;
  isNew: boolean;
  image: string;
  rating: number;
  reviewCount: number;
}

function parseJsonField<T>(value: string | null | undefined, fallback: T): T {
  if (!value || value === 'null') {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export async function getProductsMinimal(filters?: { series?: string; onlyNew?: boolean }): Promise<ProductMinimal[]> {
  const db = await getDatabaseInstance();
  let query = 'SELECT * FROM products_minimal WHERE 1=1';
  const params: Array<string | number | null> = [];

  if (filters?.series) {
    query += ' AND series = ?';
    params.push(filters.series);
  }

  if (filters?.onlyNew) {
    query += ' AND isNew = 1';
  }

  const rows = await db.getAllAsync<any>(query, params);

  return rows.map(row => ({
    id: row.id,
    name: row.name,
    series: row.series,
    sku: row.sku,
    price: Number(row.price ?? 0),
    oldPrice: typeof row.oldPrice === 'number' ? row.oldPrice : undefined,
    discount: typeof row.discount === 'number' ? row.discount : undefined,
    inStock: row.inStock === 1,
    isNew: row.isNew === 1,
    image: row.image ?? '',
    rating: Number(row.rating ?? 0),
    reviewCount: Number(row.reviewCount ?? 0),
  }));
}

export async function getFullProductById(id: string): Promise<Product | null> {
  const db = await getDatabaseInstance();

  const row = await db.getFirstAsync<any>(`
    SELECT m.*, d.images, d.description, d.descriptionHtml, d.descriptionHtmlRu,
      d.shortDescription, d.shortDescriptionRu, d.seo, d.specs, d.supplementalSpecs, d.merchantData
    FROM products_minimal m
    JOIN product_details d ON m.id = d.id
    WHERE m.id = ?
  `, [id]);

  if (!row) {
    return null;
  }

  const baseProduct: Product = {
    id: row.id,
    name: row.name,
    series: row.series,
    sku: row.sku,
    price: Number(row.price ?? 0),
    oldPrice: typeof row.oldPrice === 'number' ? row.oldPrice : undefined,
    inStock: row.inStock === 1,
    image: row.image ?? '',
    images: parseJsonField<string[]>(row.images, [row.image ?? '']),
    description: row.description ?? '',
    descriptionHtml: row.descriptionHtml ?? '',
    descriptionHtmlRu: row.descriptionHtmlRu ?? '',
    shortDescription: row.shortDescription ?? '',
    shortDescriptionRu: row.shortDescriptionRu ?? '',
    seo: parseJsonField<Record<string, string>>(row.seo, {}),
    media360: [],
    mediaSource: undefined,
    merchantData: parseJsonField<Record<string, string>>(row.merchantData, {}),
    url: '',
    categoryId: '',
    category: '',
    categoryPath: [],
    vendor: '',
    vendorCode: '',
    params: [],
    specs: parseJsonField<ProductSpec[]>(row.specs, []),
    supplementalSpecs: parseJsonField<SupplementalProductSpec[]>(row.supplementalSpecs, []),
    filterFacets: {},
    rating: Number(row.rating ?? 0),
    reviewCount: Number(row.reviewCount ?? 0),
    colors: [],
    colorHexes: [],
    sizes: [],
    display: '',
    solar: false,
    material: '',
    purpose: [],
    waterResistance: 0,
    batteryLife: '',
    gps: false,
    heartRate: false,
    pulseOx: false,
    music: false,
    isNew: row.isNew === 1,
    discount: typeof row.discount === 'number' ? row.discount : undefined,
    fullDescription: row.description ?? '',
    highlights: [],
    promoBanners: [],
    featureGrid: [],
    richSections: [],
  };

  return {
    ...baseProduct,
    images: Array.isArray(baseProduct.images) && baseProduct.images.length > 0 ? baseProduct.images : [baseProduct.image],
    image: baseProduct.image || baseProduct.images[0] || '',
    seo: baseProduct.seo && typeof baseProduct.seo === 'object' ? baseProduct.seo : {},
    merchantData: baseProduct.merchantData && typeof baseProduct.merchantData === 'object' ? baseProduct.merchantData : {},
  };
}
