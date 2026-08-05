document.addEventListener('DOMContentLoaded', () => {
  const checkoutForm = document.getElementById('checkoutPageForm');
  
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // 1. Gather cart items from localStorage
      const cart = JSON.parse(localStorage.getItem('crotchetifyCart') || localStorage.getItem('cart') || '[]');
      if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
      }

      // 2. Calculate subtotal and total price (including Rs 120 delivery)
      const subtotal = cart.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
      const deliveryFee = 120;
      const total = subtotal + deliveryFee;

      // 3. Extract customer details from form inputs
      const formData = new FormData(checkoutForm);
      const orderData = {
        id: 'ord_' + Date.now(),
        customerName: formData.get('customerName') || '',
        customerEmail: formData.get('customerEmail') || '',
        customerPhone: formData.get('customerPhone') || '',
        customerAddressNumber: formData.get('customerAddressNumber') || '',
        customerAddress: formData.get('customerAddress') || '',
        orderNote: formData.get('orderNote') || '',
        items: JSON.stringify(cart),
        total: total,
        createdAt: new Date().toISOString(),
        itemType: 'order'
      };

      const endpoint = 'https://sheetdb.io/api/v1/fu34povcv1thc';

      try {
        const submitButton = checkoutForm.querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = true;

        // Send data to SheetDB endpoint
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ data: [orderData] })
        });

        if (!response.ok) {
          throw new Error('Network response was not ok');
        }

        const result = await response.json();
        console.log('Order synced to SheetDB successfully:', result);

        // Save locally as a backup copy
        const localOrders = JSON.parse(localStorage.getItem('crotchetifyOrders') || '[]');
        localOrders.push(orderData);
        localStorage.setItem('crotchetifyOrders', JSON.stringify(localOrders));

        // Clear cart and show confirmation
        localStorage.removeItem('crotchetifyCart');
        localStorage.removeItem('cart');
        
        const modal = document.getElementById('orderCompleteModal');
        if (modal) {
          modal.classList.add('open');
          modal.setAttribute('aria-hidden', 'false');
        } else {
          alert('Order placed successfully!');
          window.location.href = 'index.html';
        }

      } catch (error) {
        console.error('Error saving order via API, saving locally:', error);
        
        // Fallback to local storage if API fails
        const localOrders = JSON.parse(localStorage.getItem('crotchetifyOrders') || '[]');
        localOrders.push(orderData);
        localStorage.setItem('crotchetifyOrders', JSON.stringify(localOrders));

        alert('Order saved locally! Thank you for your purchase.');
        localStorage.removeItem('crotchetifyCart');
        localStorage.removeItem('cart');
        window.location.href = 'index.html';
      } finally {
        const submitButton = checkoutForm.querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  // Cancel & Delete Order Button Handler
  const cancelOrderButton = document.getElementById('cancelOrderButton');
  if (cancelOrderButton) {
    cancelOrderButton.addEventListener('click', () => {
      if (confirm('Are you sure you want to cancel and clear your order?')) {
        localStorage.removeItem('crotchetifyCart');
        localStorage.removeItem('cart');
        window.location.href = 'index.html';
      }
    });
  }
});