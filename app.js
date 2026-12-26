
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
    $('openTrack').onclick = () => {
      $('trackResult').textContent = '';
      showModal('trackModal', true);
    };
    $('openAuth').onclick = () => {
      $('authStatus').textContent = '';
      showModal('authModal', true);
    };
    $('trackForm').onsubmit = trackOrder;
    $('authForm').onsubmit = e => handleEmailAuth(e, 'signin');
    $('emailSignup').onclick = () => handleEmailAuth({preventDefault(){}, currentTarget:$('authForm')}, 'signup');
    $('googleSignup').onclick = googleAuth;
  }

  function showOrderSuccess(orderId) {
    const existing = $('orderSuccessOverlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'orderSuccessOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:18px;';

    const panel = document.createElement('section');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'orderSuccessTitle');
    panel.style.cssText = 'width:100%;max-width:420px;background:#fff;border-radius:18px;padding:24px;text-align:center;box-shadow:0 18px 55px rgba(0,0,0,.25);color:#183b2b;';

    const heading = document.createElement('h2');
    heading.id = 'orderSuccessTitle';
    heading.textContent = 'ऑर्डर सफलतापूर्वक बुक हो गया!';
    heading.style.cssText = 'font-size:21px;margin:0 0 16px;';

    const label = document.createElement('p');
    label.textContent = 'आपकी Order ID';
    label.style.cssText = 'margin:0 0 8px;color:#53665b;';

    const id = document.createElement('div');
    id.textContent = orderId || 'Order ID अभी उपलब्ध नहीं हुई';
    id.style.cssText = 'font-weight:700;font-size:18px;overflow-wrap:anywhere;background:#f0f7f1;padding:12px;border-radius:10px;margin-bottom:14px;user-select:all;';

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '📋 Order ID कॉपी करें';
    copy.disabled = !orderId;
    if (!orderId) copy.textContent = 'Order ID उपलब्ध नहीं';
    copy.style.cssText = 'width:100%;padding:13px;border:0;border-radius:10px;background:#16834b;color:#fff;font-weight:700;font-size:16px;cursor:pointer;';

    const safe = document.createElement('p');
    safe.textContent = 'कृपया अपनी Order ID सुरक्षित रखें। ऑर्डर ट्रैक करने और ऑर्डर से जुड़ी जानकारी पाने के लिए इसकी आवश्यकता होगी।';
    safe.style.cssText = 'font-size:14px;line-height:1.55;color:#345342;margin:16px 0;';

    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'बंद करें';
    close.style.cssText = 'margin-top:4px;padding:10px 22px;border:1px solid #cbd8ce;border-radius:9px;background:#fff;color:#244333;font-weight:600;cursor:pointer;';

    copy.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(orderId);
        } else {
          const temp = document.createElement('textarea');
          temp.value = orderId;
          temp.setAttribute('readonly', '');
          temp.style.cssText = 'position:fixed;left:-9999px;top:0;';
          document.body.appendChild(temp);
          temp.select();
          const copied = document.execCommand('copy');
          temp.remove();
          if (!copied) throw new Error('Copy command failed');
        }
        copy.textContent = '✓ कॉपी हो गया';
      } catch (error) {
        copy.textContent = 'कॉपी नहीं हुआ — नीचे Order ID दबाकर कॉपी करें';
        id.focus?.();
      }
    });

    close.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', event => {
      if (event.target === overlay) overlay.remove();
    });

    panel.append(heading, label, id, copy, safe, close);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    close.focus();
  }


  function safeText(value) {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  function showTrackResult(data) {
    const root = $('trackResult');
    root.innerHTML = '';
    if (!data || (Array.isArray(data) && data.length === 0)) {
      root.textContent = 'इस Order ID और मोबाइल नंबर से ऑर्डर नहीं मिला। कृपया दोनों जाँचें।';
      return;
    }
    let record = Array.isArray(data) ? data[0] : data;
    if (record && record.order && typeof record.order === 'object') record = record.order;
    if (typeof record === 'string') {
      try { record = JSON.parse(record); } catch (_) { root.textContent = record; return; }
    }
    const card = document.createElement('div');
    card.className = 'track-card';
    const fields = [
      ['ऑर्डर की स्थिति', record.status || record.order_status],
      ['कुल राशि', record.total_amount != null ? money(record.total_amount) : record.total != null ? money(record.total) : null],
      ['पेमेंट का तरीका', record.payment_method],
      ['ऑर्डर की तारीख', record.created_at ? new Date(record.created_at).toLocaleString('hi-IN') : null]
    ];
    fields.forEach(([label, value]) => {
      const p = document.createElement('p');
      const b = document.createElement('b');
      b.textContent = label + ': ';
      p.append(b, document.createTextNode(safeText(value)));
      card.appendChild(p);
    });
    if (Array.isArray(record.items) && record.items.length) {
      const title = document.createElement('b');
      title.textContent = 'ऑर्डर की चीज़ें';
      card.appendChild(title);
      record.items.forEach(item => {
        const p = document.createElement('p');
        p.textContent = `${safeText(item.product_name || item.name || item.product_id)} × ${safeText(item.quantity)} — ${item.price != null ? money(item.price) : ''}`;
        card.appendChild(p);
      });
    }
    root.appendChild(card);
  }

  async function trackOrder(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const orderId = String(form.get('orderId') || '').trim();
    const phone = String(form.get('phone') || '').trim();
    const root = $('trackResult');
    root.textContent = 'ऑर्डर खोजा जा रहा है…';
    if (!supabase) { root.textContent = 'Supabase कनेक्शन उपलब्ध नहीं है।'; return; }
    try {
      const {data, error} = await supabase.rpc('track_my_order', {
        p_order_id: orderId,
        p_phone: phone
      });
      if (error) throw error;
      showTrackResult(data);
    } catch (error) {
      console.error('Tracking error:', error);
      root.textContent = 'ट्रैकिंग नहीं हो पाई। Order ID और मोबाइल नंबर जाँचें; अगर समस्या रहे तो स्टोर से संपर्क करें।';
    }
  }

  async function handleEmailAuth(e, mode) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    const status = $('authStatus');
    status.textContent = 'कृपया प्रतीक्षा करें…';
    if (!supabase) { status.textContent = 'Supabase कनेक्शन उपलब्ध नहीं है।'; return; }
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({email, password, options:{emailRedirectTo:window.location.origin + window.location.pathname}})
        : await supabase.auth.signInWithPassword({email, password});
      if (result.error) throw result.error;
      status.textContent = mode === 'signup'
        ? 'Sign up अनुरोध सफल। यदि ईमेल confirmation चालू है, तो inbox में आए लिंक से पुष्टि करें।'
        : 'Login सफल।';
    } catch (error) {
      status.textContent = 'Login / Sign up नहीं हुआ: ' + error.message;
    }
  }

  async function googleAuth() {
    const status = $('authStatus');
    if (!supabase) { status.textContent = 'Supabase कनेक्शन उपलब्ध नहीं है।'; return; }
    status.textContent = 'Google पर भेजा जा रहा है…';
    try {
      const {error} = await supabase.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:window.location.origin + window.location.pathname}
      });
      if (error) throw error;
    } catch (error) {
      status.textContent = 'Google Login सेटअप पूरा नहीं है: ' + error.message;
    }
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

      const orderId = data?.order_id || data?.id || '';

      cart = [];
      renderCart();
      formEl.reset();
      showModal('checkoutModal', false);

      showOrderSuccess(orderId ? String(orderId) : '');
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
