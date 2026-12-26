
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

  const samples = [
    {id:'demo1',name:'टमाटर',price:30,stock:10,unit:'kg',category:'Daily',emoji:'🍅'},
    {id:'demo2',name:'आलू',price:25,stock:10,unit:'kg',category:'Daily',emoji:'🥔'},
    {id:'demo3',name:'प्याज़',price:35,stock:10,unit:'kg',category:'Daily',emoji:'🧅'},
    {id:'demo4',name:'गाजर',price:40,stock:10,unit:'kg',category:'Seasonal',emoji:'🥕'},
    {id:'demo5',name:'पालक',price:20,stock:10,unit:'बंडल',category:'Leafy',emoji:'🥬'},
    {id:'demo6',name:'फूलगोभी',price:35,stock:10,unit:'पीस',category:'Seasonal',emoji:'🥦'}
  ];

  const money = n =>
    '₹' + Number(n || 0).toFixed(2).replace(/\.00$/, '');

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
      '&':'&amp;',
      '<':'&lt;',
      '>':'&gt;',
      '"':'&quot;',
      "'":'&#39;'
    }[c]));
  }

  function getEmoji(name) {
    const n = String(name || '').toLowerCase();

    if (n.includes('टमाटर') || n.includes('tomato')) return '🍅';
    if (n.includes('आलू') || n.includes('potato')) return '🥔';
    if (n.includes('प्याज़') || n.includes('प्याज') || n.includes('onion')) return '🧅';
    if (n.includes('गाजर') || n.includes('carrot')) return '🥕';
    if (n.includes('पालक') || n.includes('spinach')) return '🥬';
    if (n.includes('फूलगोभी') || n.includes('cauliflower')) return '🥦';
    if (n.includes('मटर') || n.includes('pea')) return '🫛';
    if (n.includes('खीरा') || n.includes('cucumber')) return '🥒';
    if (n.includes('बैंगन') || n.includes('brinjal') || n.includes('eggplant')) return '🍆';
    if (n.includes('लौकी') || n.includes('bottle gourd')) return '🥒';
    if (n.includes('मिर्च') || n.includes('chilli') || n.includes('chili')) return '🌶️';
    if (n.includes('नींबू') || n.includes('lemon')) return '🍋';
    if (n.includes('मूली') || n.includes('radish')) return '🥕';
    if (n.includes('शिमला मिर्च') || n.includes('capsicum')) return '🫑';
    if (n.includes('कद्दू') || n.includes('pumpkin')) return '🎃';
    if (n.includes('लहसुन') || n.includes('garlic')) return '🧄';
    if (n.includes('अदरक') || n.includes('ginger')) return '🫚';
    if (n.includes('भिंडी') || n.includes('okra')) return '🥬';

    return '🥗';
  }

  function initSupabase() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey ||
        !window.supabase?.createClient) {
      console.error('Supabase configuration missing');
      return;
    }

    supabase = window.supabase.createClient(
      cfg.supabaseUrl,
      cfg.supabaseAnonKey
    );
  }

  async function loadProducts() {
    $('loadStatus').textContent = 'सब्ज़ियाँ लोड हो रही हैं…';

    if (!supabase) {
      useDemo('Supabase कनेक्शन नहीं मिला।');
      return;
    }

    try {
      const {data, error} = await supabase
        .from('products')
        .select('id,name,price,stock,is_active')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;

      if (!Array.isArray(data) || data.length === 0) {
        useDemo('Supabase में सक्रिय प्रोडक्ट नहीं मिले।');
        return;
      }

      products = data.map(p => ({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        stock: Number(p.stock),
        unit: 'kg',
        category: 'Daily',
        emoji: getEmoji(p.name)
      }));

      usingSamples = false;
      $('loadStatus').textContent =
        'सब्ज़ियाँ Supabase से सफलतापूर्वक लोड हुईं।';

      renderProducts();

    } catch (error) {
      console.error('Product loading error:', error);
      useDemo('Supabase Error: ' + error.message);
    }
  }

  function useDemo(message) {
    products = samples;
    usingSamples = true;
    $('loadStatus').textContent =
      message + ' अभी डेमो सूची दिखाई जा रही है।';
    renderProducts();
  }

  function renderProducts() {
    const list = products.filter(p =>
      (activeCategory === 'All' || p.category === activeCategory) &&
      p.name.toLowerCase().includes(searchText)
    );

    $('productGrid').innerHTML = list.length
      ? list.map(p => `
        <article class="product-card">
          <div class="product-visual">
            <small>${esc(p.category)}</small>
            ${esc(p.emoji)}
          </div>
          <div class="product-info">
            <h3>${esc(p.name)}</h3>
            <p>ताज़ी सब्ज़ी</p>
            <div class="product-bottom">
              <div class="price">
                ${money(p.price)}
                <small>/ ${esc(p.unit)}</small>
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
      : '<p class="empty">कोई सब्ज़ी नहीं मिली।</p>';

    $('productGrid').querySelectorAll('[data-add]').forEach(btn => {
      btn.onclick = () => addToCart(btn.dataset.add);
    });
  }

  function addToCart(id) {
    const p = products.find(x => String(x.id) === String(id));
    if (!p || usingSamples) {
      if (usingSamples) toast('यह डेमो प्रोडक्ट है, असली ऑर्डर नहीं होगा।');
      return;
    }

    const item = cart.find(x => String(x.id) === String(id));

    if (item) {
      if (item.qty >= p.stock) {
        toast('स्टॉक उपलब्ध नहीं है।');
        return;
      }
      item.qty++;
    } else {
      cart.push({...p, qty:1});
    }

    renderCart();
    toast(p.name + ' Cart में जुड़ गया।');
  }

  function changeQty(id, delta) {
    const item = cart.find(x => String(x.id) === String(id));
    if (!item) return;

    const next = item.qty + delta;

    if (next <= 0) {
      cart = cart.filter(x => String(x.id) !== String(id));
    } else if (next <= item.stock) {
      item.qty = next;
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
          <div class="cart-emoji">${esc(x.emoji)}</div>
          <div>
            <b>${esc(x.name)}</b>
            <small>${money(x.price)} / ${esc(x.unit)}</small>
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
      btn.onclick = () =>
        changeQty(btn.dataset.qty, Number(btn.dataset.delta));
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

    $('searchInput').oninput = e => {
      searchText = e.target.value.trim().toLowerCase();
      renderProducts();
    };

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

    $('openReturn').onclick = () =>
      showModal('returnModal', true);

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
    const formEl = e.currentTarget;

    if (!cart.length) return;

    if (usingSamples) {
      toast('असली ऑर्डर के लिए Supabase प्रोडक्ट लोड होना जरूरी है।');
      return;
    }

    if (!supabase) {
      toast('Supabase कनेक्शन उपलब्ध नहीं है।');
      return;
    }

    const form = new FormData(formEl);

    if (form.get('payment') !== 'cod') {
      toast('Online भुगतान अभी पूरी तरह सेटअप नहीं है। COD चुनें।');
      return;
    }

    const payload = {
      customer_name: String(form.get('name') || '').trim(),
      phone: String(form.get('phone') || '').trim(),
      village: String(form.get('village') || '').trim(),
      full_address: String(form.get('address') || '').trim(),
      notes: '',
      items: cart.map(item => ({
        product_id: item.id,
        quantity: item.qty
      }))
    };

    const btn = formEl.querySelector('button[type="submit"]');

    btn.disabled = true;
    btn.textContent = 'भेजा जा रहा है…';

    try {
      const {data, error} = await supabase.rpc(
        'place_cod_order',
        {p_order: payload}
      );

      if (error) throw error;

      const orderId = data?.order_id || '';

      cart = [];
      renderCart();
      formEl.reset();
      showModal('checkoutModal', false);

      alert(
        'ऑर्डर रिक्वेस्ट भेज दी गई।\nOrder ID: ' + orderId
      );

      toast('ऑर्डर रिक्वेस्ट भेज दी गई।');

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
    const formEl = e.currentTarget;

    if (!supabase) {
      toast('Supabase कनेक्शन उपलब्ध नहीं है।');
      return;
    }

    const form = new FormData(formEl);
    const btn = formEl.querySelector('button[type="submit"]');

    btn.disabled = true;
    btn.textContent = 'भेजा जा रहा है…';

    try {
      const {error} = await supabase.rpc(
        'submit_return_request',
        {
          p_order_id: String(form.get('orderId') || '').trim(),
          p_phone: String(form.get('phone') || '').trim(),
          p_reason: String(form.get('reason') || '').trim(),
          p_details: ''
        }
      );

      if (error) throw error;

      formEl.reset();
      showModal('returnModal', false);
      toast('रिटर्न रिक्वेस्ट भेज दी गई।');

    } catch (error) {
      console.error('Return error:', error);
      toast('रिटर्न रिक्वेस्ट नहीं भेजी गई: ' + error.message);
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
