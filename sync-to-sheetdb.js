// Browser snippet: collect visible product cards and push to SheetDB
// Usage: open the storefront page, paste this into the browser console and run.
// It gathers `.product-card` elements and sends a single batch POST to SheetDB.

(function() {
  const SHEETDB_API = 'https://sheetdb.io/api/v1/fu34povcv1thc';

  function parsePrice(text) {
    if (!text) return 0;
    const m = String(text).replace(/[,\s]/g, '').match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : 0;
  }

  function collectProductsFromDOM() {
    const cards = Array.from(document.querySelectorAll('.product-card'));
    if (!cards.length) {
      console.warn('No .product-card elements found on the page.');
      return [];
    }
    return cards.map((card, i) => {
      const nameEl = card.querySelector('h3') || card.querySelector('.product-info h3');
      const priceEl = card.querySelector('.price') || card.querySelector('.product-price');
      const imgEl = card.querySelector('img');
      const catEl = card.querySelector('.product-details') || card.querySelector('.category');

      const name = (nameEl && nameEl.textContent || `product_${Date.now()}_${i}`).trim();
      const price = parsePrice(priceEl && priceEl.textContent);
      const images = imgEl && imgEl.src ? [imgEl.src] : [];
      const category = catEl && catEl.textContent ? catEl.textContent.trim() : '';

      return {
        id: `prod_${Date.now()}_${i}`,
        itemType: 'product',
        name,
        price,
        category,
        colors: JSON.stringify([]),
        sizes: JSON.stringify([]),
        phoneModels: JSON.stringify([]),
        patterns: JSON.stringify([]),
        personalizationLabel: '',
        processingTime: '',
        deliveryTime: '',
        sizePrices: JSON.stringify({}),
        images: JSON.stringify(images)
      };
    });
  }

  async function pushToSheetDB(products) {
    if (!products.length) return console.warn('No products to push.');
    try {
      const resp = await fetch(SHEETDB_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ data: products })
      });
      const json = await resp.json();
      console.log('SheetDB response:', json);
      alert(`Pushed ${products.length} products to SheetDB (check response in console).`);
    } catch (err) {
      console.error('Failed to push to SheetDB:', err);
      alert('Failed to push to SheetDB — see console for details.');
    }
  }

  const products = collectProductsFromDOM();
  if (products.length) {
    console.log('Collected products:', products);
    if (confirm(`Push ${products.length} products to SheetDB now?`)) {
      pushToSheetDB(products);
    }
  }
})();
