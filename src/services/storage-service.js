const KEYS = {
  products: 'catering_products',
  cart: 'catering_cart',
  orders: 'catering_orders',
  categories: 'catering_categories'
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

function getCollection(name) {
  const value = get(KEYS[name]);
  if (value === null) return [];
  if (!Array.isArray(value)) {
    readErrors.add(KEYS[name]);
    return [];
  }
  return value;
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

  getProducts() { return getCollection('products'); },
  saveProducts(list) { return set(KEYS.products, list); },

  getCart() { return getCollection('cart'); },
  saveCart(cart) { return set(KEYS.cart, cart); },
  clearCart() { return set(KEYS.cart, []); },

  getOrders() { return getCollection('orders'); },
  saveOrders(list) { return set(KEYS.orders, list); },

  getCategories() { return getCollection('categories'); },
  saveCategories(list) { return set(KEYS.categories, list); },

  seedProducts(seeds) {
    const stored = get(KEYS.products);
    if (readErrors.has(KEYS.products)) return false;
    if (stored !== null && !Array.isArray(stored)) {
      readErrors.add(KEYS.products);
      return false;
    }
    const existing = stored || [];

    if (!existing.length) {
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
