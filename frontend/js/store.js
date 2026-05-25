// ── State ──
let allProducts = [];
let currentPage = 'shop';

// ── Init ──
document.addEventListener('DOMContentLoaded', async () => {
  const user = getUser();
  if (!user) {
    window.location.href = 'pages/auth.html';
    return;
  }
  document.getElementById('user-name').textContent = user.name;
  if (user.role === 'admin') {
    document.getElementById('admin-nav').style.display = 'flex';
  }
  updateCartBadge();
  await loadProducts();
  showPage('shop');
});

// ── Navigation ──
function showPage(page) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelectorAll('.page-nav-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.page === page)
  );
  if (page === 'orders') loadOrders();
  if (page === 'admin-products') loadAdminProducts();
  if (page === 'admin-orders') loadAdminOrders();
}

// ── Products ──
async function loadProducts() {
  try {
    const data = await apiFetch('/products');
    allProducts = data.products || [];
    renderProducts(allProducts);
  } catch (e) {
    showToast(e.message, 'error');
  }
}

function renderProducts(products) {
  const grid = document.getElementById('product-grid');
  if (!products.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <svg viewBox="0 0 24 24" fill="none"><path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>
      <p>No products found</p></div>`;
    return;
  }
  grid.innerHTML = products.map(p => `
    <div class="product-card" onclick="openProduct('${p._id}')">
      <div class="product-img">
        ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.name}" onerror="this.parentNode.innerHTML='🛍️'"/>` : getCategoryEmoji(p.category)}
      </div>
      <div class="product-body">
        <div class="product-category">${p.category}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-footer">
          <span class="product-price">₹${p.price.toLocaleString()}</span>
          <button class="btn-cart" onclick="event.stopPropagation();quickAdd('${p._id}')" ${p.stock === 0 ? 'disabled style="opacity:0.5"' : ''}>
            ${p.stock === 0 ? 'Out' : '+ Cart'}
          </button>
        </div>
        <div class="stock-badge ${p.stock === 0 ? 'out' : ''}">${p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}</div>
      </div>
    </div>
  `).join('');
}

function getCategoryEmoji(cat) {
  const map = { Electronics: '📱', Clothing: '👕', Books: '📚', Home: '🏠', Sports: '⚽', Beauty: '💄', Toys: '🧸', Other: '🛍️' };
  return map[cat] || '🛍️';
}

function quickAdd(id) {
  const p = allProducts.find(x => x._id === id);
  if (!p) return;
  addToCart(p);
  showToast(`${p.name} added to cart!`);
}

function filterProducts() {
  const cat = document.getElementById('filter-cat').value;
  const sort = document.getElementById('filter-sort').value;
  let filtered = [...allProducts];
  if (cat && cat !== 'all') filtered = filtered.filter(p => p.category === cat);
  if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
  else if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
  renderProducts(filtered);
}

function searchProducts() {
  const q = document.getElementById('header-search').value.toLowerCase().trim();
  if (!q) { renderProducts(allProducts); return; }
  const filtered = allProducts.filter(p =>
    p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
  );
  if (currentPage !== 'shop') showPage('shop');
  renderProducts(filtered);
}

// ── Product Detail Modal ──
function openProduct(id) {
  const p = allProducts.find(x => x._id === id);
  if (!p) return;
  document.getElementById('detail-img').innerHTML = p.imageUrl
    ? `<img src="${p.imageUrl}" alt="${p.name}" style="width:100%;max-height:240px;object-fit:cover;border-radius:8px" onerror="this.outerHTML='<div style=font-size:4rem;text-align:center;padding:2rem>${getCategoryEmoji(p.category)}</div>"/>`
    : `<div style="font-size:4rem;text-align:center;padding:2rem">${getCategoryEmoji(p.category)}</div>`;
  document.getElementById('detail-category').textContent = p.category;
  document.getElementById('detail-name').textContent = p.name;
  document.getElementById('detail-price').textContent = `₹${p.price.toLocaleString()}`;
  document.getElementById('detail-desc').textContent = p.description || 'No description available.';
  document.getElementById('detail-stock').textContent = p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`;
  document.getElementById('detail-stock').className = `stock-badge ${p.stock === 0 ? 'out' : ''}`;
  const addBtn = document.getElementById('detail-add-btn');
  addBtn.disabled = p.stock === 0;
  addBtn.onclick = () => { addToCart(p); showToast(`${p.name} added!`); closeModal('product-modal'); };
  openModal('product-modal');
}

// ── Cart ──
function openCart() {
  renderCart();
  document.getElementById('cart-sidebar').classList.add('open');
  document.getElementById('cart-overlay').classList.add('show');
}

function closeCart() {
  document.getElementById('cart-sidebar').classList.remove('open');
  document.getElementById('cart-overlay').classList.remove('show');
}

function renderCart() {
  const cart = getCart();
  const el = document.getElementById('cart-items');
  if (!cart.length) {
    el.innerHTML = `<div class="cart-empty"><p>Your cart is empty</p></div>`;
    document.getElementById('cart-total-val').textContent = '₹0';
    return;
  }
  el.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₹${item.price.toLocaleString()} × ${item.quantity}</div>
      </div>
      <div class="qty-control">
        <button class="qty-btn" onclick="changeQty('${item.product}', -1)">−</button>
        <span>${item.quantity}</span>
        <button class="qty-btn" onclick="changeQty('${item.product}', 1)">+</button>
      </div>
    </div>
  `).join('');
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  document.getElementById('cart-total-val').textContent = `₹${total.toLocaleString()}`;
}

function changeQty(id, delta) {
  const cart = getCart();
  const item = cart.find(i => i.product === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) removeFromCart(id);
  else saveCart(cart);
  renderCart();
}

function goToCheckout() {
  const cart = getCart();
  if (!cart.length) { showToast('Cart is empty', 'error'); return; }
  closeCart();
  renderCheckoutSummary();
  showPage('checkout');
}

// ── Checkout ──
function renderCheckoutSummary() {
  const cart = getCart();
  const el = document.getElementById('checkout-items');
  el.innerHTML = cart.map(i => `
    <div class="order-summary-item"><span>${i.name} × ${i.quantity}</span><span>₹${(i.price * i.quantity).toLocaleString()}</span></div>
  `).join('');
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  document.getElementById('checkout-total').textContent = `₹${total.toLocaleString()}`;
}

async function placeOrder() {
  const cart = getCart();
  if (!cart.length) return showToast('Cart is empty', 'error');

  const street = document.getElementById('addr-street').value.trim();
  const city = document.getElementById('addr-city').value.trim();
  const state = document.getElementById('addr-state').value.trim();
  const zip = document.getElementById('addr-zip').value.trim();

  if (!street || !city || !state || !zip) {
    return showToast('Please fill in the shipping address', 'error');
  }

  const btn = document.getElementById('place-order-btn');
  btn.disabled = true; btn.textContent = 'Placing order…';

  try {
    await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map(i => ({ product: i.product, quantity: i.quantity })),
        shippingAddress: { street, city, state, zip },
      }),
    });
    clearCart();
    showToast('Order placed successfully! 🎉');
    showPage('orders');
    // Clear form
    ['addr-street','addr-city','addr-state','addr-zip'].forEach(id => document.getElementById(id).value = '');
  } catch (e) {
    showToast(e.message, 'error');
    btn.disabled = false; btn.textContent = 'Place Order';
    return;
  }
  btn.disabled = false; btn.textContent = 'Place Order';
}

// ── Orders ──
async function loadOrders() {
  const el = document.getElementById('orders-list');
  el.innerHTML = '<p style="color:var(--muted);padding:1rem">Loading…</p>';
  try {
    const data = await apiFetch('/orders');
    if (!data.orders.length) {
      el.innerHTML = `<div class="empty-state"><p>No orders yet. Start shopping!</p></div>`;
      return;
    }
    el.innerHTML = data.orders.map(o => `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div class="order-id">#${o._id.slice(-8).toUpperCase()}</div>
            <div class="order-date">${new Date(o.createdAt).toLocaleDateString('en-IN', {day:'numeric',month:'short',year:'numeric'})}</div>
          </div>
          <span class="status-badge status-${o.status}">${o.status}</span>
        </div>
        <div class="order-items-list">${o.items.map(i => `${i.name} × ${i.quantity}`).join(' · ')}</div>
        <div class="order-total">Total: ₹${o.totalAmount.toLocaleString()}</div>
      </div>
    `).join('');
  } catch (e) {
    el.innerHTML = `<p style="color:red">${e.message}</p>`;
  }
}

// ── Admin: Products ──
async function loadAdminProducts() {
  const el = document.getElementById('admin-products-body');
  el.innerHTML = '<tr><td colspan="6" style="color:var(--muted);padding:1rem">Loading…</td></tr>';
  try {
    const data = await apiFetch('/products');
    allProducts = data.products;
    if (!data.products.length) {
      el.innerHTML = '<tr><td colspan="6" style="color:var(--muted);padding:1rem">No products yet.</td></tr>';
      return;
    }
    el.innerHTML = data.products.map(p => `
      <tr>
        <td>${p.name}</td>
        <td>${p.category}</td>
        <td>₹${p.price.toLocaleString()}</td>
        <td>${p.stock}</td>
        <td><span class="status-badge ${p.stock > 0 ? 'status-delivered' : 'status-cancelled'}">${p.stock > 0 ? 'In Stock' : 'Out'}</span></td>
        <td class="action-btns">
          <button class="btn btn-secondary btn-sm" onclick="openEditProduct('${p._id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p._id}')">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    el.innerHTML = `<tr><td colspan="6" style="color:red">${e.message}</td></tr>`;
  }
}

function openAddProduct() {
  document.getElementById('product-form-title').textContent = 'Add Product';
  document.getElementById('product-form').reset();
  document.getElementById('product-edit-id').value = '';
  openModal('product-form-modal');
}

function openEditProduct(id) {
  const p = allProducts.find(x => x._id === id);
  if (!p) return;
  document.getElementById('product-form-title').textContent = 'Edit Product';
  document.getElementById('product-edit-id').value = p._id;
  document.getElementById('pf-name').value = p.name;
  document.getElementById('pf-desc').value = p.description || '';
  document.getElementById('pf-price').value = p.price;
  document.getElementById('pf-category').value = p.category;
  document.getElementById('pf-stock').value = p.stock;
  document.getElementById('pf-img').value = p.imageUrl || '';
  openModal('product-form-modal');
}

async function saveProduct() {
  const id = document.getElementById('product-edit-id').value;
  const body = {
    name: document.getElementById('pf-name').value.trim(),
    description: document.getElementById('pf-desc').value.trim(),
    price: Number(document.getElementById('pf-price').value),
    category: document.getElementById('pf-category').value,
    stock: Number(document.getElementById('pf-stock').value),
    imageUrl: document.getElementById('pf-img').value.trim(),
  };
  if (!body.name || !body.price) return showToast('Name and price are required', 'error');

  const btn = document.getElementById('save-product-btn');
  btn.disabled = true;
  try {
    if (id) {
      await apiFetch(`/products/${id}`, { method: 'PUT', body: JSON.stringify(body) });
      showToast('Product updated!');
    } else {
      await apiFetch('/products', { method: 'POST', body: JSON.stringify(body) });
      showToast('Product created!');
    }
    closeModal('product-form-modal');
    loadAdminProducts();
  } catch (e) {
    showToast(e.message, 'error');
    btn.disabled = false;
  }
  btn.disabled = false;
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  try {
    await apiFetch(`/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted.');
    loadAdminProducts();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Admin: Orders ──
async function loadAdminOrders() {
  const el = document.getElementById('admin-orders-body');
  el.innerHTML = '<tr><td colspan="5" style="color:var(--muted);padding:1rem">Loading…</td></tr>';
  try {
    const data = await apiFetch('/orders');
    if (!data.orders.length) {
      el.innerHTML = '<tr><td colspan="5" style="color:var(--muted);padding:1rem">No orders yet.</td></tr>';
      return;
    }
    el.innerHTML = data.orders.map(o => `
      <tr>
        <td>#${o._id.slice(-8).toUpperCase()}</td>
        <td>${o.user?.name || 'N/A'}</td>
        <td>₹${o.totalAmount.toLocaleString()}</td>
        <td>
          <select class="filter-select" onchange="updateOrderStatus('${o._id}', this.value)" style="padding:0.3rem 0.6rem;font-size:0.8rem">
            ${['pending','processing','shipped','delivered','cancelled'].map(s =>
              `<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`
            ).join('')}
          </select>
        </td>
        <td>${new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
      </tr>
    `).join('');
  } catch (e) {
    el.innerHTML = `<tr><td colspan="5" style="color:red">${e.message}</td></tr>`;
  }
}

async function updateOrderStatus(id, status) {
  try {
    await apiFetch(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    showToast('Status updated!');
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Modal helpers ──
function openModal(id) {
  document.getElementById(id).classList.add('show');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('show');
}

// ── Logout ──
function logout() {
  clearAuth();
  clearCart();
  window.location.href = 'pages/auth.html';
}
