// LocalStorage wrapper — key catering_*
const KEYS = {
  products: 'catering_products',
  cart:     'catering_cart',
  orders:   'catering_orders'
};

function get(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); }
  catch { return null; }
}

function set(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

export const StorageService = {
  // Products
  getProducts()       { return get(KEYS.products) || []; },
  saveProducts(list)  { return set(KEYS.products, list); },

  // Cart
  getCart()           { return get(KEYS.cart) || []; },
  saveCart(cart)      { return set(KEYS.cart, cart); },
  clearCart()         { return set(KEYS.cart, []); },

  // Orders
  getOrders()         { return get(KEYS.orders) || []; },
  saveOrders(list)    { return set(KEYS.orders, list); },

  // Seed — tulis jika belum ada, atau lengkapi path gambar jika masih kosong
  seedProducts(seeds) {
    const existing = get(KEYS.products);
    if (!existing || !existing.length) {
      set(KEYS.products, seeds);
      return;
    }

    let updated = false;
    const synced = existing.map(item => {
      if (!item.image) {
        const seed = seeds.find(s => s.id === item.id);
        if (seed?.image) {
          updated = true;
          return { ...item, image: seed.image };
        }
      }
      return item;
    });
    if (updated) set(KEYS.products, synced);
  }
};
