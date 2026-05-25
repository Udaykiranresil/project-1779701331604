const API_BASE = 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('ec_token');
}

function getUser() {
  const u = localStorage.getItem('ec_user');
  return u ? JSON.parse(u) : null;
}

function setAuth(token, user) {
  localStorage.setItem('ec_token', token);
  localStorage.setItem('ec_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('ec_token');
  localStorage.removeItem('ec_user');
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    if (res.status === 401) {
      clearAuth();
      window.location.href = '../pages/auth.html';
    }
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

// Cart stored in localStorage
function getCart() {
  const c = localStorage.getItem('ec_cart');
  return c ? JSON.parse(c) : [];
}

function saveCart(cart) {
  localStorage.setItem('ec_cart', JSON.stringify(cart));
  updateCartBadge();
}

function addToCart(product, qty = 1) {
  const cart = getCart();
  const existing = cart.find(i => i.product === product._id);
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.push({ product: product._id, name: product.name, price: product.price, quantity: qty });
  }
  saveCart(cart);
}

function removeFromCart(productId) {
  const cart = getCart().filter(i => i.product !== productId);
  saveCart(cart);
}

function clearCart() {
  saveCart([]);
}

function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  const count = getCart().reduce((s, i) => s + i.quantity, 0);
  badge.textContent = count;
  badge.style.display = count > 0 ? 'flex' : 'none';
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = '../pages/auth.html';
    return false;
  }
  return true;
}

function requireAdmin() {
  const user = getUser();
  if (!user || user.role !== 'admin') {
    showToast('Admin access required', 'error');
    return false;
  }
  return true;
}
