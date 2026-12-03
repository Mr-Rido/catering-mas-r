const KEYS = {
  products: 'catering_products',
  cart: 'catering_cart',
  orders: 'catering_orders'
};

const readErrors = new Set();

function get(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      readErrors.delete(key);
      return null;
    }
    const value = JSON.parse(raw);
    readErrors.delete(key);
    return value;
  } catch {
    readErrors.add(key);
    return null;
  }
}

function set(key, value) {
  if (readErrors.has(key)) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const StorageService = {
  hasReadError(collection) {
    return readErrors.has(KEYS[collection]);
  },

  getProducts() { return get(KEYS.products) || []; },
  saveProducts(list) { return set(KEYS.products, list); },

  getCart() { return get(KEYS.cart) || []; },
  saveCart(cart) { return set(KEYS.cart, cart); },
  clearCart() { return set(KEYS.cart, []); },

  getOrders() { return get(KEYS.orders) || []; },
  saveOrders(list) { return set(KEYS.orders, list); },

  seedProducts(seeds) {
    const existing = get(KEYS.products);
    if (readErrors.has(KEYS.products)) return false;

    if (!Array.isArray(existing) || !existing.length) {
      return set(KEYS.products, seeds);
    }

    let updated = false;
    const synced = existing.map(item => {
      if (!item.image) {
        const seed = seeds.find(seed => seed.id === item.id);
        if (seed?.image) {
          updated = true;
          return { ...item, image: seed.image };
        }
      }
      return item;
    });

    return updated ? set(KEYS.products, synced) : true;
  }
};
