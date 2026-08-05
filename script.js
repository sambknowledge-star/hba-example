const wishlistButtons = document.querySelectorAll('.wishlist-btn');
const addToCartButtons = document.querySelectorAll('.add-to-cart');
const cartToggle = document.getElementById('cartToggle');
const closeCart = document.getElementById('closeCart');
const cartOverlay = document.getElementById('cartOverlay');
const cartTray = document.getElementById('cartTray');
const cartItemsContainer = document.getElementById('cartItems');
const cartSubtotalElement = document.getElementById('cartSubtotal');
const cartTotalElement = document.getElementById('cartTotal');
const cartCountElements = document.querySelectorAll('.cart-count');
const proceedToCheckoutButton = document.getElementById('proceedToCheckout');
const careLink = document.getElementById('care-link');
const careModal = document.getElementById('careModal');
const closeModalButton = document.querySelector('.modal-close');
const productSearchInput = document.getElementById('productSearch');
const emptyState = document.getElementById('emptyState');
const categoryFilter = document.getElementById('categoryFilter');
let activeCategory = '';
const salesContainer = document.getElementById('salesContainer');
const saleForm = document.getElementById('saleForm');
const saleIdInput = document.getElementById('saleId');
const saleNameInput = document.getElementById('saleName');
const saleDescriptionInput = document.getElementById('saleDescription');
const saleProductSelect = document.getElementById('saleProductSelect');
const saleItemNameInput = document.getElementById('saleItemName');
const saleOriginalPriceInput = document.getElementById('saleOriginalPrice');
const saleDiscountedPriceInput = document.getElementById('saleDiscountedPrice');
const saleItemsList = document.getElementById('saleItemsList');
const addSaleItemButton = document.getElementById('addSaleItemBtn');
const resetSaleButton = document.getElementById('resetSale');
const saveSaleButton = document.getElementById('saveSale');
const saleList = document.getElementById('saleList');

const DELIVERY_FEE = 120;
const SHEETDB_API_URL = 'https://sheetdb.io/api/v1/fu34povcv1thc';
const CART_STORAGE_KEY = 'crotchetifyCart';
const LEGACY_CART_STORAGE_KEY = 'crochetCart';
const SALES_STORAGE_KEY = 'hiba_sales_v1';
let cart = [];
let sales = [];
let saleDraftItems = [];

function parseJsonField(value) {
  if (value == null || value === '') return [];
  try {
    return JSON.parse(value);
  } catch (e) {
    return String(value).split(',').map((item) => item.trim()).filter(Boolean);
  }
}

function serializeProductForSheetDB(product) {
  return {
    id: product.id,
    itemType: 'product',
    name: product.name,
    price: product.price,
    category: product.category || '',
    colors: JSON.stringify(product.colors || []),
    sizes: JSON.stringify(product.sizes || []),
    phoneModels: JSON.stringify(product.phoneModels || []),
    patterns: JSON.stringify(product.patterns || []),
    personalizationLabel: product.personalizationLabel || '',
    processingTime: product.processingTime || '',
    deliveryTime: product.deliveryTime || '',
    sizePrices: JSON.stringify(product.sizePrices || {}),
    images: JSON.stringify(product.images || [])
  };
}

async function fetchProductsFromSheetDB() {
  const response = await fetch(`${SHEETDB_API_URL}?itemType=product`);
  if (!response.ok) {
    throw new Error('Unable to fetch products from SheetDB');
  }
  const json = await response.json();
  const rows = Array.isArray(json) ? json : Array.isArray(json?.value) ? json.value : [];
  return rows
    .map((row) => ({
      itemType: String(row.itemType || row.ItemType || row.itemtype || '').toLowerCase(),
      id: String(row.id || row.ID || row.Id || row.id || ''),
      name: row.name || row.productName || row.ProductName || '',
      price: Number(row.price || row.Price || 0),
      category: row.category || row.Category || '',
      colors: parseJsonField(row.colors),
      sizes: parseJsonField(row.sizes),
      phoneModels: parseJsonField(row.phoneModels),
      patterns: parseJsonField(row.patterns),
      personalizationLabel: row.personalizationLabel || row.personalizationlabel || '',
      processingTime: row.processingTime || row.processingTime || '',
      deliveryTime: row.deliveryTime || row.deliveryTime || '',
      sizePrices: typeof row.sizePrices === 'object' ? row.sizePrices : parseJsonField(row.sizePrices),
      images: parseJsonField(row.images)
    }))
    .filter((product) => product.itemType === 'product' && product.id && product.name);
}

async function createProductInSheetDB(product) {
  const payload = {
    data: [serializeProductForSheetDB(product)]
  };
  const response = await fetch(SHEETDB_API_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error('Unable to save product to SheetDB');
  }
  return response.json();
}

async function updateProductInSheetDB(product) {
  const payload = {
    data: serializeProductForSheetDB(product)
  };
  const response = await fetch(`${SHEETDB_API_URL}/id/${encodeURIComponent(product.id)}`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error('Unable to update product in SheetDB');
  }
  return response.json();
}

async function deleteProductFromSheetDB(id) {
  const response = await fetch(`${SHEETDB_API_URL}/id/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json'
    }
  });
  if (!response.ok) {
    throw new Error('Unable to delete product from SheetDB');
  }
  return response.json();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRupees(amount) {
  return `Rs ${amount.toLocaleString('en-IN')}`;
}

function updateCartCount() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCountElements.forEach((el) => {
    el.textContent = totalItems;
  });
}

function updateCartSummary() {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal > 0 ? subtotal + DELIVERY_FEE : 0;
  cartSubtotalElement.textContent = formatRupees(subtotal);
  cartTotalElement.textContent = formatRupees(total);
}

function renderCart() {
  cartItemsContainer.innerHTML = '';
  const cartStatus = document.querySelector('.cart-status');

  if (cart.length === 0) {
    cartStatus.innerHTML = '<p class="cart-empty">Your cart is empty. Add a crochet item to get started.</p>';
    updateCartSummary();
    updateCartCount();
    updateProceedButton();
    return;
  }

  cartStatus.innerHTML = '';

  cart.forEach((item, index) => {
    const variantParts = [];
    if (item.size) variantParts.push(item.size);
    if (item.color) variantParts.push(item.color);
    if (item.phoneModel) variantParts.push(item.phoneModel);
    if (item.pattern) variantParts.push(item.pattern);
    const variantLabel = variantParts.length ? ` • ${variantParts.join(' • ')}` : '';
    const itemRow = document.createElement('div');
    itemRow.className = 'cart-item';
    itemRow.innerHTML = `
      <div class="item-details">
        <h4>${item.name}${variantLabel}</h4>
        <p>${formatRupees(item.price)} × ${item.quantity}</p>
      </div>
      <div class="item-actions">
        <button class="qty-btn" data-action="decrease" data-index="${index}" type="button">−</button>
        <span>${item.quantity}</span>
        <button class="qty-btn" data-action="increase" data-index="${index}" type="button">+</button>
        <button class="remove-btn" data-index="${index}" type="button" aria-label="Remove item">×</button>
      </div>
    `;
    cartItemsContainer.appendChild(itemRow);
  });

  updateCartSummary();
  updateCartCount();
  updateProceedButton();
}

function openCart() {
  cartTray.classList.add('active');
  cartOverlay.classList.add('active');
}

function closeCartTray() {
  cartTray.classList.remove('active');
  cartOverlay.classList.remove('active');
}

function addItemToCart(id, name, price, size, color, phoneModel, pattern, personalization) {
  const existingItem = cart.find((item) => item.id === id && item.size === size && item.color === color && item.phoneModel === phoneModel && item.pattern === pattern && item.personalization === personalization);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ id, name, price, size: size || '', color: color || '', phoneModel: phoneModel || '', pattern: pattern || '', personalization: personalization || '', quantity: 1 });
  }
  renderCart();
  openCart();
}

function updateProceedButton() {
  if (!proceedToCheckoutButton) return;
  proceedToCheckoutButton.disabled = cart.length === 0;
}

function saveCartAndRedirect() {
  if (cart.length === 0) return;
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
  window.location.href = 'checkout.html';
}

function changeCartQuantity(index, amount) {
  if (!cart[index]) return;
  cart[index].quantity += amount;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }
  renderCart();
}

function removeCartItem(index) {
  cart.splice(index, 1);
  renderCart();
}

function handleCartActions(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const index = parseInt(button.dataset.index, 10);
  const action = button.dataset.action;
  if (button.classList.contains('remove-btn')) {
    removeCartItem(index);
    return;
  }
  if (action === 'increase') {
    changeCartQuantity(index, 1);
  }
  if (action === 'decrease') {
    changeCartQuantity(index, -1);
  }
}

function filterProducts() {
  const query = productSearchInput?.value.trim().toLowerCase() || '';
  let visibleCount = 0;
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll('.product-card'));
  cards.forEach((card) => {
    const searchableText = (card.dataset.search || card.textContent).toLowerCase();
    const category = (card.dataset.category || '').toLowerCase();
    const matchesQuery = searchableText.includes(query);
    const matchesCategory = !activeCategory || category === activeCategory.toLowerCase();
    const matches = matchesQuery && matchesCategory;
    card.classList.toggle('is-hidden', !matches);
    if (matches) visibleCount += 1;
  });

  if (emptyState) {
    emptyState.style.display = visibleCount === 0 ? 'flex' : 'none';
  }
}

productSearchInput?.addEventListener('input', filterProducts);
categoryFilter?.addEventListener('click', (event) => {
  const button = event.target.closest('.category-pill');
  if (!button) return;
  activeCategory = button.dataset.category || '';
  categoryFilter.querySelectorAll('.category-pill').forEach((pill) => {
    pill.classList.toggle('active', pill === button);
  });
  filterProducts();
});
filterProducts();

wishlistButtons.forEach((button) => {
  button.addEventListener('click', () => {
    button.classList.toggle('active');
    button.textContent = button.classList.contains('active') ? '♥' : '♡';
  });
});

addToCartButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const itemId = button.dataset.id || button.dataset.name;
    const itemName = button.dataset.name;
    const itemPrice = Number(button.dataset.price);
    const itemSize = button.dataset.size || '';
    const itemColor = button.dataset.color || '';
    const itemPhoneModel = button.dataset.phoneModel || '';
    const itemPattern = button.dataset.pattern || '';
    const itemPersonalization = button.dataset.personalization || '';
    addItemToCart(itemId, itemName, itemPrice, itemSize, itemColor, itemPhoneModel, itemPattern, itemPersonalization);
  });
});

cartToggle?.addEventListener('click', openCart);
closeCart?.addEventListener('click', closeCartTray);
cartOverlay?.addEventListener('click', closeCartTray);
cartTray?.addEventListener('click', handleCartActions);
proceedToCheckoutButton?.addEventListener('click', saveCartAndRedirect);

renderCart();

function openModal() {
  careModal?.classList.add('open');
  careModal?.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  careModal?.classList.remove('open');
  careModal?.setAttribute('aria-hidden', 'true');
}

if (careLink) {
  careLink.addEventListener('click', (event) => {
    event.preventDefault();
    openModal();
  });
}

if (closeModalButton) {
  closeModalButton.addEventListener('click', closeModal);
}

if (careModal) {
  careModal.addEventListener('click', (event) => {
    if (event.target === careModal) {
      closeModal();
    }
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeModal();
    closeCartTray();
  }
});

const yearElements = document.querySelectorAll('.year');
yearElements.forEach((element) => {
  element.textContent = new Date().getFullYear();
});

/* Admin / Login + Product CRUD (localStorage) */
const loginFab = document.getElementById('loginFab');
const loginModal = document.getElementById('loginModal');
const closeLogin = document.getElementById('closeLogin');
const cancelLogin = document.getElementById('cancelLogin');
const loginForm = document.getElementById('loginForm');
const loginId = document.getElementById('loginId');
const loginPass = document.getElementById('loginPass');
const loginErrorEl = document.getElementById('loginError');
let loginAttempts = 0;
let lockoutUntil = 0; // timestamp in ms
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30 * 1000; // 30 seconds

const adminModal = document.getElementById('adminModal');
const closeAdmin = document.getElementById('closeAdmin');

const PRODUCT_STORAGE_KEY = 'crotchet_products_v1';
let products = [];

function loadSales() {
  try {
    sales = JSON.parse(localStorage.getItem(SALES_STORAGE_KEY) || '[]');
  } catch (e) {
    sales = [];
  }
}

function saveSalesToStorage() {
  localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(sales));
  try {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: 'salesUpdated' }, '*');
    } else {
      localStorage.setItem('salesLastUpdatedAt', Date.now().toString());
    }
  } catch (e) {
    // ignore
  }
}

function populateSaleProductOptions() {
  if (!saleProductSelect) return;
  const currentValue = saleProductSelect.value;
  saleProductSelect.innerHTML = '<option value="">Choose a product</option>';
  products.forEach((product) => {
    const option = document.createElement('option');
    option.value = product.name;
    option.textContent = product.name;
    saleProductSelect.appendChild(option);
  });
  if (currentValue) {
    saleProductSelect.value = currentValue;
  }
}

function resetSaleForm() {
  if (saleForm) saleForm.reset();
  if (saleIdInput) saleIdInput.value = '';
  saleDraftItems = [];
  renderSaleDraftItems();
}

function renderSaleDraftItems() {
  if (!saleItemsList) return;
  saleItemsList.innerHTML = '';
  if (!saleDraftItems.length) {
    saleItemsList.innerHTML = '<div class="sale-empty">Add one or more products to this discount.</div>';
    return;
  }
  const fragment = document.createDocumentFragment();
  saleDraftItems.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'sale-item-chip';
    row.innerHTML = `
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <div class="sale-prices">
          <span class="original-price">${formatRupees(item.originalPrice)}</span>
          <span class="discounted-price">${formatRupees(item.discountedPrice)}</span>
        </div>
      </div>
      <button class="btn btn-small" type="button" data-index="${index}">Remove</button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      saleDraftItems.splice(index, 1);
      renderSaleDraftItems();
    });
    fragment.appendChild(row);
  });
  saleItemsList.appendChild(fragment);
}

function renderSalesOnSite() {
  if (!salesContainer) return;
  salesContainer.innerHTML = '';
  if (!sales.length) {
    // don't show a placeholder when there are no sales; keep the section empty
    return;
  }
  const fragment = document.createDocumentFragment();
  sales.forEach((sale) => {
    const card = document.createElement('article');
    card.className = 'sale-card';
    card.innerHTML = `
      <div class="sale-card-header">
        <div>
          <span class="sale-badge">✨ ${escapeHtml(sale.name || 'Special Offer')}</span>
          <p class="sale-description">${escapeHtml(sale.description || 'Limited-time offer available now.')}</p>
        </div>
      </div>
      <div class="sale-items-list">
        ${sale.items.map((item) => `
          <div class="sale-item-chip">
            <strong>${escapeHtml(item.name)}</strong>
            <div class="sale-prices">
              <span class="original-price">${formatRupees(Number(item.originalPrice || 0))}</span>
              <span class="discounted-price">${formatRupees(Number(item.discountedPrice || 0))}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    fragment.appendChild(card);
  });
  salesContainer.appendChild(fragment);
}

function renderSalesListInAdmin() {
  if (!saleList) return;
  saleList.innerHTML = '';
  if (!sales.length) {
    saleList.innerHTML = '<div class="sale-empty">No discounts saved yet.</div>';
    return;
  }
  const fragment = document.createDocumentFragment();
  sales.slice().reverse().forEach((sale) => {
    const row = document.createElement('div');
    row.className = 'sale-card';
    row.innerHTML = `
      <div class="sale-card-header">
        <div>
          <strong>${escapeHtml(sale.name || 'Special Offer')}</strong>
          <p class="sale-description">${escapeHtml(sale.description || '')}</p>
        </div>
        <div class="admin-product-actions">
          <button class="btn btn-small" type="button" data-edit="${sale.id}">Edit</button>
          <button class="btn btn-small" type="button" data-delete="${sale.id}">Delete</button>
        </div>
      </div>
      <div class="sale-items-list">
        ${sale.items.map((item) => `
          <div class="sale-item-chip">
            <strong>${escapeHtml(item.name)}</strong>
            <div class="sale-prices">
              <span class="original-price">${formatRupees(Number(item.originalPrice || 0))}</span>
              <span class="discounted-price">${formatRupees(Number(item.discountedPrice || 0))}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    row.querySelector('[data-edit]').addEventListener('click', () => populateSaleForm(sale.id));
    row.querySelector('[data-delete]').addEventListener('click', () => deleteSale(sale.id));
    fragment.appendChild(row);
  });
  saleList.appendChild(fragment);
}

function populateSaleForm(id) {
  const sale = sales.find((entry) => entry.id === id);
  if (!sale) return;
  if (saleIdInput) saleIdInput.value = sale.id;
  if (saleNameInput) saleNameInput.value = sale.name || '';
  if (saleDescriptionInput) saleDescriptionInput.value = sale.description || '';
  saleDraftItems = (sale.items || []).map((item) => ({ ...item }));
  renderSaleDraftItems();
}

function deleteSale(id) {
  sales = sales.filter((sale) => sale.id !== id);
  saveSalesToStorage();
  renderSalesListInAdmin();
  renderSalesOnSite();
}

addSaleItemButton?.addEventListener('click', () => {
  const selectedProduct = saleProductSelect?.value || '';
  const itemName = (saleItemNameInput?.value || '').trim() || selectedProduct || 'Custom item';
  const originalPrice = Number(saleOriginalPriceInput?.value || 0);
  const discountedPrice = Number(saleDiscountedPriceInput?.value || 0);

  if (!itemName || (!originalPrice && !discountedPrice && !selectedProduct)) {
    alert('Please choose a product or enter a name, then add price values.');
    return;
  }

  saleDraftItems.push({ name: itemName, originalPrice, discountedPrice });
  if (saleItemNameInput) saleItemNameInput.value = '';
  if (saleOriginalPriceInput) saleOriginalPriceInput.value = '0';
  if (saleDiscountedPriceInput) saleDiscountedPriceInput.value = '0';
  if (saleProductSelect) saleProductSelect.value = '';
  renderSaleDraftItems();
});

resetSaleButton?.addEventListener('click', resetSaleForm);

saleForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = (saleNameInput?.value || '').trim();
  const description = (saleDescriptionInput?.value || '').trim();
  if (!name || !saleDraftItems.length) {
    alert('Please add a sale name and at least one product to the discount.');
    return;
  }

  const salePayload = {
    id: saleIdInput?.value || `sale-${Date.now()}`,
    name,
    description,
    items: saleDraftItems.map((item) => ({ ...item }))
  };

  const existingIndex = sales.findIndex((sale) => sale.id === salePayload.id);
  if (existingIndex >= 0) {
    sales[existingIndex] = salePayload;
  } else {
    sales.push(salePayload);
  }

  saveSalesToStorage();
  resetSaleForm();
  renderSalesOnSite();
  renderSalesListInAdmin();
});

function openModalById(modal) {
  if (!modal) return;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}
function closeModalById(modal) {
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

loginFab?.addEventListener('click', () => openModalById(loginModal));
closeLogin?.addEventListener('click', () => closeModalById(loginModal));
cancelLogin?.addEventListener('click', () => closeModalById(loginModal));

// footer login link opens same login modal
const footerLogin = document.getElementById('footerLogin');
footerLogin?.addEventListener('click', (e) => { e.preventDefault(); openModalById(loginModal); });

loginForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = (loginId.value || '').trim();
  const pass = (loginPass.value || '').trim();
  const now = Date.now();
  if (lockoutUntil && now < lockoutUntil) {
    const seconds = Math.ceil((lockoutUntil - now) / 1000);
    if (loginErrorEl) {
      loginErrorEl.style.display = 'block';
      loginErrorEl.textContent = `Too many failed attempts. Try again in ${seconds}s.`;
    }
    return;
  }

  // admin when id === "Hiba" and pass === "db1" -> full admin access
  if (id === 'Hiba' && pass === 'db1') {
    loginAttempts = 0;
    lockoutUntil = 0;
    if (loginErrorEl) { loginErrorEl.style.display = 'none'; loginErrorEl.textContent = ''; }
    closeModalById(loginModal);
    // merge DOM products into managed storage so admin can edit all listed items
    loadProducts();
    mergeDOMProductsIntoStorage();
    // open admin dashboard in a new window
    try {
      const adminWin = window.open('admin.html', 'AdminDashboard', 'width=1000,height=800');
      if (adminWin) {
        // ensure storage is up to date
        saveProductsToStorage();
        adminWin.focus();
      } else {
        // popup blocked - fallback to inline modal
        openModalById(adminModal);
        renderAdminList();
      }
    } catch (err) {
      openModalById(adminModal);
      renderAdminList();
    }
    renderProductsOnSite();
    return;
  }

  // any other non-empty id/pass => treat as logged-in regular user (no admin privileges)
  if (id && pass) {
    // reset any error and store simple session flag
    loginAttempts = 0;
    lockoutUntil = 0;
    if (loginErrorEl) { loginErrorEl.style.display = 'none'; loginErrorEl.textContent = ''; }
    sessionStorage.setItem('crotchet_logged_in_user', id);
    closeModalById(loginModal);
    // update FAB label to indicate logged-in state
    if (loginFab) loginFab.textContent = 'Account';
    return;
  }

  // failed attempt (empty credentials)
  loginAttempts += 1;
  if (loginAttempts >= MAX_ATTEMPTS) {
    lockoutUntil = Date.now() + LOCKOUT_DURATION_MS;
    if (loginErrorEl) {
      loginErrorEl.style.display = 'block';
      loginErrorEl.textContent = `Too many failed attempts. Try again in ${Math.ceil(LOCKOUT_DURATION_MS/1000)}s.`;
    }
    setTimeout(() => {
      loginAttempts = 0;
      lockoutUntil = 0;
      if (loginErrorEl) { loginErrorEl.style.display = 'none'; loginErrorEl.textContent = ''; }
    }, LOCKOUT_DURATION_MS + 250);
  } else {
    if (loginErrorEl) {
      loginErrorEl.style.display = 'block';
      loginErrorEl.textContent = 'Please enter username and password.';
    }
  }
});

/**
 * Merge existing DOM product cards into the managed `products` storage array.
 * This converts static listed items into editable managed products so admin can modify them.
 */
function mergeDOMProductsIntoStorage() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  const domCards = Array.from(grid.querySelectorAll('.product-card'));
  let added = 0;
  domCards.forEach((card) => {
    if (card.dataset.managed === 'true') return; // already managed
    const imgEl = card.querySelector('img');
    const nameEl = card.querySelector('.product-info h3');
    const priceEl = card.querySelector('.price');
    const detailsEl = card.querySelector('.product-details');
    const name = nameEl ? nameEl.textContent.trim() : 'Untitled';
    let price = 0;
    if (priceEl) {
      const digits = priceEl.textContent.replace(/[^0-9]/g, '');
      price = digits ? Number(digits) : 0;
    }
    let colors = [];
    let sizes = [];
    if (detailsEl) {
      const txt = detailsEl.textContent || '';
      const colorMatch = txt.match(/color[:\s]*([^\n]*)/i);
      const sizeMatch = txt.match(/size[:\s]*([^\n]*)/i);
      if (colorMatch && colorMatch[1]) colors = colorMatch[1].split(',').map(s=>s.trim()).filter(Boolean);
      if (sizeMatch && sizeMatch[1]) sizes = sizeMatch[1].split(',').map(s=>s.trim()).filter(Boolean);
    }
    const imgSrc = imgEl ? imgEl.src : '';
    // avoid duplicates by name
    const exists = products.find(p => p.name === name);
    if (!exists) {
      const id = 'dom-' + Date.now() + '-' + Math.floor(Math.random()*9999);
      products.push({ id, name, price, colors, sizes, images: imgSrc ? [imgSrc] : [] });
      added += 1;
    }
    // mark card as managed so it will be re-rendered from storage
    card.dataset.managed = 'true';
  });
  if (added > 0) saveProductsToStorage();
}

closeAdmin?.addEventListener('click', () => closeModalById(adminModal));
// close admin on overlay click
adminModal?.addEventListener('click', (ev) => { if (ev.target === adminModal) closeModalById(adminModal); });

/* product form handling */
const productForm = document.getElementById('productForm');
const productIdInput = document.getElementById('productId');
const productNameInput = document.getElementById('productName');
const productPriceInput = document.getElementById('productPrice');
const productColorsInput = document.getElementById('productColors');
const productSizesInput = document.getElementById('productSizes');
const productSizePricesInput = document.getElementById('productSizePrices');
const productPhoneModelsInput = document.getElementById('productPhoneModels');
const productPatternsInput = document.getElementById('productPatterns');
const productPersonalizationLabelInput = document.getElementById('productPersonalizationLabel');
const productProcessingTimeInput = document.getElementById('productProcessingTime');
const productDeliveryTimeInput = document.getElementById('productDeliveryTime');
const productCategoryInput = document.getElementById('productCategory');
const productImagesInput = document.getElementById('productImages');
const adminProductList = document.getElementById('adminProductList');

function parseSizePriceString(input) {
  return (input || '').split(',').map((entry) => entry.trim()).filter(Boolean).reduce((map, entry) => {
    const [size, price] = entry.split(':').map((value) => value.trim());
    const numericPrice = Number(price);
    if (size && !Number.isNaN(numericPrice)) {
      map[size] = numericPrice;
    }
    return map;
  }, {});
}

function saveProductsToStorage() {
  localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(products));
}

function loadProducts() {
  try {
    const raw = localStorage.getItem(PRODUCT_STORAGE_KEY);
    products = raw ? JSON.parse(raw) : [];
  } catch (e) {
    products = [];
  }
}

async function loadProductsFromSheetDB() {
  try {
    const remoteProducts = await fetchProductsFromSheetDB();
    if (remoteProducts.length > 0) {
      const localProducts = products.slice();
      const mergedProducts = [...remoteProducts];
      localProducts.forEach((localProduct) => {
        if (!mergedProducts.some((remoteProduct) => remoteProduct.id === localProduct.id)) {
          mergedProducts.push(localProduct);
        }
      });
      products = mergedProducts;
      saveProductsToStorage();
    }
    return remoteProducts;
  } catch (error) {
    console.error('Unable to load products from SheetDB:', error);
    return null;
  }
}

async function saveProductRemote(product) {
  const existingIndex = products.findIndex((p) => p.id === product.id);
  if (existingIndex >= 0) {
    await updateProductInSheetDB(product);
  } else {
    await createProductInSheetDB(product);
  }
}

function renderProductsOnSite() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  // add stored products to the end of grid
  // remove previously injected items marked with data-managed
  Array.from(grid.querySelectorAll('[data-managed="true"]')).forEach((n) => n.remove());

  products.forEach((p) => {
    const article = document.createElement('article');
    article.className = 'product-card';
    article.setAttribute('data-managed', 'true');
    article.dataset.search = (p.name + ' ' + (p.colors || []).join(' ') + ' ' + (p.sizes || []).join(' ') + ' ' + (p.phoneModels || []).join(' ') + ' ' + (p.category || '')).toLowerCase();
    article.dataset.category = p.category || '';
    const imgSrc = p.images && p.images[0] ? p.images[0] : 'images/placeholder.png';
    const sizePrices = p.sizePrices || {};
    const hasSizes = Array.isArray(p.sizes) && p.sizes.length > 0;
    const defaultSize = hasSizes ? p.sizes[0] : '';
    const selectedPrice = defaultSize && sizePrices[defaultSize] ? sizePrices[defaultSize] : Number(p.price || 0);
    const hasColors = Array.isArray(p.colors) && p.colors.length > 0;
    const defaultColor = hasColors ? p.colors[0] : '';
    const hasPhoneModels = Array.isArray(p.phoneModels) && p.phoneModels.length > 0;
    const defaultPhoneModel = hasPhoneModels ? p.phoneModels[0] : '';
    const hasPatterns = Array.isArray(p.patterns) && p.patterns.length > 0;
    const defaultPattern = hasPatterns ? p.patterns[0] : '';
    const personalizationLabel = p.personalizationLabel ? escapeHtml(p.personalizationLabel) : '';
    const sizeSelectHtml = hasSizes ? `
          <label class="size-select">
            <span>Size</span>
            <select class="size-select-input" data-id="${p.id}" data-base-price="${Number(p.price || 0)}" data-size-prices='${JSON.stringify(sizePrices)}'>
              ${p.sizes.map((size) => `<option value="${escapeHtml(size)}" ${size === defaultSize ? 'selected' : ''}>${escapeHtml(size)}</option>`).join('')}
            </select>
          </label>
        ` : '';
    const colorSelectHtml = hasColors ? `
          <label class="color-select">
            <span>Color</span>
            <select class="color-select-input" data-id="${p.id}">
              ${p.colors.map((color) => `<option value="${escapeHtml(color)}" ${color === defaultColor ? 'selected' : ''}>${escapeHtml(color)}</option>`).join('')}
            </select>
          </label>
        ` : '';
    const phoneModelSelectHtml = hasPhoneModels ? `
          <label class="phone-model-select">
            <span>Phone model</span>
            <select class="phone-model-select-input" data-id="${p.id}">
              ${p.phoneModels.map((model) => `<option value="${escapeHtml(model)}" ${model === defaultPhoneModel ? 'selected' : ''}>${escapeHtml(model)}</option>`).join('')}
            </select>
          </label>
        ` : '';
    const patternSelectHtml = hasPatterns ? `
          <label class="pattern-select">
            <span>Pattern/Design</span>
            <select class="pattern-select-input" data-id="${p.id}">
              ${p.patterns.map((pattern) => `<option value="${escapeHtml(pattern)}" ${pattern === defaultPattern ? 'selected' : ''}>${escapeHtml(pattern)}</option>`).join('')}
            </select>
          </label>
        ` : '';
    const personalizationInputHtml = personalizationLabel ? `
          <label class="personalization-input">
            <span>${personalizationLabel}</span>
            <input class="personalization-text-input" data-id="${p.id}" type="text" placeholder="${personalizationLabel}" />
          </label>
        ` : '';
    const detailsHtml = [
      hasColors ? `<span class="color-text">Color:</span> ${p.colors.join(', ')}` : '',
      hasSizes ? `<span class="size-text">Sizes:</span> ${p.sizes.join(', ')}` : '',
      hasPhoneModels ? `<span class="phone-text">Phone:</span> ${p.phoneModels.join(', ')}` : '',
      hasPatterns ? `<span class="pattern-text">Pattern:</span> ${p.patterns.join(', ')}` : ''
    ].filter(Boolean).join(' ');
    const processingHtml = p.processingTime ? `<p class="product-meta">Processing: ${escapeHtml(p.processingTime)}</p>` : '';
    const deliveryHtml = p.deliveryTime ? `<p class="product-meta">Delivery: ${escapeHtml(p.deliveryTime)}</p>` : '';
    article.innerHTML = `
      <img src="${imgSrc}" alt="${p.name}" />
      <button class="wishlist-btn" aria-label="Add to wishlist">♡</button>
      <div class="product-info">
        <h3>${p.name}</h3>
        <p class="price">Rs ${selectedPrice}</p>
        <p class="product-details">${p.category ? '<span class="color-text">Category:</span> ' + escapeHtml(p.category) : ''}</p>
        ${sizeSelectHtml}
        ${colorSelectHtml}
        ${phoneModelSelectHtml}
        ${patternSelectHtml}
        ${personalizationInputHtml}
        <div class="product-card-actions">
          <button class="btn btn-secondary view-product" type="button" data-product-id="${p.id}">View</button>
          <button class="btn btn-small add-to-cart" data-id="${p.id}" data-name="${p.name}" data-price="${selectedPrice}" data-size="${escapeHtml(defaultSize)}" data-color="${escapeHtml(defaultColor)}" data-phone-model="${escapeHtml(defaultPhoneModel)}" data-pattern="${escapeHtml(defaultPattern)}" data-personalization="" type="button">Add to Cart</button>
        </div>
        <p class="product-details">${detailsHtml}</p>
        ${processingHtml}
        ${deliveryHtml}
      </div>
    `;
    grid.appendChild(article);
    const sizeSelect = article.querySelector('.size-select-input');
    const colorSelect = article.querySelector('.color-select-input');
    const phoneModelSelect = article.querySelector('.phone-model-select-input');
    const priceElement = article.querySelector('.price');
    const addButton = article.querySelector('.add-to-cart');
    if (sizeSelect && addButton) {
      sizeSelect.addEventListener('change', () => {
        const selected = sizeSelect.value;
        const priceMap = JSON.parse(sizeSelect.dataset.sizePrices || '{}');
        const newPrice = selected && priceMap[selected] ? priceMap[selected] : Number(sizeSelect.dataset.basePrice || 0);
        addButton.dataset.price = newPrice;
        addButton.dataset.size = selected;
        if (priceElement) {
          priceElement.textContent = `Rs ${newPrice}`;
        }
      });
    }
    if (colorSelect && addButton) {
      colorSelect.addEventListener('change', () => {
        addButton.dataset.color = colorSelect.value;
      });
    }
    if (phoneModelSelect && addButton) {
      phoneModelSelect.addEventListener('change', () => {
        addButton.dataset.phoneModel = phoneModelSelect.value;
      });
    }
    const patternSelect = article.querySelector('.pattern-select-input');
    if (patternSelect && addButton) {
      patternSelect.addEventListener('change', () => {
        addButton.dataset.pattern = patternSelect.value;
      });
    }
    const personalizationInput = article.querySelector('.personalization-text-input');
    if (personalizationInput && addButton) {
      personalizationInput.addEventListener('input', () => {
        addButton.dataset.personalization = personalizationInput.value.trim();
      });
    }
  });

  // rewire new add-to-cart buttons
  const dynamicAddButtons = grid.querySelectorAll('.add-to-cart');
  dynamicAddButtons.forEach((button) => {
    if (!button.dataset.bound) {
      button.addEventListener('click', () => {
        const itemId = button.dataset.id;
        const itemName = button.dataset.name;
        const itemPrice = Number(button.dataset.price);
        const itemSize = button.dataset.size || '';
        const itemColor = button.dataset.color || '';
        const itemPhoneModel = button.dataset.phoneModel || '';
        const itemPattern = button.dataset.pattern || '';
        const itemPersonalization = button.dataset.personalization || '';
        addItemToCart(itemId, itemName, itemPrice, itemSize, itemColor, itemPhoneModel, itemPattern, itemPersonalization);
      });
      button.dataset.bound = 'true';
    }
  });

  const viewButtons = grid.querySelectorAll('.view-product');
  viewButtons.forEach((button) => {
    if (!button.dataset.boundView) {
      button.addEventListener('click', () => {
        openProductModal(button.dataset.productId);
      });
      button.dataset.boundView = 'true';
    }
  });

  filterProducts();
  populateSaleProductOptions();
}

const productModal = document.getElementById('productModal');
const productModalTitle = document.getElementById('productModalTitle');
const productModalPrice = document.getElementById('productModalPrice');
const productModalCategory = document.getElementById('productModalCategory');
const productModalSelectors = document.getElementById('productModalSelectors');
const productModalMeta = document.getElementById('productModalMeta');
const productModalImage = document.getElementById('productModalImage');
const productModalThumbs = document.getElementById('productModalThumbs');
const productModalAddToCart = document.getElementById('productModalAddToCart');
const productModalCloseButton = document.querySelector('.product-modal-close');
let currentModalProduct = null;
let currentModalSelection = {
  size: '',
  color: '',
  phoneModel: '',
  pattern: '',
  personalization: '',
  price: 0,
};

function closeProductModal() {
  if (!productModal) return;
  productModal.classList.remove('open');
  productModal.setAttribute('aria-hidden', 'true');
}

function openProductModal(id) {
  const product = products.find((p) => p.id === id);
  if (!product || !productModal) return;
  currentModalProduct = product;
  const sizePrices = product.sizePrices || {};
  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const hasColors = Array.isArray(product.colors) && product.colors.length > 0;
  const hasPhoneModels = Array.isArray(product.phoneModels) && product.phoneModels.length > 0;
  const hasPatterns = Array.isArray(product.patterns) && product.patterns.length > 0;
  const defaultSize = hasSizes ? product.sizes[0] : '';
  const defaultPrice = defaultSize && sizePrices[defaultSize] ? sizePrices[defaultSize] : Number(product.price || 0);
  currentModalSelection = {
    size: defaultSize,
    color: hasColors ? product.colors[0] : '',
    phoneModel: hasPhoneModels ? product.phoneModels[0] : '',
    pattern: hasPatterns ? product.patterns[0] : '',
    personalization: '',
    price: defaultPrice,
  };
  productModalTitle.textContent = product.name;
  productModalPrice.textContent = `Rs ${defaultPrice}`;
  productModalCategory.textContent = product.category ? `Category: ${escapeHtml(product.category)}` : '';
  productModalImage.src = product.images && product.images[0] ? product.images[0] : 'images/placeholder.png';
  productModalImage.alt = product.name;
  productModalMeta.innerHTML = `
    ${product.processingTime ? `<p>Processing: ${escapeHtml(product.processingTime)}</p>` : ''}
    ${product.deliveryTime ? `<p>Delivery: ${escapeHtml(product.deliveryTime)}</p>` : ''}
  `;

  const selectors = [];
  if (hasSizes) {
    selectors.push(`
      <label>
        <span>Size</span>
        <select id="productModalSize" data-base-price="${Number(product.price || 0)}" data-size-prices='${JSON.stringify(sizePrices)}'>
          ${product.sizes.map((size) => `<option value="${escapeHtml(size)}" ${size === defaultSize ? 'selected' : ''}>${escapeHtml(size)}</option>`).join('')}
        </select>
      </label>
    `);
  }
  if (hasColors) {
    selectors.push(`
      <label>
        <span>Color</span>
        <select id="productModalColor">
          ${product.colors.map((color) => `<option value="${escapeHtml(color)}" ${color === currentModalSelection.color ? 'selected' : ''}>${escapeHtml(color)}</option>`).join('')}
        </select>
      </label>
    `);
  }
  if (hasPhoneModels) {
    selectors.push(`
      <label>
        <span>Phone model</span>
        <select id="productModalPhoneModel">
          ${product.phoneModels.map((model) => `<option value="${escapeHtml(model)}" ${model === currentModalSelection.phoneModel ? 'selected' : ''}>${escapeHtml(model)}</option>`).join('')}
        </select>
      </label>
    `);
  }
  if (hasPatterns) {
    selectors.push(`
      <label>
        <span>Pattern/Design</span>
        <select id="productModalPattern">
          ${product.patterns.map((pattern) => `<option value="${escapeHtml(pattern)}" ${pattern === currentModalSelection.pattern ? 'selected' : ''}>${escapeHtml(pattern)}</option>`).join('')}
        </select>
      </label>
    `);
  }
  if (product.personalizationLabel) {
    selectors.push(`
      <label>
        <span>${escapeHtml(product.personalizationLabel)}</span>
        <input id="productModalPersonalization" type="text" placeholder="${escapeHtml(product.personalizationLabel)}" />
      </label>
    `);
  }
  productModalSelectors.innerHTML = selectors.join('');

  productModalThumbs.innerHTML = (product.images || []).map((src, index) => `
    <button class="product-gallery-thumb${index === 0 ? ' active' : ''}" type="button" data-image-src="${escapeHtml(src)}" aria-label="View image ${index + 1}">
      <img src="${escapeHtml(src)}" alt="${escapeHtml(product.name)} photo ${index + 1}" />
    </button>
  `).join('');

  const thumbButtons = productModalThumbs.querySelectorAll('.product-gallery-thumb');
  thumbButtons.forEach((thumb) => {
    thumb.addEventListener('click', () => {
      const src = thumb.dataset.imageSrc;
      if (src) {
        productModalImage.src = src;
        thumbButtons.forEach((btn) => btn.classList.toggle('active', btn === thumb));
      }
    });
  });

  const sizeSelect = document.getElementById('productModalSize');
  const colorSelect = document.getElementById('productModalColor');
  const phoneModelSelect = document.getElementById('productModalPhoneModel');
  const patternSelect = document.getElementById('productModalPattern');
  const personalizationInput = document.getElementById('productModalPersonalization');

  const updateModalPrice = () => {
    const selected = sizeSelect?.value;
    const prices = JSON.parse(sizeSelect?.dataset.sizePrices || '{}');
    const newPrice = selected && prices[selected] ? prices[selected] : Number(sizeSelect?.dataset.basePrice || product.price || 0);
    currentModalSelection.price = newPrice;
    productModalPrice.textContent = `Rs ${newPrice}`;
  };

  if (sizeSelect) {
    sizeSelect.addEventListener('change', () => {
      currentModalSelection.size = sizeSelect.value;
      updateModalPrice();
    });
  }
  if (colorSelect) {
    colorSelect.addEventListener('change', () => { currentModalSelection.color = colorSelect.value; });
  }
  if (phoneModelSelect) {
    phoneModelSelect.addEventListener('change', () => { currentModalSelection.phoneModel = phoneModelSelect.value; });
  }
  if (patternSelect) {
    patternSelect.addEventListener('change', () => { currentModalSelection.pattern = patternSelect.value; });
  }
  if (personalizationInput) {
    personalizationInput.addEventListener('input', () => { currentModalSelection.personalization = personalizationInput.value.trim(); });
  }

  productModalAddToCart.onclick = () => {
    addItemToCart(
      product.id,
      product.name,
      currentModalSelection.price,
      currentModalSelection.size,
      currentModalSelection.color,
      currentModalSelection.phoneModel,
      currentModalSelection.pattern,
      currentModalSelection.personalization
    );
    closeProductModal();
  };


  productModal.classList.add('open');
  productModal.setAttribute('aria-hidden', 'false');
}

function initHotSellingSlider() {
  const slides = Array.from(document.querySelectorAll('.hot-selling-slider .slide'));
  const prev = document.getElementById('hotPrev');
  const next = document.getElementById('hotNext');
  let currentIndex = 0;
  let isAnimating = false;

  function updateSlides(nextIndex, direction) {
    if (isAnimating || nextIndex === currentIndex) return;
    isAnimating = true;

    const currentSlide = slides[currentIndex];
    const nextSlide = slides[nextIndex];

    currentSlide.classList.remove('active', 'enter', 'exit-left', 'exit-right');
    nextSlide.classList.remove('active', 'enter', 'exit-left', 'exit-right');

    currentSlide.classList.add(direction === 'next' ? 'exit-left' : 'exit-right');
    nextSlide.classList.add('active', 'enter');
    nextSlide.style.zIndex = '2';
    currentSlide.style.zIndex = '1';

    setTimeout(() => {
      currentSlide.classList.remove('exit-left', 'exit-right');
      nextSlide.classList.remove('enter');
      currentIndex = nextIndex;
      isAnimating = false;
    }, 420);
  }

  function goNext() {
    const nextIndex = (currentIndex + 1) % slides.length;
    updateSlides(nextIndex, 'next');
  }

  function goPrev() {
    const nextIndex = (currentIndex - 1 + slides.length) % slides.length;
    updateSlides(nextIndex, 'prev');
  }

  if (next) next.addEventListener('click', goNext);
  if (prev) prev.addEventListener('click', goPrev);

  slides.forEach((slide, idx) => {
    slide.classList.toggle('active', idx === 0);
    slide.style.position = 'absolute';
    slide.style.inset = '0';
  });

  setInterval(goNext, 5000);
}

window.addEventListener('DOMContentLoaded', initHotSellingSlider);

if (productModalCloseButton) {
  productModalCloseButton.addEventListener('click', closeProductModal);
}
if (productModal) {
  productModal.addEventListener('click', (event) => {
    if (event.target === productModal) {
      closeProductModal();
    }
  });
}

function renderAdminList() {
  if (!adminProductList) return;
  adminProductList.innerHTML = '';
  products.slice().reverse().forEach((p) => {
    const row = document.createElement('div');
    row.className = 'admin-product-row';
    const img = document.createElement('img');
    img.src = p.images && p.images[0] ? p.images[0] : 'images/placeholder.png';
    const info = document.createElement('div');
    info.className = 'admin-product-info';
    info.innerHTML = `<strong>${p.name}</strong><div class="muted">Rs ${Number(p.price || 0)}</div>`;
    const actions = document.createElement('div');
    actions.className = 'admin-product-actions';
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-small';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => populateEditForm(p.id));
    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn-small';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => { if (confirm('Delete this product?')) deleteProduct(p.id); });
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    row.appendChild(img);
    row.appendChild(info);
    row.appendChild(actions);
    adminProductList.appendChild(row);
  });
}

function populateEditForm(id) {
  const p = products.find((x) => x.id === id);
  if (!p) return;
  productIdInput.value = p.id;
  productNameInput.value = p.name;
  productPriceInput.value = p.price;
  productCategoryInput.value = p.category || '';
  productColorsInput.value = (p.colors || []).join(',');
  productSizesInput.value = (p.sizes || []).join(',');
  productPhoneModelsInput.value = (p.phoneModels || []).join(',');
  productPatternsInput.value = (p.patterns || []).join(',');
  productPersonalizationLabelInput.value = p.personalizationLabel || '';
  productProcessingTimeInput.value = p.processingTime || '';
  productDeliveryTimeInput.value = p.deliveryTime || '';
  productSizePricesInput.value = p.sizePrices ? Object.entries(p.sizePrices).map(([key, value]) => `${key}:${value}`).join(',') : '';
  // images cannot be prefilled for file input; keep existing images
}

function deleteProduct(id) {
  products = products.filter((p) => p.id !== id);
  try {
    deleteProductFromSheetDB(id).catch((error) => {
      console.error('Unable to delete remote product:', error);
    });
  } catch (err) {
    console.error('Unable to delete remote product:', err);
  }
  saveProductsToStorage();
  renderAdminList();
  renderProductsOnSite();
}

productForm?.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const id = productIdInput.value || (Date.now().toString());
  const name = (productNameInput.value || '').trim();
  const price = Number(productPriceInput.value || 0);
  const category = (productCategoryInput?.value || '').trim();
  const colors = (productColorsInput.value || '').split(',').map(s => s.trim()).filter(Boolean);
  const sizes = (productSizesInput.value || '').split(',').map(s => s.trim()).filter(Boolean);
  const phoneModels = (productPhoneModelsInput.value || '').split(',').map(s => s.trim()).filter(Boolean);
  const patterns = (productPatternsInput.value || '').split(',').map(s => s.trim()).filter(Boolean);
  const personalizationLabel = (productPersonalizationLabelInput.value || '').trim();
  const processingTime = (productProcessingTimeInput.value || '').trim();
  const deliveryTime = (productDeliveryTimeInput.value || '').trim();
  const sizePrices = parseSizePriceString(productSizePricesInput.value);

  // handle files
  const files = Array.from(productImagesInput.files || []);
  const dataUrls = [];
  for (const f of files) {
    dataUrls.push(await fileToDataUrl(f));
  }

  const existingIndex = products.findIndex((p) => p.id === id);
  if (existingIndex >= 0) {
    // update
    const existing = products[existingIndex];
    existing.name = name;
    existing.price = price;
    existing.category = category;
    existing.colors = colors;
    existing.sizes = sizes;
    existing.phoneModels = phoneModels;
    existing.patterns = patterns;
    existing.personalizationLabel = personalizationLabel;
    existing.processingTime = processingTime;
    existing.deliveryTime = deliveryTime;
    existing.sizePrices = sizePrices;
    if (dataUrls.length) existing.images = (existing.images || []).concat(dataUrls);
    try {
      await updateProductInSheetDB(existing);
    } catch (error) {
      console.error('Unable to update remote product:', error);
    }
  } else {
    const product = { id, name, price, category, colors, sizes, phoneModels, patterns, personalizationLabel, processingTime, deliveryTime, sizePrices, images: dataUrls };
    products.push(product);
    try {
      await createProductInSheetDB(product);
    } catch (error) {
      console.error('Unable to save remote product:', error);
    }
  }

  saveProductsToStorage();
  productForm.reset();
  productIdInput.value = '';
  renderAdminList();
  renderProductsOnSite();
  populateSaleProductOptions();
});

document.getElementById('resetProduct')?.addEventListener('click', () => {
  productForm.reset();
  productIdInput.value = '';
  if (productCategoryInput) productCategoryInput.value = '';
});

function fileToDataUrl(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

// initial load
loadProducts();
loadSales();
(async function initializePersistentProducts() {
  try {
    await loadProductsFromSheetDB();
  } catch (error) {
    console.error('Failed to load products from SheetDB, falling back to local storage:', error);
  }
  renderProductsOnSite();
  renderAdminList();
})();
populateSaleProductOptions();
renderSalesOnSite();
renderSalesListInAdmin();

// listen for admin updates from the admin window
window.addEventListener('message', (event) => {
  try {
    const data = event.data || {};
    if (data && data.type === 'productsUpdated') {
      loadProducts();
      populateSaleProductOptions();
      renderProductsOnSite();
      renderAdminList && renderAdminList();
    }
  } catch (e) {
    // ignore
  }
});

window.addEventListener('storage', (event) => {
  if (event.key === PRODUCT_STORAGE_KEY || event.key === 'productsLastUpdatedAt') {
    loadProducts();
    populateSaleProductOptions();
    renderProductsOnSite();
    renderAdminList && renderAdminList();
  }
});
