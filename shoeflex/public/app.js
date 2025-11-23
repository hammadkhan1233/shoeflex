const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('shoeflex_token');
}

function getUser() {
  const raw = localStorage.getItem('shoeflex_user');
  return raw ? JSON.parse(raw) : null;
}

function setAuth(token, user) {
  localStorage.setItem('shoeflex_token', token);
  localStorage.setItem('shoeflex_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('shoeflex_token');
  localStorage.removeItem('shoeflex_user');
}

function refreshNav() {
  const user = getUser();
  const navUser = document.getElementById('nav-user');
  const navAuth = document.getElementById('nav-auth');
  if (!navUser || !navAuth) return;
  if (user) {
    navUser.textContent = user.name.split(' ')[0];
    navUser.href = '/profile.html';
    navAuth.textContent = 'Logout';
    navAuth.href = '#';
    navAuth.onclick = (e) => {
      e.preventDefault();
      logout();
    };
  } else {
    navUser.textContent = 'Account';
    navUser.href = '/login.html';
    navAuth.textContent = 'Login';
    navAuth.href = '/login.html';
    navAuth.onclick = null;
  }
}

function logout() {
  clearAuth();
  window.location.href = '/';
}

function getCart() {
  const raw = localStorage.getItem('shoeflex_cart');
  return raw ? JSON.parse(raw) : [];
}

function setCart(cart) {
  localStorage.setItem('shoeflex_cart', JSON.stringify(cart));
  syncCartCount();
}

function syncCartCount() {
  const el = document.getElementById('cart-count');
  if (!el) return;
  const cart = getCart();
  el.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
}

async function loadFeaturedProducts() {
  try {
    const res = await fetch(`${API_BASE}/products`);
    const data = await res.json();
    const container = document.getElementById('featured-products');
    if (!container) return;
    const slice = data.slice(0, 4);
    container.innerHTML = slice.map(prod => productCardHTML(prod)).join('');
  } catch (err) {
    console.error(err);
  }
}

async function loadAllProducts() {
  try {
    const res = await fetch(`${API_BASE}/products`);
    const data = await res.json();
    window._allProducts = data;
    renderProducts(data);
  } catch (err) {
    console.error(err);
  }
}

function renderProducts(products) {
  const container = document.getElementById('product-list');
  if (!container) return;
  container.innerHTML = products.map(prod => productCardHTML(prod)).join('');
}

function productCardHTML(prod) {
  return `
    <div class="card">
      <img src="${prod.imageUrl || '/images/default-shoe.png'}" alt="${prod.name}">
      <h3>${prod.name}</h3>
      <p>${prod.brand} • ${prod.category}</p>
      <p class="price">₹${prod.price}</p>
      <button onclick="addToCart('${prod._id}', '${prod.name}', ${prod.price})">
        Add to Cart
      </button>
    </div>
  `;
}

function filterProducts() {
  const keyword = document.getElementById('search').value.toLowerCase();
  const category = document.getElementById('category').value;
  const all = window._allProducts || [];
  const filtered = all.filter(p => {
    const matchName = p.name.toLowerCase().includes(keyword);
    const matchCat = category ? p.category === category : true;
    return matchName && matchCat;
  });
  renderProducts(filtered);
}

function addToCart(id, name, price) {
  const size = 8; // default size, could be improved with selector
  const cart = getCart();
  const existing = cart.find(it => it.id === id && it.size === size);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price, size, qty: 1 });
  }
  setCart(cart);
  alert('Added to cart');
}

function renderCart() {
  const container = document.getElementById('cart-items');
  if (!container) return;
  const cart = getCart();
  if (!cart.length) {
    container.innerHTML = '<p>Your cart is empty.</p>';
    document.getElementById('cart-total').textContent = '0';
    return;
  }
  let total = 0;
  container.innerHTML = cart.map((item, idx) => {
    const line = item.price * item.qty;
    total += line;
    return `
      <div class="card" style="margin-bottom:0.75rem;">
        <h3>${item.name}</h3>
        <p>Size: ${item.size}</p>
        <p>Qty: ${item.qty}</p>
        <p class="price">₹${line}</p>
        <button onclick="removeFromCart(${idx})">Remove</button>
      </div>
    `;
  }).join('');
  document.getElementById('cart-total').textContent = total;
}

function removeFromCart(index) {
  const cart = getCart();
  cart.splice(index, 1);
  setCart(cart);
  renderCart();
}

async function checkout() {
  const user = getUser();
  const msg = document.getElementById('msg');
  if (!user) {
    if (msg) msg.textContent = 'Please login before placing order.';
    window.location.href = '/login.html';
    return;
  }
  const cart = getCart();
  if (!cart.length) {
    if (msg) msg.textContent = 'Cart is empty.';
    return;
  }

  try {
    const body = {
      items: cart.map(c => ({
        productId: c.id,
        qty: c.qty,
        size: c.size
      }))
    };
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + getToken()
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || 'Order failed');
    }
    setCart([]);
    if (msg) {
      msg.style.color = '#16a34a';
      msg.textContent = 'Order placed successfully!';
    }
  } catch (err) {
    console.error(err);
    if (msg) {
      msg.style.color = '#b91c1c';
      msg.textContent = err.message;
    }
  }
}

// Auth forms
function setupLoginForm() {
  const form = document.getElementById('login-form');
  const msg = document.getElementById('msg');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: document.getElementById('email').value,
          password: document.getElementById('password').value
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      setAuth(data.token, data.user);
      window.location.href = '/';
    } catch (err) {
      msg.textContent = err.message;
    }
  });
}

function setupSignupForm() {
  const form = document.getElementById('signup-form');
  const msg = document.getElementById('msg');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    try {
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('name').value,
          email: document.getElementById('email').value,
          password: document.getElementById('password').value
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Signup failed');
      setAuth(data.token, data.user);
      window.location.href = '/';
    } catch (err) {
      msg.textContent = err.message;
    }
  });
}

async function loadProfile() {
  const user = getUser();
  if (!user) {
    window.location.href = '/login.html';
    return;
  }
  const info = document.getElementById('profile-info');
  const ordersDiv = document.getElementById('orders');
  if (info) {
    info.innerHTML = `
      <p><strong>Name:</strong> ${user.name}</p>
      <p><strong>Email:</strong> ${user.email}</p>
    `;
  }
  try {
    const res = await fetch(`${API_BASE}/orders/my`, {
      headers: { 'Authorization': 'Bearer ' + getToken() }
    });
    const orders = await res.json();
    if (ordersDiv) {
      if (!orders.length) {
        ordersDiv.innerHTML = '<p>No orders yet.</p>';
      } else {
        ordersDiv.innerHTML = orders.map(o => {
          const items = o.orderItems.map(it =>
            `${it.name} (x${it.qty})`
          ).join(', ');
          return `
            <div class="card" style="margin-bottom:0.75rem;">
              <p><strong>Items:</strong> ${items}</p>
              <p><strong>Total:</strong> ₹${o.totalPrice}</p>
              <p><strong>Status:</strong> ${o.status}</p>
            </div>
          `;
        }).join('');
      }
    }
  } catch (err) {
    console.error(err);
  }
}
