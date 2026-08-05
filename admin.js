const PRODUCT_STORAGE_KEY = 'crotchet_products_v1';
const SALES_STORAGE_KEY = 'hiba_sales_v1';
const SHEETDB_API_URL = 'https://sheetdb.io/api/v1/fu34povcv1thc';
let products = [];
let sales = [];

const adminProductForm = document.getElementById('adminProductForm');
const adminProductId = document.getElementById('adminProductId');
const adminProductName = document.getElementById('adminProductName');
const adminProductPrice = document.getElementById('adminProductPrice');
const adminProductColors = document.getElementById('adminProductColors');
const adminProductSizes = document.getElementById('adminProductSizes');
const adminProductCategory = document.getElementById('adminProductCategory');
const adminProductPhoneModels = document.getElementById('adminProductPhoneModels');
const adminProductPatterns = document.getElementById('adminProductPatterns');
const adminProductPersonalizationLabel = document.getElementById('adminProductPersonalizationLabel');
const adminProductProcessingTime = document.getElementById('adminProductProcessingTime');
const adminProductDeliveryTime = document.getElementById('adminProductDeliveryTime');
const adminProductImages = document.getElementById('adminProductImages');
const adminProductSizePrices = document.getElementById('adminProductSizePrices');
const adminProductsList = document.getElementById('adminProductsList');
const adminSaleForm = document.getElementById('adminSaleForm');
const adminSaleId = document.getElementById('adminSaleId');
const adminSaleName = document.getElementById('adminSaleName');
const adminSaleDescription = document.getElementById('adminSaleDescription');
const adminSaleProductSelect = document.getElementById('adminSaleProductSelect');
const adminSaleItemName = document.getElementById('adminSaleItemName');
const adminSaleOriginalPrice = document.getElementById('adminSaleOriginalPrice');
const adminSaleDiscountedPrice = document.getElementById('adminSaleDiscountedPrice');
const adminSaleItemsList = document.getElementById('adminSaleItemsList');
const adminAddSaleItemBtn = document.getElementById('adminAddSaleItemBtn');
const adminResetSale = document.getElementById('adminResetSale');
const adminSaveSale = document.getElementById('adminSaveSale');
const adminSaleList = document.getElementById('adminSaleList');
let saleDraftItems = [];

function loadProducts() {
  try {
    products = JSON.parse(localStorage.getItem(PRODUCT_STORAGE_KEY) || '[]');
  } catch (e) {
    products = [];
  }
}

function saveProducts() {
  localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(products));
  notifyOpener();
}

function parseJsonField(value) {
  if (value == null || value === '') return [];
  try {
    return JSON.parse(value);
  } catch (e) {
    return String(value).split(',').map((item) => item.trim()).filter(Boolean);
  }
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
      id: String(row.id || row.ID || row.Id || ''),
      name: row.name || row.ProductName || row.productName || '',
      price: Number(row.price || row.Price || 0),
      category: row.category || row.Category || '',
      colors: parseJsonField(row.colors),
      sizes: parseJsonField(row.sizes),
      phoneModels: parseJsonField(row.phoneModels),
      patterns: parseJsonField(row.patterns),
      personalizationLabel: row.personalizationLabel || row.personalizationlabel || '',
      processingTime: row.processingTime || row.ProcessingTime || '',
      deliveryTime: row.deliveryTime || row.DeliveryTime || '',
      sizePrices: typeof row.sizePrices === 'object' ? row.sizePrices : parseJsonField(row.sizePrices),
      images: parseJsonField(row.images)
    }))
    .filter((product) => product.itemType === 'product' && product.id && product.name);
}

async function loadProductsFromSheetDB() {
  try {
    const remoteProducts = await fetchProductsFromSheetDB();
    if (remoteProducts && remoteProducts.length > 0) {
      products = remoteProducts;
      saveProducts();
    }
  } catch (error) {
    console.error('Unable to load products from SheetDB:', error);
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

async function createProductInSheetDB(product) {
  const payload = { data: [serializeProductForSheetDB(product)] };
  await fetch(SHEETDB_API_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
}

async function updateProductInSheetDB(product) {
  const payload = { data: serializeProductForSheetDB(product) };
  await fetch(`${SHEETDB_API_URL}/id/${encodeURIComponent(product.id)}`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
}

async function deleteProductFromSheetDB(id) {
  const response = await fetch(`${SHEETDB_API_URL}/id/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json'
    }
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Unable to delete product from SheetDB (${response.status}): ${errorText}`);
  }
}

function loadSales() {
  try {
    sales = JSON.parse(localStorage.getItem(SALES_STORAGE_KEY) || '[]');
  } catch (e) {
    sales = [];
  }
}

function saveSales() {
  localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(sales));
  notifyOpener();
}

function notifyOpener() {
  try {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({ type: 'productsUpdated' }, '*');
    } else {
      // also set a timestamp key to trigger storage events
      localStorage.setItem('productsLastUpdatedAt', Date.now().toString());
    }
  } catch (e) {
    // ignore
  }
}

function populateSaleProductOptions() {
  if (!adminSaleProductSelect) return;
  const currentValue = adminSaleProductSelect.value;
  adminSaleProductSelect.innerHTML = '<option value="">Choose a product</option>';
  products.forEach((product) => {
    const option = document.createElement('option');
    option.value = product.name;
    option.textContent = product.name;
    adminSaleProductSelect.appendChild(option);
  });
  if (currentValue) adminSaleProductSelect.value = currentValue;
}

function renderSaleDraftItems() {
  if (!adminSaleItemsList) return;
  adminSaleItemsList.innerHTML = '';
  if (!saleDraftItems.length) {
    adminSaleItemsList.innerHTML = '<div class="sale-empty">Add one or more products to this discount.</div>';
    return;
  }
  const fragment = document.createDocumentFragment();
  saleDraftItems.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'sale-item-chip';
    row.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <div class="sale-prices">
          <span class="original-price">Rs ${Number(item.originalPrice || 0).toLocaleString('en-IN')}</span>
          <span class="discounted-price">Rs ${Number(item.discountedPrice || 0).toLocaleString('en-IN')}</span>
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
  adminSaleItemsList.appendChild(fragment);
}

function resetSaleForm() {
  if (adminSaleForm) adminSaleForm.reset();
  if (adminSaleId) adminSaleId.value = '';
  saleDraftItems = [];
  renderSaleDraftItems();
}

function renderSaleList() {
  if (!adminSaleList) return;
  adminSaleList.innerHTML = '';
  if (!sales.length) {
    adminSaleList.innerHTML = '<div class="sale-empty">No discounts saved yet.</div>';
    return;
  }
  const fragment = document.createDocumentFragment();
  sales.slice().reverse().forEach((sale) => {
    const row = document.createElement('div');
    row.className = 'sale-card';
    row.innerHTML = `
      <div class="sale-card-header">
        <div>
          <strong>${sale.name || 'Special Offer'}</strong>
          <p class="sale-description">${sale.description || ''}</p>
        </div>
        <div class="admin-product-actions">
          <button class="btn btn-small" type="button" data-edit="${sale.id}">Edit</button>
          <button class="btn btn-small" type="button" data-delete="${sale.id}">Delete</button>
        </div>
      </div>
      <div class="sale-items-list">
        ${sale.items.map((item) => `
          <div class="sale-item-chip">
            <strong>${item.name}</strong>
            <div class="sale-prices">
              <span class="original-price">Rs ${Number(item.originalPrice || 0).toLocaleString('en-IN')}</span>
              <span class="discounted-price">Rs ${Number(item.discountedPrice || 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    row.querySelector('[data-edit]').addEventListener('click', () => populateSaleForm(sale.id));
    row.querySelector('[data-delete]').addEventListener('click', () => deleteSale(sale.id));
    fragment.appendChild(row);
  });
  adminSaleList.appendChild(fragment);
}

function populateSaleForm(id) {
  const sale = sales.find((entry) => entry.id === id);
  if (!sale) return;
  if (adminSaleId) adminSaleId.value = sale.id;
  if (adminSaleName) adminSaleName.value = sale.name || '';
  if (adminSaleDescription) adminSaleDescription.value = sale.description || '';
  saleDraftItems = (sale.items || []).map((item) => ({ ...item }));
  renderSaleDraftItems();
}

function deleteSale(id) {
  sales = sales.filter((sale) => sale.id !== id);
  saveSales();
  renderSaleList();
}

function renderList() {
  adminProductsList.innerHTML = '';
  products.slice().reverse().forEach((p) => {
    const row = document.createElement('div');
    row.className = 'admin-product-row';
    const img = document.createElement('img');
    img.src = p.images && p.images[0] ? p.images[0] : 'images/placeholder.png';
    const info = document.createElement('div');
    info.className = 'admin-product-info';
    const sizePriceText = p.sizePrices && Object.keys(p.sizePrices).length ? Object.entries(p.sizePrices).map(([key, value]) => `${key}:${value}`).join(', ') : '';
    const phoneModelText = p.phoneModels && p.phoneModels.length ? ' • ' + p.phoneModels.join(', ') : '';
    info.innerHTML = `<strong>${p.name}</strong><div class="muted">Rs ${Number(p.price || 0)}</div><div style="font-size:0.9rem;color:#6b556b">${p.category ? p.category + ' • ' : ''}${(p.colors||[]).join(', ')} ${(p.sizes && p.sizes.length) ? '• ' + p.sizes.join(', ') : ''}${sizePriceText ? ' • ' + sizePriceText : ''}${phoneModelText}</div>`;
    const actions = document.createElement('div');
    actions.className = 'admin-product-actions';
    const editBtn = document.createElement('button');
    editBtn.className = 'btn btn-small';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => populateForm(p.id));
    const delBtn = document.createElement('button');
    delBtn.className = 'btn btn-small';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => { if (confirm('Delete this product?')) deleteProduct(p.id); });
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    row.appendChild(img);
    row.appendChild(info);
    row.appendChild(actions);
    adminProductsList.appendChild(row);
  });
}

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

function populateForm(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  adminProductId.value = p.id;
  adminProductName.value = p.name;
  adminProductPrice.value = p.price;
  adminProductCategory.value = p.category || '';
  adminProductColors.value = (p.colors || []).join(',');
  adminProductSizes.value = (p.sizes || []).join(',');
  adminProductPhoneModels.value = (p.phoneModels || []).join(',');
  adminProductPatterns.value = (p.patterns || []).join(',');
  adminProductPersonalizationLabel.value = p.personalizationLabel || '';
  adminProductProcessingTime.value = p.processingTime || '';
  adminProductDeliveryTime.value = p.deliveryTime || '';
  adminProductSizePrices.value = p.sizePrices ? Object.entries(p.sizePrices).map(([key, value]) => `${key}:${value}`).join(',') : '';
}

async function deleteProduct(id) {
  products = products.filter(p => p.id !== id);
  saveProducts();
  try {
    await deleteProductFromSheetDB(id);
  } catch (error) {
    console.error('Unable to delete remote product:', error);
  }
  renderList();
}

async function fileToDataUrl(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

adminProductForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = adminProductId.value || (Date.now().toString());
  const name = (adminProductName.value || '').trim();
  const price = Number(adminProductPrice.value || 0);
  const category = (adminProductCategory?.value || '').trim();
  const colors = (adminProductColors.value || '').split(',').map(s=>s.trim()).filter(Boolean);
  const sizes = (adminProductSizes.value || '').split(',').map(s=>s.trim()).filter(Boolean);
  const phoneModels = (adminProductPhoneModels.value || '').split(',').map(s=>s.trim()).filter(Boolean);
  const patterns = (adminProductPatterns.value || '').split(',').map(s=>s.trim()).filter(Boolean);
  const personalizationLabel = (adminProductPersonalizationLabel.value || '').trim();
  const processingTime = (adminProductProcessingTime.value || '').trim();
  const deliveryTime = (adminProductDeliveryTime.value || '').trim();
  const sizePrices = parseSizePriceString(adminProductSizePrices.value);
  const files = Array.from(adminProductImages.files || []);
  const dataUrls = [];
  for (const f of files) dataUrls.push(await fileToDataUrl(f));

  const existing = products.findIndex(p => p.id === id);
  const productPayload = {
    id,
    name,
    price,
    category,
    colors,
    sizes,
    phoneModels,
    patterns,
    personalizationLabel,
    processingTime,
    deliveryTime,
    sizePrices,
    images: dataUrls
  };

  if (existing >= 0) {
    const existingProduct = products[existing];
    existingProduct.name = name;
    existingProduct.price = price;
    existingProduct.category = category;
    existingProduct.colors = colors;
    existingProduct.sizes = sizes;
    existingProduct.phoneModels = phoneModels;
    existingProduct.patterns = patterns;
    existingProduct.personalizationLabel = personalizationLabel;
    existingProduct.processingTime = processingTime;
    existingProduct.deliveryTime = deliveryTime;
    existingProduct.sizePrices = sizePrices;
    if (dataUrls.length) existingProduct.images = (existingProduct.images || []).concat(dataUrls);
    try {
      await updateProductInSheetDB(existingProduct);
    } catch (error) {
      console.error('Unable to update remote product:', error);
    }
  } else {
    products.push(productPayload);
    try {
      await createProductInSheetDB(productPayload);
    } catch (error) {
      console.error('Unable to save remote product:', error);
    }
  }
  saveProducts();
  adminProductForm.reset();
  adminProductId.value = '';
  if (adminProductCategory) adminProductCategory.value = '';
  renderList();
});

document.getElementById('adminReset').addEventListener('click', () => { adminProductForm.reset(); adminProductId.value = ''; if (adminProductCategory) adminProductCategory.value = ''; });

adminAddSaleItemBtn?.addEventListener('click', () => {
  const selectedProduct = adminSaleProductSelect?.value || '';
  const itemName = (adminSaleItemName?.value || '').trim() || selectedProduct || 'Custom item';
  const originalPrice = Number(adminSaleOriginalPrice?.value || 0);
  const discountedPrice = Number(adminSaleDiscountedPrice?.value || 0);

  if (!itemName || (!originalPrice && !discountedPrice && !selectedProduct)) {
    alert('Please select a product or enter a name, then add price values.');
    return;
  }

  saleDraftItems.push({ name: itemName, originalPrice, discountedPrice });
  if (adminSaleItemName) adminSaleItemName.value = '';
  if (adminSaleOriginalPrice) adminSaleOriginalPrice.value = '0';
  if (adminSaleDiscountedPrice) adminSaleDiscountedPrice.value = '0';
  if (adminSaleProductSelect) adminSaleProductSelect.value = '';
  renderSaleDraftItems();
});

adminResetSale?.addEventListener('click', resetSaleForm);

adminSaleForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = (adminSaleName?.value || '').trim();
  const description = (adminSaleDescription?.value || '').trim();
  if (!name || !saleDraftItems.length) {
    alert('Please add a sale name and at least one product to the discount.');
    return;
  }

  const payload = {
    id: adminSaleId?.value || `sale-${Date.now()}`,
    name,
    description,
    items: saleDraftItems.map((item) => ({ ...item }))
  };

  const existing = sales.findIndex((sale) => sale.id === payload.id);
  if (existing >= 0) {
    sales[existing] = payload;
  } else {
    sales.push(payload);
  }

  saveSales();
  resetSaleForm();
  renderSaleList();
});

// init
loadProducts();
loadSales();
(async function initializeAdmin() {
  try {
    await loadProductsFromSheetDB();
  } catch (error) {
    console.error('Failed to load products from SheetDB:', error);
  }
  populateSaleProductOptions();
  renderList();
  renderSaleList();
})();

window.addEventListener('storage', (e) => {
  if (e.key === PRODUCT_STORAGE_KEY || e.key === 'productsLastUpdatedAt') {
    loadProducts();
    populateSaleProductOptions();
    renderList();
  }
  if (e.key === SALES_STORAGE_KEY || e.key === 'salesLastUpdatedAt') {
    loadSales();
    renderSaleList();
  }
});

// update if storage changed in other window

