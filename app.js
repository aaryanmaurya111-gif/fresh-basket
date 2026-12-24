(() => {
  'use strict';
  const cfg = window.FRESH_BASKET_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const sampleProducts = [
    {id:'sample-tomato',name:'टमाटर',description:'ताज़े लाल टमाटर',category:'Daily',price_paise:3000,unit:'kg',emoji:'🍅',in_stock:true},
    {id:'sample-potato',name:'आलू',description:'रोज़ाना इस्तेमाल के लिए',category:'Daily',price_paise:2500,unit:'kg',emoji:'🥔',in_stock:true},
    {id:'sample-onion',name:'प्याज़',description:'ताज़ा और स्वादिष्ट',category:'Daily',price_paise:3500,unit:'kg',emoji:'🧅',in_stock:true},
    {id:'sample-carrot',name:'गाजर',description:'कुरकुरी मौसमी सब्ज़ी',category:'Seasonal',price_paise:4000,unit:'kg',emoji:'🥕',in_stock:true},
    {id:'sample-spinach',name:'पालक',description:'हरी ताज़ी पत्तियाँ',category:'Leafy',price_paise:2000,unit:'bunch',emoji:'🥬',in_stock:true},
    {id:'sample-cauliflower',name:'फूलगोभी',description:'घर के खाने के लिए',category:'Seasonal',price_paise:3500,unit:'piece',emoji:'🥦',in_stock:true},
    {id:'sample-cucumber',name:'खीरा',description:'ठंडा और कुरकुरा',category:'Seasonal',price_paise:3000,unit:'kg',emoji:'🥒',in_stock:true},
    {id:'sample-chilli',name:'हरी मिर्च',description:'खाने में हल्का तीखापन',category:'Daily',price_paise:1500,unit:'250 g',emoji:'🌶️',in_stock:true}
  ];
  let products = [], cart = [], activeCategory = 'All', searchText = '', supabase = null, usingSamples = false;
  const money = (paise) => '₹' + (Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, '');
  const toast = (message) => { const el=$('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),3000); };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function initSupabase(){
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.supabase?.createClient) return;
    try { supabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey); }
    catch (e) { console.error('Supabase init:',e); }
  }
  async function loadProducts(){
    const status=$('loadStatus'); status.textContent='सब्ज़ियाँ लोड हो रही हैं…';
    if (supabase) {
      const {data,error}=await supabase.from('products').select('id,name,description,category,price_paise,unit,emoji,in_stock').eq('in_stock',true).order('name');
      if (!error && Array.isArray(data) && data.length) {
        products=data; usingSamples=false; status.textContent='ताज़ा प्रोडक्ट लिस्ट Supabase से लोड हुई।'; renderProducts(); return;
      }
      console.warn('Products API:',error || 'No rows');
      status.textContent='Supabase से प्रोडक्ट नहीं मिले। नीचे डेमो सूची दिख रही है—Supabase SQL और RLS सेटिंग जाँचें।';
    } else {
      status.textContent='Supabase कनेक्शन सेट नहीं है। नीचे डेमो सूची दिख रही है।';
    }
    products=sampleProducts; usingSamples=true; renderProducts();
  }
  function filteredProducts(){ return products.filter(p => (activeCategory==='All'||p.category===activeCategory) && (String(p.name+' '+(p.description||'')).toLowerCase().includes(searchText))); }
  function renderProducts(){
    const list=filteredProducts();
    $('productGrid').innerHTML=list.length ? list.map(p=>`<article class="product-card"><div class="product-visual"><small>${p.category==='Leafy'?'LEAFY':p.category==='Seasonal'?'SEASONAL':'DAILY'}</small>${esc(p.emoji||'🥬')}</div><div class="product-info"><h3>${esc(p.name)}</h3><p>${esc(p.description||'ताज़ी सब्ज़ी')}</p><div class="product-bottom"><div class="price">${money(p.price_paise)} <small>/ ${esc(p.unit||'kg')}</small></div><button class="add-button" data-add="${esc(p.id)}">+ जोड़ें</button></div></div></article>`).join('') : '<p class="empty">इस खोज में कोई सब्ज़ी नहीं मिली।</p>';
    $('productGrid').querySelectorAll('[data-add]').forEach(btn=>btn.addEventListener('click',()=>addToCart(btn.dataset.add)));
  }
  function addToCart(id){ const p=products.find(x=>String(x.id)===String(id)); if(!p)return; const found=cart.find(x=>String(x.id)===String(id)); if(found)found.qty++;else cart.push({...p,qty:1}); renderCart(); toast(p.name+' बास्केट में जुड़ गया।'); }
  function changeQty(id,delta){ const item=cart.find(x=>String(x.id)===String(id)); if(!item)return; item.qty+=delta; if(item.qty<=0)cart=cart.filter(x=>String(x.id)!==String(id)); renderCart(); }
  function renderCart(){
    const count=cart.reduce((n,x)=>n+x.qty,0), total=cart.reduce((n,x)=>n+x.price_paise*x.qty,0);
    $('cartCount').textContent=count; $('subtotal').textContent=money(total); $('checkoutButton').disabled=!count;
    $('cartItems').innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><div class="cart-emoji">${esc(x.emoji||'🥬')}</div><div><b>${esc(x.name)}</b><small>${money(x.price_paise)} / ${esc(x.unit||'kg')}</small></div><div class="qty"><button data-qty="${esc(x.id)}" data-delta="-1">−</button><b>${x.qty}</b><button data-qty="${esc(x.id)}" data-delta="1">+</button></div></div>`).join(''):'<p class="empty">आपकी बास्केट अभी खाली है।</p>';
    $('cartItems').querySelectorAll('[data-qty]').forEach(b=>b.addEventListener('click',()=>changeQty(b.dataset.qty,Number(b.dataset.delta))));
  }
  function showCart(show){$('cartDrawer').classList.toggle('open',show);$('scrim').classList.toggle('show',show);}
  function showModal(id,show){$(id).classList.toggle('show',show);}
  function bindUI(){
    $('openCart').onclick=()=>showCart(true); $('closeCart').onclick=()=>showCart(false); $('scrim').onclick=()=>showCart(false);
    $('searchInput').addEventListener('input',e=>{searchText=e.target.value.trim().toLowerCase();renderProducts();});
    $('filters').querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;$('filters').querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x===b));renderProducts();});
    $('checkoutButton').onclick=()=>{showCart(false);showModal('checkoutModal',true);};
    $('openReturn').onclick=()=>showModal('returnModal',true);
    document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>showModal(b.dataset.close,false));
    $('paymentMethod').onchange=()=> $('upiNote').classList.toggle('hidden',$('paymentMethod').value!=='upi');
    $('checkoutForm').onsubmit=submitOrder; $('returnForm').onsubmit=submitReturn;
  }
  async function submitOrder(e){
    e.preventDefault(); if(!cart.length)return;
    if(usingSamples){toast('ऑर्डर सेव करने से पहले Supabase में SQL setup पूरा करें।');return;}
    if(!supabase){toast('Supabase कनेक्शन उपलब्ध नहीं है।');return;}
    const f=new FormData(e.currentTarget), payload={p_customer_name:f.get('name').trim(),p_phone:f.get('phone').trim(),p_village:f.get('village').trim(),p_address:f.get('address').trim(),p_payment_method:f.get('payment')==='upi'?'upi_manual':'cod',p_items:cart.map(x=>({product_id:x.id,quantity:x.qty}))};
    const btn=e.currentTarget.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='भेजा जा रहा है…';
    try{
      const {data,error}=await supabase.rpc('place_guest_order',payload); if(error)throw error;
      const orderId=typeof data==='string'?data:(data?.order_id||data?.id||'');
      cart=[];renderCart();e.currentTarget.reset();showModal('checkoutModal',false);
      toast('ऑर्डर रिक्वेस्ट भेज दी गई। Order ID: '+String(orderId).slice(0,12));
      alert('आपकी ऑर्डर रिक्वेस्ट भेज दी गई।\nOrder ID: '+orderId+'\nस्टोर आपसे संपर्क करके पुष्टि करेगा।');
    }catch(err){console.error(err);toast('ऑर्डर नहीं भेजा गया: '+(err.message||'Supabase SQL/RLS जाँचें।'));}
    finally{btn.disabled=false;btn.textContent='ऑर्डर भेजें';}
  }
  async function submitReturn(e){
    e.preventDefault(); if(!supabase){toast('Supabase कनेक्शन उपलब्ध नहीं है।');return;}
    const f=new FormData(e.currentTarget),btn=e.currentTarget.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='भेजा जा रहा है…';
    try{const {data,error}=await supabase.rpc('submit_guest_return',{p_order_id:f.get('orderId').trim(),p_phone:f.get('phone').trim(),p_reason:f.get('reason').trim()});if(error)throw error;e.currentTarget.reset();showModal('returnModal',false);toast('रिटर्न रिक्वेस्ट भेज दी गई।');}
    catch(err){console.error(err);toast('रिक्वेस्ट नहीं भेजी गई: '+(err.message||'ऑर्डर नंबर/मोबाइल जाँचें।'));}
    finally{btn.disabled=false;btn.textContent='रिक्वेस्ट भेजें';}
  }
  initSupabase(); bindUI(); renderCart(); loadProducts();
})();
