import type { Product, ProductStatus } from './types'

interface Row {
  name: string
  sku: string
  brand: string
  category: string
  price: number
  stock: number
  status: ProductStatus
  description: string
  tags: string[]
  featured?: boolean
}

const rows: Row[] = [
  { name: 'Kaos Polos Cotton Combed 30s', sku: 'APP-TSH-001', brand: 'Rupa Studio', category: 'Apparel', price: 79000, stock: 142, status: 'active', featured: true, description: 'An everyday tee in soft combed cotton with a clean, slightly relaxed cut.', tags: ['t-shirt', 'basic', 'cotton', 'unisex'] },
  { name: 'Kemeja Linen Lengan Panjang', sku: 'APP-SHR-014', brand: 'Rupa Studio', category: 'Apparel', price: 249000, stock: 8, status: 'active', featured: true, description: 'Breathable washed linen shirt that softens with every wear.', tags: ['shirt', 'linen', 'summer', 'formal'] },
  { name: 'Hoodie Fleece Oversize', sku: 'APP-HOD-007', brand: 'Rupa Studio', category: 'Apparel', price: 329000, stock: 0, status: 'active', description: 'Heavyweight brushed fleece in a boxy oversized silhouette.', tags: ['hoodie', 'sweater', 'winter', 'oversize'] },
  { name: 'Celana Chino Slim Fit', sku: 'APP-CHN-021', brand: 'Garis Denim', category: 'Apparel', price: 279000, stock: 56, status: 'active', description: 'Stretch cotton chinos with a tapered leg for work and weekend.', tags: ['pants', 'trousers', 'chino', 'office'] },
  { name: 'Jaket Denim Washed', sku: 'APP-JKT-003', brand: 'Garis Denim', category: 'Apparel', price: 459000, stock: 4, status: 'draft', description: 'Classic trucker jacket in vintage-washed rigid denim.', tags: ['jacket', 'denim', 'outerwear'] },
  { name: 'Sneakers Canvas Low', sku: 'FTW-SNK-010', brand: 'Langkah', category: 'Footwear', price: 389000, stock: 73, status: 'active', featured: true, description: 'Low-top canvas sneakers on a vulcanised rubber sole.', tags: ['shoes', 'sneakers', 'canvas', 'casual'] },
  { name: 'Sandal Kulit Pria', sku: 'FTW-SDL-002', brand: 'Langkah', category: 'Footwear', price: 199000, stock: 0, status: 'archived', description: 'Hand-stitched leather slides with a cushioned footbed.', tags: ['sandals', 'leather', 'slides'] },
  { name: 'Sepatu Lari Ringan', sku: 'FTW-RUN-005', brand: 'Langkah', category: 'Footwear', price: 699000, stock: 12, status: 'active', description: 'Lightweight running shoe with a responsive foam midsole.', tags: ['shoes', 'running', 'sport', 'training'] },
  { name: 'Tas Ransel Kanvas 20L', sku: 'ACC-BAG-011', brand: 'Kala Goods', category: 'Accessories', price: 349000, stock: 31, status: 'active', featured: true, description: 'Waxed canvas backpack with a padded laptop sleeve.', tags: ['bag', 'backpack', 'laptop', 'travel'] },
  { name: 'Dompet Kulit Lipat', sku: 'ACC-WLT-004', brand: 'Kala Goods', category: 'Accessories', price: 159000, stock: 6, status: 'active', description: 'Slim bifold wallet in vegetable-tanned leather.', tags: ['wallet', 'leather', 'gift'] },
  { name: 'Topi Baseball Bordir', sku: 'ACC-CAP-008', brand: 'Rupa Studio', category: 'Accessories', price: 99000, stock: 88, status: 'active', description: 'Six-panel cotton twill cap with a tonal embroidered logo.', tags: ['cap', 'hat', 'headwear'] },
  { name: 'Kacamata Hitam Polarized', sku: 'ACC-SGL-002', brand: 'Kala Goods', category: 'Accessories', price: 229000, stock: 0, status: 'active', description: 'Acetate frames with polarized lenses and full UV400 protection.', tags: ['sunglasses', 'eyewear', 'summer'] },
  { name: 'Earbuds Wireless ANC', sku: 'ELC-AUD-016', brand: 'Nadi Audio', category: 'Electronics', price: 899000, stock: 24, status: 'active', featured: true, description: 'True wireless earbuds with active noise cancelling and 30-hour battery.', tags: ['headphones', 'audio', 'bluetooth', 'music'] },
  { name: 'Power Bank 20.000 mAh', sku: 'ELC-PWB-009', brand: 'Nadi Audio', category: 'Electronics', price: 319000, stock: 3, status: 'active', description: 'Compact 20W fast-charging power bank with USB-C in and out.', tags: ['charger', 'battery', 'travel', 'usb-c'] },
  { name: 'Kabel USB-C Braided 1m', sku: 'ELC-CBL-030', brand: 'Nadi Audio', category: 'Electronics', price: 59000, stock: 210, status: 'active', description: 'Durable braided USB-C cable rated for 60W charging.', tags: ['cable', 'charger', 'usb-c'] },
  { name: 'Smartwatch Fitness Tracker', sku: 'ELC-WTC-001', brand: 'Nadi Audio', category: 'Electronics', price: 749000, stock: 0, status: 'draft', description: 'Fitness tracking smartwatch with heart-rate and sleep monitoring.', tags: ['watch', 'fitness', 'wearable'] },
  { name: 'Lampu Meja LED Dimmable', sku: 'HOM-LMP-006', brand: 'Rumah Ruang', category: 'Home & Living', price: 189000, stock: 45, status: 'active', featured: true, description: 'Minimal desk lamp with three colour temperatures and a touch dimmer.', tags: ['lamp', 'lighting', 'desk', 'study'] },
  { name: 'Set Sprei Katun 160x200', sku: 'HOM-BED-012', brand: 'Rumah Ruang', category: 'Home & Living', price: 299000, stock: 9, status: 'active', description: 'Percale cotton sheet set, crisp and cool for tropical nights.', tags: ['bedding', 'sheets', 'bedroom', 'cotton'] },
  { name: 'Mug Keramik 350ml', sku: 'HOM-MUG-019', brand: 'Rumah Ruang', category: 'Home & Living', price: 49000, stock: 120, status: 'active', description: 'Stoneware mug with a speckled reactive glaze, made in Bandung.', tags: ['mug', 'coffee', 'kitchen', 'ceramic', 'gift'] },
  { name: 'Diffuser Aromaterapi', sku: 'HOM-DIF-003', brand: 'Rumah Ruang', category: 'Home & Living', price: 259000, stock: 17, status: 'archived', description: 'Ultrasonic diffuser with a ceramic cover and soft ambient light.', tags: ['aroma', 'essential oil', 'bedroom'] },
  { name: 'Kaus Kaki Ankle (3 Pasang)', sku: 'APP-SCK-040', brand: 'Rupa Studio', category: 'Apparel', price: 59000, stock: 64, status: 'active', description: 'Cushioned ankle socks in breathable cotton, pack of three.', tags: ['socks', 'basic', 'cotton'] },
  { name: 'Botol Minum Stainless 750ml', sku: 'HOM-BTL-008', brand: 'Kala Goods', category: 'Home & Living', price: 139000, stock: 2, status: 'active', description: 'Double-wall insulated bottle that keeps drinks cold for 24 hours.', tags: ['bottle', 'tumbler', 'travel', 'outdoor'] },
]

export function seedProducts(): Product[] {
  const now = Date.now()
  return rows.map(({ featured = false, ...row }, index) => {
    const timestamp = new Date(now - index * 7 * 3_600_000).toISOString()
    return {
      ...row,
      id: `product-${index + 1}`,
      featured,
      imageUrl: null,
      lowStockThreshold: 10,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
  })
}

// Products saved by an older build lack the storefront fields; fill them from the seed (or defaults)
export function upgradeProducts(stored: Partial<Product>[]): Product[] {
  const seeded = new Map(seedProducts().map((product) => [product.id, product]))
  return stored.map((product) => {
    const base = seeded.get(product.id ?? '')
    return {
      brand: base?.brand ?? 'Unbranded',
      description: base?.description ?? '',
      tags: base?.tags ?? [],
      imageUrl: null,
      featured: base?.featured ?? false,
      createdAt: product.updatedAt ?? new Date().toISOString(),
      ...product,
    } as Product
  })
}
