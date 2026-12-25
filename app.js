
(() => {
  'use strict';

  const cfg = window.FRESH_BASKET_CONFIG || {};
  const $ = id => document.getElementById(id);

  let products = [];
  let cart = [];
  let activeCategory = 'All';
  let searchText = '';
  let supabase = null;

  const money = amount =>
    '₹' + Number(amount || 0).toFixed(2).replace(/\.00$/, '');

  const toast = message => {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(
      () => el.classList.remove('show'), 3000
    );
  };

  const esc = value =>
    String(value ?? '').replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;',
      '"':'&quot;', "'":'&#39;'
    }[c]));

  function initSupabase() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey ||
        !window.supabase?.createClient) return;

    supabase = window.supabase.createClient(
      cfg.supabaseUrl,
      cfg.supabaseAnonKey
    );
  }

  async function loadProducts() {
    const status = $('loadStatus');
    status.textContent = 'सब्ज़ियाँ लोड हो रही हैं…';

    if (!supabase) {
      status.textContent = 'Supabase कनेक्शन उपलब्ध नहीं है।';
      return;
    }

    try {
      const { data, error } = await supabase
        .from('products')
        .select('id,name,price,unit,stock,is_active')
        .eq('is_active', true)
        .gt('stock', 0)
        .order('name');

      if (error) throw error;

      products = data || [];

      status.textContent = products.length
        ? 'ताज़ी सब्ज़ियाँ उपलब्ध हैं।'
        : 'अभी कोई सब्ज़ी उपलब्ध नहीं है।';

      renderProducts();

    } catch (error) {
      console.error('Product loading:', error);
      products = [];
      status.textContent =
        'सब्ज़ियाँ लोड नहीं हुईं: ' + error.message;
      renderProducts();
    }
  }

  function filteredProducts() {
    return products.filter(p =>
      (activeCategory === 'All' ||
       p.category === activeCategory) &&
      String(p.name).toLowerCase().includes(searchText)
    );
  }

  function renderProducts() {
    const list = filteredProducts();

    $('productGrid').innerHTML = list.length
      ? list.map(p => `
        <article class="product-card">
          <div class="product-visual">
            <small>FRESH</small> 🥬
          </div>
          <div class="product-info">
            <h3>${esc(p.name)}</h3>
            <p>${esc(p.unit || 'kg')}</p>
            <div class="product-bottom">
              <div class="price">
                ${money(p.price)}
                <small>/ ${esc(p.unit || 'kg')}</small>
              </div>
              <button class="add-button"
                data-add="${esc(p.id)}">+ जोड़ें</button>
            </div>
          </div>
        </article>
      `).join('')
      : '<p class="empty">अभी कोई सब्ज़ी नहीं मिली।</p>';

    $('productGrid').querySelectorAll('[data-add]')
      .forEach(btn => btn.addEventListener(
        'click', () => addToCart(btn.dataset.add)
      ));
  }

  function addToCart(id) {
    const p = products.find(x => String(x.id) === String(id));
    if (!p) return;

    const found = cart.find(x => String(x.id) === String(id));

    if (found) found.qty++;
    else cart.push({ ...p, qty: 1 });

    renderCart();
    toast(p.name + ' बास्केट में जुड़ गया।');
  }

  function changeQty(id, delta) {
    const item = cart.find(x => String(x.id) === String(id));
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(x => String(x.id) !== String(id));
    }

    renderCart();
  }

  function renderCart() {
    const count = cart.reduce((n, x) => n + x.qty, 0);
    const total = cart.reduce(
      (n, x) => n + Number(x.price) * x.qty, 0
    );

    $('cartCount').textContent = count;
    $('subtotal').textContent = money(total);
    $('checkoutButton').disabled = !count;

    $('cartItems').innerHTML = cart.length
      ? cart.map(x => `
        <div class="cart-row">
          <div class="cart-emoji">🥬</div>
          <div>
            <b>${esc(x.name)}</b>
            <small>${money(x.price)} / ${esc(x.unit || 'kg')}</small>
          </div>
          <div class="qty">
            <button data-qty="${esc(x.id)}" data-delta="-1">−</button>
            <b>${x.qty}</b>
            <button data-qty="${esc(x.id)}" data-delta="1">+</button>
          </div>
        </div>
      `).join('')
      : '<p class="empty">आपकी बास्केट अभी खाली है।</p>';

    $('cartItems').querySelectorAll('[data-qty]')
      .forEach(btn => btn.addEventListener('click', () =>
        changeQty(btn.dataset.qty, Number(btn.dataset.delta))
      ));
  }

  function showCart(show) {
    $('cartDrawer').classList.toggle('open', show);
    $('scrim').classList.toggle('show', show);
  }

  function showModal(id, show) {
    $(id).classList.toggle('show', show);
  }

  function bindUI() {
    $('openCart').onclick = () => showCart(true);
    $('closeCart').onclick = () => showCart(false);
    $('scrim').onclick = () => showCart(false);

    $('searchInput').addEventListener('input', e => {
      searchText = e.target.value.trim().toLowerCase();
      renderProducts();
    });

    $('filters').querySelectorAll('[data-category]')
      .forEach(btn => btn.onclick = () => {
        activeCategory = btn.dataset.category;
        $('filters').querySelectorAll('.filter')
          .forEach(x => x.classList.toggle('active', x === btn));
        renderProducts();
      });

    $('checkoutButton').onclick = () => {
      showCart(false);
      showModal('checkoutModal', true);
    };

    $('openReturn').onclick = () =>
      showModal('returnModal', true);

    document.querySelectorAll('[data-close]')
      .forEach(btn => btn.onclick = () =>
        showModal(btn.dataset.close, false)
      );

    $('paymentMethod').onchange = () =>
      $('upiNote').classList.toggle(
        'hidden', $('paymentMethod').value !== 'upi'
      );

    $('checkoutForm').onsubmit = submitOrder;
    $('returnForm').onsubmit = submitReturn;
  }

  async function submitOrder(e) {
    e.preventDefault();
    if (!cart.length) return;

    if (!supabase) {
      toast('Supabase कनेक्शन उपलब्ध नहीं है।');
      return;
    }

    const f = new FormData(e.currentTarget);

    if (f.get('payment') !== 'cod') {
      toast('अभी केवल COD ऑर्डर उपलब्ध है।');
      return;
    }

    const payload = {
      customer_name: f.get('name').trim(),
      phone: f.get('phone').trim(),
      village: f.get('village').trim(),
      full_address: f.get('address').trim(),
      notes: '',
      items: cart.map(x => ({
        product_id: x.id,
        quantity: x.qty
      }))
    };

    const btn = e.currentTarget.querySelector(
      'button[type=submit]'
    );

    btn.disabled = true;
    btn.textContent = 'भेजा जा रहा है…';

    try {
      const { data, error } = await supabase.rpc(
        'place_cod_order',
        { p_order: payload }
      );

      if (error) throw error;

      const orderId = data?.order_id || data?.id || '';

      cart = [];
      renderCart();
      e.currentTarget.reset();
      showModal('checkoutModal', false);

      toast('ऑर्डर सफलतापूर्वक भेज दिया गया।');

      alert(
        'आपकी ऑर्डर रिक्वेस्ट भेज दी गई।\n' +
        'Order ID: ' + orderId
      );

    } catch (error) {
      console.error('Order error:', error);
      toast('ऑर्डर नहीं भेजा गया: ' + error.message);

    } finally {
      btn.disabled = false;
      btn.textContent = 'ऑर्डर भेजें';
    }
  }

  async function submitReturn(e) {
    e.preventDefault();

    if (!supabase) {
      toast('Supabase कनेक्शन उपलब्ध नहीं है।');
      return;
    }

    const f = new FormData(e.currentTarget);
    const btn = e.currentTarget.querySelector(
      'button[type=submit]'
    );

    btn.disabled = true;
    btn.textContent = 'भेजा जा रहा है…';

    try {
      const { error } = await supabase.rpc(
        'submit_return_request',
        {
          p_order_id: f.get('orderId').trim(),
          p_phone: f.get('phone').trim(),
          p_reason: f.get('reason').trim(),
          p_details: ''
        }
      );

      if (error) throw error;

      e.currentTarget.reset();
      showModal('returnModal', false);
      toast('रिटर्न रिक्वेस्ट भेज दी गई।');

    } catch (error) {
      console.error('Return error:', error);
      toast('रिक्वेस्ट नहीं भेजी गई: ' + error.message);

    } finally {
      btn.disabled = false;
      btn.textContent = 'रिक्वेस्ट भेजें';
    }
  }

  initSupabase();
  bindUI();
  renderCart();
  loadProducts();

})();
