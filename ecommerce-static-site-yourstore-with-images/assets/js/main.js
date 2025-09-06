/* main.js — handles UI rendering, cart (localStorage), filtering and checkout logic
   Comments throughout so beginners can follow. */

// Utility: format price
function formatPrice(n){ return '₹' + n.toFixed(2); }

// Cart helpers
const CART_KEY = 'shop_cart_v1';
function getCart(){ return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartCount(); }
function updateCartCount(){ const count = getCart().reduce((s,i)=>s+i.qty,0); document.querySelectorAll('#cart-count, #cart-count-2, #cart-count-3').forEach(el=>{ if(el) el.textContent = count; }); }

// Add to cart
function addToCart(productId, qty=1){
  const products = window.PRODUCTS || [];
  const prod = products.find(p=>p.id === productId);
  if(!prod) return;
  const cart = getCart();
  const item = cart.find(i=>i.id===productId);
  if(item) item.qty += qty; else cart.push({ id: productId, qty });
  saveCart(cart);
}

function removeFromCart(productId){ let cart = getCart(); cart = cart.filter(i=>i.id!==productId); saveCart(cart); renderCartPage(); }
function updateQty(productId, qty){ const cart = getCart(); const item = cart.find(i=>i.id===productId); if(!item) return; item.qty = Math.max(1, qty); saveCart(cart); renderCartPage(); }

// Render helpers for pages
function renderCategories(){ const container = document.getElementById('categories-list'); if(!container) return; const cats = Array.from(new Set((window.PRODUCTS||[]).map(p=>p.category))); container.innerHTML = cats.map(c=>`<a class="category-card" href="products.html?category=${encodeURIComponent(c)}">${c}</a>`).join(''); }

function renderFeatured(){ const el = document.getElementById('featured-products'); if(!el) return; const featured = (window.PRODUCTS||[]).filter(p=>p.featured); el.innerHTML = featured.map(p=>productCardHtml(p)).join(''); }

function productCardHtml(p){ return `
  <article class="card">
    <a href="product.html?id=${p.id}"><img src="${p.image}" alt="${p.title}"></a>
    <h3>${p.title}</h3>
    <p class="muted">${p.category}</p>
    <p class="price">${formatPrice(p.price)}</p>
    <div class="card-actions"><button data-id="${p.id}" class="add-cart small-btn">Add to cart</button>
    <a href="product.html?id=${p.id}" class="small-btn link">View</a></div>
  </article>
`; }

function renderProductsPage(){ const list = document.getElementById('products-list'); if(!list) return; const search = document.getElementById('search'); const catFilter = document.getElementById('category-filter');
  // populate category filter
  const cats = Array.from(new Set((window.PRODUCTS||[]).map(p=>p.category))); catFilter.innerHTML = '<option value="all">All categories</option>'+cats.map(c=>`<option value="${c}">${c}</option>`).join('');
  // read query param category
  const qp = new URLSearchParams(location.search); const qCategory = qp.get('category'); if(qCategory){ catFilter.value = qCategory; }
  function refresh(){ const q = (search?.value || '').toLowerCase(); const selected = catFilter.value; const filtered = (window.PRODUCTS||[]).filter(p=>{
    return (selected==='all' || p.category===selected) && (p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }); list.innerHTML = filtered.map(productCardHtml).join(''); }
  // event listeners
  search?.addEventListener('input', refresh); catFilter?.addEventListener('change', refresh);
  refresh();
}

function renderProductDetail(){ const container = document.getElementById('product-container'); if(!container) return; const qp = new URLSearchParams(location.search); const id = qp.get('id'); const prod = (window.PRODUCTS||[]).find(p=>p.id===id); if(!prod){ container.innerHTML = '<p>Product not found.</p>'; return; }
  container.innerHTML = `
  <div class="product-grid">
    <div><img src="${prod.image}" alt="${prod.title}"></div>
    <div>
      <h1>${prod.title}</h1>
      <p class="muted">${prod.category}</p>
      <p class="price large">${formatPrice(prod.price)}</p>
      <p>${prod.description}</p>
      <label>Quantity <input id="qty" type="number" min="1" value="1"></label>
      <div class="actions">
        <button id="add-to-cart-btn" class="btn">Add to cart</button>
        <a href="cart.html" class="btn ghost">View Cart</a>
      </div>
    </div>
  </div>
  `;
  document.getElementById('add-to-cart-btn').addEventListener('click', ()=>{ const q = parseInt(document.getElementById('qty').value||1,10); addToCart(prod.id, q); alert('Added to cart'); });
}

function renderCartPage(){ const container = document.getElementById('cart-items'); const summary = document.getElementById('cart-summary'); if(!container) return; const cart = getCart(); if(cart.length===0){ container.innerHTML = '<p>Your cart is empty.</p>'; summary.innerHTML = ''; document.getElementById('checkout-btn').style.display='none'; return; }
  const products = window.PRODUCTS || [];
  const rows = cart.map(item=>{
    const p = products.find(x=>x.id===item.id) || { title: 'Unknown', price:0 };
    return `
      <div class="cart-row">
        <img src="${p.image}" alt="${p.title}">
        <div class="cart-info">
          <h3>${p.title}</h3>
          <p class="muted">${p.category || ''}</p>
          <p class="price">${formatPrice(p.price)}</p>
        </div>
        <div class="cart-actions">
          <input type="number" min="1" data-id="${item.id}" class="cart-qty" value="${item.qty}">
          <button data-id="${item.id}" class="remove-cart small-btn">Remove</button>
        </div>
      </div>
    `;
  }).join('');
  container.innerHTML = rows;
  // summary
  const subtotal = cart.reduce((s,i)=>{
    const p = products.find(x=>x.id===i.id); return s + ((p?.price||0)*i.qty);
  }, 0);
  summary.innerHTML = `<p>Subtotal: <strong>${formatPrice(subtotal)}</strong></p>`;
  document.getElementById('checkout-btn').style.display = 'inline-block';
  // attach listeners
  document.querySelectorAll('.remove-cart').forEach(btn=> btn.addEventListener('click', e=>{ removeFromCart(e.target.dataset.id); }));
  document.querySelectorAll('.cart-qty').forEach(inp=> inp.addEventListener('change', e=>{ updateQty(e.target.dataset.id, parseInt(e.target.value||1,10)); }));
}

function handleAddCartButtons(){ document.body.addEventListener('click', function(e){ if(e.target.matches('.add-cart')){ const id = e.target.dataset.id; addToCart(id,1); alert('Added to cart'); } }); }

function handleCheckoutForm(){ const form = document.getElementById('checkout-form'); if(!form) return; form.addEventListener('submit', function(e){ e.preventDefault(); // simple validation
    const name = document.getElementById('name').value.trim(); const email = document.getElementById('email').value.trim(); const address = document.getElementById('address').value.trim(); const payment = document.getElementById('payment').value;
    if(!name || !email || !address){ alert('Please fill all required fields'); return; }
    // simulate payment / order
    const order = { id: 'ORD' + Date.now(), date: new Date().toISOString(), name, email, address, payment, items: getCart() };
    // save order to session so order-confirmation can read it
    sessionStorage.setItem('last_order', JSON.stringify(order));
    // clear cart
    localStorage.removeItem(CART_KEY);
    // redirect to confirmation
    location.href = 'order-confirmation.html';
  }); }

function renderOrderConfirmation(){ const el = document.getElementById('order-message'); if(!el) return; const o = JSON.parse(sessionStorage.getItem('last_order')||'null'); if(!o){ el.textContent = 'No recent order found.'; return; } el.innerHTML = `Your order <strong>${o.id}</strong> has been placed on ${new Date(o.date).toLocaleString()}. We sent a confirmation to <strong>${o.email}</strong>.`; }

// Initialization: run on every page load
document.addEventListener('DOMContentLoaded', ()=>{
  // set year in footers
  document.querySelectorAll('#year,#year2,#year3,#year4,#year5,#year6').forEach(el=>{ if(el) el.textContent = new Date().getFullYear(); });
  updateCartCount(); handleAddCartButtons(); renderCategories(); renderFeatured(); renderProductsPage(); renderProductDetail(); renderCartPage(); handleCheckoutForm(); renderOrderConfirmation();
});
