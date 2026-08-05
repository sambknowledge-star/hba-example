async function loadLiveProducts() {
    try {
        const response = await fetch('https://sheetdb.io/api/v1/fu34povcv1thc');
        const data = await response.json();
        
        // Ensure data is an array and filter your products
        const products = Array.isArray(data) ? data.filter(item => item.itemType === 'product') : [];
        
        // Pass the products straight to your rendering function
        renderProductGrid(products);
    } catch (error) {
        console.error('Could not load from SheetDB:', error);
    }
}

// Trigger this immediately when the page loads
window.addEventListener('DOMContentLoaded', loadLiveProducts);