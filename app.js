
(() => {
  'use strict';

  const cfg = window.FRESH_BASKET_CONFIG || {};
  const $ = id => document.getElementById(id);

  let supabase = null;
  let products = [];
  let cart = [];
  let usingSamples = false;
  let activeCategory = 'All';
  let searchText = '';

  const sampleProducts = [
    {id:'sample1',name:'टमाटर',price:30,stock:10,unit:'kg',category:'Daily',emoji:'🍅'},
    {id:'sample2',name:'आलू',price:25,stock:10,unit:'kg',category:'Daily',emoji:'🥔'},
    {id:'sample3',name:'प्याज़',price:35,stock:10,unit:'kg',category:'Daily',emoji:'🧅'},
    {id:'sample4',name:'गाजर',price:40,stock:10,unit:'kg',category:'Seasonal',emoji:'🥕'},
    {id:'sample5',name:'पालक',price:20,stock:10,unit:'बंडल',category:'Leafy',emoji:'🥬'},
    {id:'sample6',name:'फूलगोभी',price:35,stock:10,unit:'पीस',category:'Seasonal',emoji:'🥦'}
  ];

  const money = n => '₹' + Number(n || 0).toFixed(2).replace(/\.00$/, '');

  function toast(message) {
    const el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 4000);
  }

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[c]));
  }

  function initSupabase() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey ||
        !window.supabase?.createClient) {
      console.error('Supabase configuration missing');
      return;
    }

    try {
      supabase = window.supabase.createClient(
        cfg.supabaseUrl,
        cfg.supabaseAnonKey
      );
    } catch (error) {
      console.error(error);
    }
  }

  async function loadProducts() {
    $('loadStatus').textContent = 'सब्ज़ियाँ लोड हो रही हैं…';

    if (!supabase) {
      useDemoProducts('Supabase कनेक्शन उपलब्ध नहीं है।');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('products')
        .select('id,name,price,stock,is_active')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;

      if (!Array.isArray(data) || data.length === 0) {
        useDemoProducts('Supabase में अभी कोई सक्रिय सब्ज़ी नहीं मिली।');
        return;
      }

      products = data.map(p => ({
        ...p,
        price: Number(p.price),
        stock: Number(p.stock),
        unit: 'kg',
        category: 'Daily',
        emoji: '🥬'
      }));

      usingSamples = false;
      $('loadStatus').textContent = 'सब्ज़ियाँ Supabase से लोड हुईं।';
      renderProducts();

    } catch (error) {
      console.error('Product loading error:', error);
      useDemoProducts('डेटा लोड नहीं हुआ: ' + error.message);
    }
  }

  function useDemoProducts(message) {
    products = sampleProducts;
    usingSamples = true;
    $('loadStatus').textContent = message + ' डेमो सूची दिखाई जा रही है।';
    renderProducts();
  }

  function filteredProducts() {
    return products.filter(p =>
      (activeCategory === 'All' || p.category === activeCategory) &&
      (String(p.name).toLowerCase().includes(searchText))
    );
  }

  function renderProducts() {
    const list = filteredProducts();

    $('productGrid').innerHTML = list.length
      ? list.map(p => `
        <article class="product-card">
          <div class="product-visual">
            <small>${esc(p.category || 'DAILY')}</small>
            ${esc(p.emoji || '🥬')}
          </div>
          <div class="product-info">
            <h3>${esc(p.name)}</h3>
            <p>ताज़ी सब्ज़ी</p>
            <div class="product-bottom">
              <div class="price">
                ${money(p.price)}
                <small>/ ${esc(p.unit || 'kg')}</small>
              </div>
              <button class="add-button"
                data-add="${esc(p.id)}"
                ${p.stock <= 0 ? 'disabled' : ''}>
                ${p.stock <= 0 ? 'स्टॉक खत्म' : '+ जोड़ें'}
              </button>
            </div>
          </div>
        </article>
      `).join('')
      : '<p class="empty">इस खोज में कोई सब्ज़ी नहीं मिली।</p>';

    $('productGrid').querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', () => addToCart(btn.dataset.add));
    });
  }

  function addToCart(id) {
    const p = products.find(x => String(x.id) === String(id));
    if (!p) return;

    const found = cart.find(x => String(x.id) === String(id));

    if (found) {
      if (found.qty >= p.stock) {
        toast('उपलब्ध स्टॉक से ज्यादा नहीं जोड़ सकते।');
        return;
      }
      found.qty++;
    } else {
      cart.push({...p, qty:1});
    }

    renderCart();
    toast(p.name + ' बास्केट में जुड़ गया।');
  }

  function changeQty(id, delta) {
    const item = cart.find(x => String(x.id) === String(id));
    if (!item) return;

    const product = products.find(x => String(x.id) === String(id));
    const next = item.qty + delta;

    if (next > 0 && next <= product.stock) {
      item.qty = next;
    } else if (next <= 0) {
      cart = cart.filter(x => String(x.id) !== String(id));
    } else {
      toast('उपलब्ध स्टॉक से ज्यादा नहीं जोड़ सकते।');
    }

    renderCart();
  }

  function renderCart() {
    const count = cart.reduce((n, x) => n + x.qty, 0);
    const total = cart.reduce((n, x) => n + x.price * x.qty, 0);

    $('cartCount').textContent = count;
    $('subtotal').textContent = money(total);
    $('checkoutButton').disabled = !count;

    $('cartItems').innerHTML = cart.length
      ? cart.map(x => `
        <div class="cart-row">
          <div class="cart-emoji">${esc(x.emoji || '🥬')}</div>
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

    $('cartItems').querySelectorAll('[data-qty]').forEach(btn => {
      btn.addEventListener('click', () =>
        changeQty(btn.dataset.qty, Number(btn.dataset.delta))
      );
    });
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

    $('filters').querySelectorAll('[data-category]').forEach(btn => {
      btn.onclick = () => {
        activeCategory = btn.dataset.category;
        $('filters').querySelectorAll('.filter').forEach(x =>
          x.classList.toggle('active', x === btn)
        );
        renderProducts();
      };
    });

    $('checkoutButton').onclick = () => {
      showCart(false);
      showModal('checkoutModal', true);
    };

    $('openReturn').onclick = () => showModal('returnModal', true);

    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.onclick = () => showModal(btn.dataset.close, false);
    });

    $('paymentMethod').onchange = () => {
      $('upiNote').classList.toggle(
        'hidden',
        $('paymentMethod').value !== 'upi'
      );
    };

    $('checkoutForm').onsubmit = submitOrder;
    $('returnForm').onsubmit = submitReturn;
  }

  async function submitOrder(e) {
    e.preventDefault();
    if (!cart.length) return;

    if (usingSamples) {
      toast('असली ऑर्डर के लिए Supabase में प्रोडक्ट लोड होना जरूरी है।');
      return;
    }

    if (!supabase) {
      toast('Supabase कनेक्शन उपलब्ध नहीं है।');
      return;
    }

    const f = new FormData(e.currentTarget);

    if (f.get('payment') !== 'cod') {
      toast('Online UPI भुगतान अभी सेटअप नहीं है। फिलहाल COD चुनें।');
      return;
    }

    const payload = {
      customer_name: String(f.get('name') || '').trim(),
      phone: String(f.get('phone') || '').trim(),
      village: String(f.get('village') || '').trim(),
      full_address: String(f.get('address') || '').trim(),
      notes: '',
      items: cart.map(x => ({
        product_id: x.id,
        quantity: x.qty
      }))
    };

    const btn = e.currentTarget.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'भेजा जा रहा है…';

    try {
      const { data, error } = await supabase.rpc(
        'place_cod_order',
        { p_order: payload }
      );

      if (error) throw error;

      const orderId = data?.order_id || '';

      cart = [];
      renderCart();
      e.currentTarget.reset();
      showModal('checkoutModal', false);

      toast('ऑर्डर रिक्वेस्ट भेज दी गई।');
      alert(
        'आपकी ऑर्डर रिक्वेस्ट भेज दी गई।\nOrder ID: ' + orderId
      );

    } catch (error) {
      console.error('Order error:', error);
      toast('ऑर्डर नहीं भेजा गया: ' + (error.message || 'Supabase error'));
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
    const btn = e.currentTarget.querySelector('button[type="submit"]');

    btn.disabled = true;
    btn.textContent = 'भेजा जा रहा है…';

    try {
      const { error } = await supabase.rpc(
        'submit_return_request',
        {
          p_order_id: String(f.get('orderId') || '').trim(),
          p_phone: String(f.get('phone') || '').trim(),
          p_reason: String(f.get('reason') || '').trim(),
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
