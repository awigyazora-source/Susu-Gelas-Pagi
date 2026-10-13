/* =========================================================
   GELAS PAGI - script.js
   Isi file ini (urut dari atas):
   1. CONFIG        -> pengaturan yang sering kamu ubah
   2. DATA          -> daftar produk & kategori
   3. STATE         -> data yang berubah (keranjang, filter, dll)
   4. HELPER        -> fungsi bantu (format rupiah, escape HTML, dll)
   5. KATALOG       -> filter, pencarian, kartu produk
   6. MODAL KUSTOM  -> pilih gula, suhu, topping
   7. KERANJANG     -> tambah/hapus item, voucher, total
   8. CHECKOUT      -> form, QRIS, kirim ke WhatsApp
   9. FAQ & TOAST
   ========================================================= */


/* ---------- 1. CONFIG ---------- */
const CONFIG = {
  WA_NUMBER: '62881080014640',
  VOUCHER_CODE: 'PAGICERIA',
  VOUCHER_PERCENT: 15,

  // GRATIS FULL ONGKIR 100% UNTUK SEMUA TRANSAKSI
  SHIPPING_FEE: 0,
  FREE_SHIPPING_MIN: 0,

  // DISKON OTOMATIS PEMBELIAN VOLUME BESAR
  BULK_MIN_QTY: 8,
  BULK_DISCOUNT_PERCENT: 10,

  QRIS_IMAGE_URL: '',
  STORAGE_KEY: 'gelaspagi_cart_v1',
  ORDERS_STORAGE_KEY: 'gelaspagi_orders_v1'
};

/* ---------- 2. DATA PRODUK ---------- */
const products = [
  {
    id: 'gp-orig',
    name: 'Original Fresh Milk',
    price: 8000, // FIX: Rp 8.000
    category: 'best',
    volume: '250 ml',
    badge: 'Best Seller ⭐',
    badgeColor: 'bg-amber-100 text-amber-900',
    bgColor: '#F6EEDB',
    borderCol: '#E8DBC0',
    textColor: '#685437',
    accentIcon: 'fa-cow',
    allowCustomSugar: true, // Khusus Original bisa request kemanisan
    description: 'Susu sapi murni pilihan tanpa pemanis buatan. Tersedia opsi plain dan request manis.'
  },
  {
    id: 'gp-melon',
    name: 'Sweet Melon Splash',
    price: 9000, // FIX: Rp 9.000
    category: 'fruit',
    volume: '250 ml',
    badge: 'Segar Viral 🍈',
    badgeColor: 'bg-green-100 text-green-900',
    bgColor: '#A3D977',
    borderCol: '#89C25D',
    textColor: '#335E17',
    accentIcon: 'fa-leaf',
    allowCustomSugar: false,
    description: 'Perpaduan lembutnya susu segar dengan rasa melon manis segar.'
  },
  {
    id: 'gp-oreo',
    name: 'Choco Oreo Bliss',
    price: 9000, // FIX: Rp 9.000
    category: 'choco',
    volume: '250 ml',
    badge: 'Favorit Semua 🍪',
    badgeColor: 'bg-gray-200 text-gray-800',
    bgColor: '#A4A9AD',
    borderCol: '#898D91',
    textColor: '#2E3236',
    accentIcon: 'fa-cookie-bite',
    description: 'Cokelat berpadu susu gurih dengan remahan biskuit oreo.'
  },
  {
    id: 'gp-choco',
    name: 'Silky Chocolate',
    price: 9000, // FIX: Rp 9.000
    category: 'choco',
    volume: '250 ml',
    badge: 'Rich Cocoa 🍫',
    badgeColor: 'bg-pink-100 text-pink-900',
    bgColor: '#D7A499',
    borderCol: '#BE8C81',
    textColor: '#572C24',
    accentIcon: 'fa-heart',
    description: 'Cokelat pilihan berpadu susu segar, manis pas dan lembut.'
  },
  {
    id: 'gp-vanilla',
    name: 'Creamy Vanilla',
    price: 9000, // FIX: Rp 9.000
    category: 'best',
    volume: '250 ml',
    badge: 'Sweet Comfort 🌼',
    badgeColor: 'bg-yellow-100 text-yellow-900',
    bgColor: '#FAEBD7',
    borderCol: '#EAD7BF',
    textColor: '#6B583E',
    accentIcon: 'fa-seedling',
    description: 'Aroma vanilla yang harum lembut dan menenangkan.'
  },
  {
    id: 'gp-bundle',
    name: 'Bundle Sarapan Ceria (4 Botol)',
    price: 55000, // Dibiarkan sesuai instruksi
    category: 'bundle',
    volume: '4 x 250 ml',
    badge: 'Paling Hemat 🎉',
    badgeColor: 'bg-brand-sage text-white',
    bgColor: '#E2EBDD',
    borderCol: '#BFD4B7',
    textColor: '#3A5432',
    accentIcon: 'fa-boxes-packing',
    description: 'Paket botol susu favoritmu dengan kemasan pendingin praktis.'
  }
];

/* ---------- KALKULASI TOTAL (DISKON 10% >= 8 BOTOL & FREE ONGKIR 100%) ---------- */
function getTotals() {
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  // Cek diskon kupon manual vs diskon otomatis 8 botol ke atas (10%)
  let autoDiscountPercent = 0;
  if (itemCount >= CONFIG.BULK_MIN_QTY) {
    autoDiscountPercent = CONFIG.BULK_DISCOUNT_PERCENT; // 10%
  }
  
  // Ambil diskon tertinggi antara kupon PAGICERIA atau Promo Grosir 8 Botol
  const activeDiscountRate = Math.max(appliedDiscountPercent, autoDiscountPercent);
  const discount = Math.round(subtotal * (activeDiscountRate / 100));

  // 100% Bebas Ongkir
  const shipping = 0;
  const freeShipping = true;
  const total = Math.max(0, subtotal - discount + shipping);

  return { itemCount, subtotal, discount, shipping, freeShipping, total, activeDiscountRate, isBulk: itemCount >= CONFIG.BULK_MIN_QTY };
}
/* ---------- 3. STATE ---------- */
let currentCategory = 'all';
let searchQuery = '';

let cart = [];                 // isi keranjang
let appliedDiscountPercent = 0;

// State modal kustomisasi
let activeProduct = null;
let selectedSugar = DEFAULT_SUGAR;
let selectedTemp = DEFAULT_TEMP;
let selectedToppings = [];

// Data pesanan yang menunggu konfirmasi QRIS
let pendingOrder = null;


/* ---------- 4. HELPER ---------- */
function rupiah(n) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

// Mencegah teks dari pengguna (mis. catatan) dijalankan sebagai HTML
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function $(id) {
  return document.getElementById(id);
}

// Simpan keranjang di browser agar tidak hilang saat refresh
function saveCart() {
  try {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify({ cart, discount: appliedDiscountPercent }));
  } catch (e) { /* abaikan jika storage diblokir */ }
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.cart)) cart = data.cart;
    if (typeof data.discount === 'number') appliedDiscountPercent = data.discount;
  } catch (e) { /* data rusak -> mulai dari kosong */ }
}

// Satu-satunya tempat menghitung total (dipakai keranjang, checkout, QRIS, WhatsApp)
function getTotals() {
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const discount = Math.round(subtotal * (appliedDiscountPercent / 100));
  const freeShipping = subtotal === 0 || subtotal >= CONFIG.FREE_SHIPPING_MIN;
  const shipping = freeShipping ? 0 : CONFIG.SHIPPING_FEE;
  const total = Math.max(0, subtotal - discount + shipping);
  return { itemCount, subtotal, discount, shipping, freeShipping, total };
}


/* ---------- 5. KATALOG ---------- */
function renderCategoryFilters() {
  $('categoryFilterContainer').innerHTML = categories.map(cat => `
    <button
      onclick="setFilter('${cat.id}')"
      class="px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
        currentCategory === cat.id
          ? 'bg-brand-sage text-white shadow-md shadow-brand-sage/25'
          : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
      }">
      ${cat.label}
    </button>
  `).join('');
}

function setFilter(catId) {
  currentCategory = catId;
  renderCategoryFilters();
  renderProductCards();
}

function handleSearch(value) {
  searchQuery = value.toLowerCase().trim();
  // sinkronkan kedua kolom pencarian (desktop & mobile)
  document.querySelectorAll('.search-input').forEach(input => {
    if (input.value !== value) input.value = value;
  });
  renderProductCards();
}

function resetSearchAndFilter() {
  currentCategory = 'all';
  searchQuery = '';
  document.querySelectorAll('.search-input').forEach(input => (input.value = ''));
  renderCategoryFilters();
  renderProductCards();
}

function scrollToCatalog() {
  $('menu-katalog').scrollIntoView({ behavior: 'smooth' });
}

// Visual produk: foto (kalau ada field image) atau botol buatan CSS
function productVisual(p) {
  if (p.image) {
    return `<img src="${p.image}" alt="${p.name}" loading="lazy" class="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105">`;
  }
  return `
    <div class="flex flex-col items-center transition-transform duration-300 group-hover:scale-110">
      <div class="w-14 h-4 bg-white border border-gray-300 rounded-t-lg shadow-inner z-10"></div>
      <div class="w-20 h-36 rounded-b-3xl bottle-sheen shadow-lg flex flex-col justify-between p-2 items-center text-center border border-white/60" style="background-color: ${p.bgColor};">
        <div class="mt-1">
          <p class="text-[9px] font-extrabold uppercase tracking-tighter" style="color: ${p.textColor};">GELAS PAGI</p>
          <p class="text-[7px] font-medium leading-none opacity-80" style="color: ${p.textColor};">Fresh milk for brighter day</p>
        </div>
        <i class="fa-solid ${p.accentIcon} text-lg mb-2 opacity-60" style="color: ${p.textColor};"></i>
      </div>
    </div>`;
}

function renderProductCards() {
  const grid = $('productGrid');
  const emptyNotice = $('emptySearchNotice');

  const filtered = products.filter(p => {
    const matchCategory = currentCategory === 'all' || p.category === currentCategory;
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery) ||
      p.description.toLowerCase().includes(searchQuery);
    return matchCategory && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '';
    emptyNotice.classList.remove('hidden');
    return;
  }

  emptyNotice.classList.add('hidden');
  grid.innerHTML = filtered.map(p => `
    <div class="group relative bg-white rounded-3xl p-5 border border-gray-100 soft-shadow hover:shadow-xl transition-all duration-300 flex flex-col justify-between hover:-translate-y-1.5">
      <div>
        <div class="relative w-full h-52 rounded-2xl flex items-center justify-center overflow-hidden mb-4" style="background-color: ${p.bgColor}30; border: 1px solid ${p.borderCol}60;">
          <span class="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full ${p.badgeColor} shadow-sm z-10">${p.badge}</span>
          <span class="absolute top-3 right-3 text-xs font-mono font-semibold text-gray-500 bg-white/70 px-2 py-0.5 rounded-full">${p.volume}</span>

          ${productVisual(p)}
        </div>

        <h3 class="font-cute text-xl font-bold text-gray-800 leading-snug group-hover:text-brand-sageDark transition-colors">${p.name}</h3>
        <p class="text-xs text-gray-500 mt-1 leading-relaxed">${p.description}</p>
      </div>

      <div class="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between">
        <div>
          <span class="text-[10px] text-gray-400 block font-semibold">Harga</span>
          <span class="font-cute text-lg font-bold text-brand-charcoal">${rupiah(p.price)}</span>
        </div>
        <button
          onclick="openCustomizeModal('${p.id}')"
          class="px-4 py-2.5 rounded-2xl bg-brand-sage hover:bg-brand-sageDark text-white font-cute text-xs font-bold shadow-md shadow-brand-sage/20 transition-all flex items-center gap-1.5 active:scale-95">
          <i class="fa-solid fa-sliders"></i>
          <span>Kustom & Pesan</span>
        </button>
      </div>
    </div>
  `).join('');
}


/* ---------- 6. MODAL KUSTOMISASI ---------- */
function openCustomizeModal(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  activeProduct = product;
  $('modalNoteInput').value = '';$('bundleFlavorInput').value = '';

  // Atur kemanisan default
  selectedSugar = product.allowCustomSugar ? 'Plain (0% - Original Murni)' : 'Standar Resep';
  setOption('sugar', selectedSugar);
  setOption('temp', DEFAULT_TEMP);

  // Jika produk adalah Original, tampilkan pilihan kemanisan; jika bukan, sembunyikan atau set standar
  const sugarContainer = $('sugarOptionContainer');
  if (sugarContainer) {
    sugarContainer.classList.toggle('hidden', !product.allowCustomSugar);
  }

  $('bundleFlavorBox').classList.toggle('hidden', product.category !== 'bundle');

  $('modalProductName').textContent = product.name;
  $('modalProductPrice').textContent = rupiah(product.price);
  const bottle = $('modalBottleIcon');
  bottle.style.backgroundColor = product.bgColor;
  bottle.style.color = product.textColor;

  $('modalCalculatedTotal').textContent = rupiah(product.price);$('customizeModal').classList.remove('hidden');
}

function confirmAddToCartFromModal() {
  if (!activeProduct) return;

  let note = $('modalNoteInput').value.trim();
  if (activeProduct.category === 'bundle') {
    const flavors = $('bundleFlavorInput').value.trim();
    if (!flavors) {
      showToast('Tuliskan varian rasa pilihanmu', 'error');
      $('bundleFlavorInput').focus();
      return;
    }
    note = `Rasa: ${flavors}` + (note ? ` | ${note}` : '');
  }

  const unitPrice = activeProduct.price;
  const key = [activeProduct.id, selectedSugar, selectedTemp, note].join('|');

  const existing = cart.find(i => i.key === key);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      cartId: 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      key,
      productId: activeProduct.id,
      name: activeProduct.name,
      unitPrice,
      sugar: selectedSugar,
      temp: selectedTemp,
      toppings: [], // Topping dihapus
      note,
      quantity: 1,
      bgColor: activeProduct.bgColor
    });
  }

  closeCustomizeModal();
  updateCartUI();
  showToast(`"${activeProduct.name}" berhasil ditambahkan! ✨`);
}
  // reset isian
  $('modalNoteInput').value = '';
  $('bundleFlavorInput').value = '';
 
  setOption('sugar', DEFAULT_SUGAR);
  setOption('temp', DEFAULT_TEMP);

  // bundle punya kolom tambahan untuk memilih 3 rasa
  $('bundleFlavorBox').classList.toggle('hidden', product.category !== 'bundle');

  // isi header modal
  $('modalProductName').textContent = product.name;
  $('modalProductPrice').textContent = rupiah(product.price);
  const bottle = $('modalBottleIcon');
  bottle.style.backgroundColor = product.bgColor;
  bottle.style.color = product.textColor;

  updateModalCalculatedTotal();
  $('customizeModal').classList.remove('hidden');
}

function closeCustomizeModal() {
  $('customizeModal').classList.add('hidden');
  activeProduct = null;
}

// type: 'sugar' atau 'temp'
function setOption(type, value) {
  if (type === 'sugar') selectedSugar = value;
  if (type === 'temp') selectedTemp = value;

  document.querySelectorAll(`.option-btn[data-group="${type}"]`).forEach(btn => {
    btn.classList.toggle('is-selected', btn.dataset.val === value);
  });
}

function toggleTopping(checkbox) {
  const price = parseInt(checkbox.dataset.price, 10) || 0;
  if (checkbox.checked) {
    selectedToppings.push({ name: checkbox.value, price });
  } else {
    selectedToppings = selectedToppings.filter(t => t.name !== checkbox.value);
  }
  updateModalCalculatedTotal();
}

function updateModalCalculatedTotal() {
  if (!activeProduct) return;
  const toppingTotal = selectedToppings.reduce((sum, t) => sum + t.price, 0);
  $('modalCalculatedTotal').textContent = rupiah(activeProduct.price + toppingTotal);
}

function confirmAddToCartFromModal() {
  if (!activeProduct) return;

  let note = $('modalNoteInput').value.trim();

  // Bundle wajib menyebutkan rasa pilihannya
  if (activeProduct.category === 'bundle') {
    const flavors = $('bundleFlavorInput').value.trim();
    if (!flavors) {
      showToast('Tulis dulu 3 rasa pilihanmu ya', 'error');
      $('bundleFlavorInput').focus();
      return;
    }
    note = `Rasa: ${flavors}` + (note ? ` | ${note}` : '');
  }

  const toppingTotal = selectedToppings.reduce((sum, t) => sum + t.price, 0);
  const unitPrice = activeProduct.price + toppingTotal;

  // Item dengan pilihan yang persis sama digabung (quantity +1), bukan baris baru
  const key = [
    activeProduct.id,
    selectedSugar,
    selectedTemp,
    selectedToppings.map(t => t.name).sort().join('+'),
    note
  ].join('|');

  const existing = cart.find(i => i.key === key);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      cartId: 'item-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      key,
      productId: activeProduct.id,
      name: activeProduct.name,
      unitPrice,
      sugar: selectedSugar,
      temp: selectedTemp,
      toppings: [...selectedToppings],
      note,
      quantity: 1,
      bgColor: activeProduct.bgColor
    });
  }

  const addedName = activeProduct.name;
  closeCustomizeModal();
  updateCartUI();
  showToast(`"${addedName}" masuk keranjang! ✨`);
}


/* ---------- 7. KERANJANG ---------- */
function toggleCartModal(open) {
  const drawer = $('cartDrawer');
  const backdrop = $('cartDrawerBackdrop');

  if (open) {
    backdrop.classList.remove('hidden');
    // jeda singkat agar animasi geser berjalan
    setTimeout(() => drawer.classList.remove('translate-x-full'), 10);
  } else {
    drawer.classList.add('translate-x-full');
    setTimeout(() => backdrop.classList.add('hidden'), 300);
  }
}

function changeItemQuantity(cartId, delta) {
  const item = cart.find(i => i.cartId === cartId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter(i => i.cartId !== cartId);
    showToast('Item dihapus dari keranjang');
  }
  updateCartUI();
}

function removeCartItem(cartId) {
  cart = cart.filter(i => i.cartId !== cartId);
  updateCartUI();
  showToast('Item dihapus dari keranjang');
}

function updateCartUI() {
  const list = $('cartItemsList');
  const emptyView = $('emptyCartView');
  const footer = $('cartFooterSection');
  const promoBadge = $('appliedPromoBadge');
  const t = getTotals();

  $('cartCountBadge').textContent = t.itemCount;

  // badge promo mengikuti state diskon
  promoBadge.classList.toggle('hidden', appliedDiscountPercent === 0);
  promoBadge.classList.toggle('flex', appliedDiscountPercent > 0);

  const isEmpty = cart.length === 0;
  list.classList.toggle('hidden', isEmpty);
  footer.classList.toggle('hidden', isEmpty);
  emptyView.classList.toggle('hidden', !isEmpty);
  emptyView.classList.toggle('flex', isEmpty);

  updateFreeShippingBar(t.subtotal);
  saveCart();

  if (isEmpty) return;

  list.innerHTML = cart.map(item => {
    const toppingText = item.toppings.length > 0
      ? '+ ' + item.toppings.map(tp => escapeHTML(tp.name)).join(', ')
      : 'Tanpa Topping';

    return `
      <div class="py-3 flex items-start gap-3">
        <div class="w-12 h-14 rounded-xl flex-shrink-0 bottle-sheen flex items-center justify-center shadow-sm" style="background-color: ${item.bgColor};">
          <span class="text-xs">🥛</span>
        </div>

        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between">
            <h4 class="text-xs font-bold text-gray-800 truncate">${escapeHTML(item.name)}</h4>
            <button onclick="removeCartItem('${item.cartId}')" aria-label="Hapus item" class="text-gray-400 hover:text-red-500 text-xs ml-2">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>

          <p class="text-[11px] text-gray-500 mt-0.5">${escapeHTML(item.sugar)} • ${escapeHTML(item.temp)}</p>
          <p class="text-[10px] text-brand-sageDark font-medium truncate">${toppingText}</p>
          ${item.note ? `<p class="text-[10px] text-amber-700 italic">"${escapeHTML(item.note)}"</p>` : ''}

          <div class="flex items-center justify-between mt-2">
            <span class="font-cute font-bold text-sm text-gray-800">${rupiah(item.unitPrice * item.quantity)}</span>
            <div class="flex items-center gap-2 border border-gray-200 rounded-full px-2 py-0.5 bg-gray-50">
              <button onclick="changeItemQuantity('${item.cartId}', -1)" aria-label="Kurangi" class="w-5 h-5 flex items-center justify-center text-gray-600 hover:text-black font-bold text-xs">-</button>
              <span class="text-xs font-semibold px-1">${item.quantity}</span>
              <button onclick="changeItemQuantity('${item.cartId}', 1)" aria-label="Tambah" class="w-5 h-5 flex items-center justify-center text-gray-600 hover:text-black font-bold text-xs">+</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  $('cartSubtotal').textContent = rupiah(t.subtotal);
  $('cartDiscount').textContent = '-' + rupiah(t.discount);
  $('cartShipping').textContent = t.freeShipping ? 'GRATIS' : rupiah(t.shipping);
  $('cartGrandTotal').textContent = rupiah(t.total);
}

function updateFreeShippingBar(subtotal) {
  const bar = $('shippingProgressBar');
  const text = $('shippingFreeText');
  const percentText = $('shippingFreePercent');

  if (subtotal >= CONFIG.FREE_SHIPPING_MIN) {
    bar.style.width = '100%';
    text.innerHTML = '🎉 Selamat! Kamu dapat <strong>Gratis Ongkir</strong>!';
    percentText.textContent = '100%';
  } else {
    const remaining = CONFIG.FREE_SHIPPING_MIN - subtotal;
    const pct = Math.min(100, Math.round((subtotal / CONFIG.FREE_SHIPPING_MIN) * 100));
    bar.style.width = pct + '%';
    text.textContent = `Tambah ${rupiah(remaining)} lagi untuk Gratis Ongkir!`;
    percentText.textContent = pct + '%';
  }
}

/* --- Voucher --- */
function applyPromoCode(code) {
  $('voucherInput').value = code;
  applyVoucherFromInput();
  toggleCartModal(true);
}

function applyVoucherFromInput() {
  const code = $('voucherInput').value.trim().toUpperCase();

  if (!code) {
    showToast('Masukkan kode promo dulu ya', 'error');
    return;
  }

  if (code === CONFIG.VOUCHER_CODE) {
    appliedDiscountPercent = CONFIG.VOUCHER_PERCENT;
    showToast(`Kupon ${code} (Diskon ${CONFIG.VOUCHER_PERCENT}%) berhasil dipakai! 🎊`);
  } else {
    // kode salah TIDAK menghapus voucher yang sudah terpasang
    showToast('Kode promo tidak valid', 'error');
  }
  updateCartUI();
}

function removeVoucher() {
  appliedDiscountPercent = 0;
  $('voucherInput').value = '';
  updateCartUI();
  showToast('Kupon dibatalkan');
}


/* ---------- 8. CHECKOUT ---------- */
function openCheckoutModal() {
  if (cart.length === 0) {
    showToast('Keranjangmu masih kosong', 'error');
    return;
  }
  toggleCartModal(false);

  const t = getTotals();
  $('checkoutItemCount').textContent = `${t.itemCount} Botol Susu`;
  $('checkoutFinalAmount').textContent = rupiah(t.total);
  $('checkoutModal').classList.remove('hidden');
}

function closeCheckoutModal() {
  $('checkoutModal').classList.add('hidden');
}

function handleOrderSubmission(event) {
  event.preventDefault();

  pendingOrder = {
    name: $('custName').value.trim(),
    phone: $('custPhone').value.trim(),
    address: $('custAddress').value.trim(),
    payment: document.querySelector('input[name="paymentMethod"]:checked').value
  };

  if (pendingOrder.payment === 'QRIS') {
    showQrisModal();
    return;
  }
// Simpan riwayat pesanan ke database lokal untuk dibaca di Admin Panel
function saveOrderToAdminHistory(order, items, totals) {
  try {
    const raw = localStorage.getItem(CONFIG.ORDERS_STORAGE_KEY) || '[]';
    const list = JSON.parse(raw);
    list.unshift({
      id: 'GP-' + Date.now().toString().slice(-6),
      timestamp: new Date().toISOString(),
      order,
      items,
      totals
    });
    localStorage.setItem(CONFIG.ORDERS_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.error(e);
  }
}
  sendOrderToWhatsApp(pendingOrder);
}

function showQrisModal() {
  const hasRealQris = CONFIG.QRIS_IMAGE_URL !== '';
  $('qrisImage').src = hasRealQris
    ? CONFIG.QRIS_IMAGE_URL
    : 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=GELASPAGI-DEMO-QR';
  $('qrisMockNote').classList.toggle('hidden', hasRealQris);
  $('qrisTotalAmount').textContent = rupiah(getTotals().total);

  closeCheckoutModal();
  $('qrisModal').classList.remove('hidden');
}

function closeQrisModal() {
  $('qrisModal').classList.add('hidden');
}

function proceedAfterQris() {
  if (!pendingOrder) return;
  const order = { ...pendingOrder, payment: 'QRIS (pelanggan menyatakan sudah bayar, mohon dicek)' };
  closeQrisModal();
  sendOrderToWhatsApp(order);
}

function sendOrderToWhatsApp(order) {
  const t = getTotals();

  const itemLines = cart.map((item, index) => {
    const toppings = item.toppings.length > 0
      ? ` + ${item.toppings.map(tp => tp.name).join(', ')}`
      : '';
    const noteLine = item.note ? `\n   Catatan: ${item.note}` : '';
    return `${index + 1}. *${item.name}* x${item.quantity} (${item.sugar}, ${item.temp}${toppings})${noteLine}\n   Subtotal: ${rupiah(item.unitPrice * item.quantity)}`;
  }).join('\n');

  const message =
`Halo Admin *Gelas Pagi*! ☀️🥛
Saya mau konfirmasi pesanan:

📋 *DETAIL PESANAN:*
${itemLines}
-------------------------
Subtotal: ${rupiah(t.subtotal)}
Diskon: ${t.discount > 0 ? '-' + rupiah(t.discount) + ` (${appliedDiscountPercent}%)` : '-'}
Ongkir: ${t.freeShipping ? 'GRATIS' : rupiah(t.shipping)}
*TOTAL: ${rupiah(t.total)}*

📍 *DATA PENERIMA:*
- Nama: ${order.name}
- No. WhatsApp: ${order.phone}
- Alamat: ${order.address}
- Pembayaran: ${order.payment}

Mohon diproses ya kak. Terima kasih! ✨`;

  const url = `https://wa.me/${CONFIG.WA_NUMBER}?text=${encodeURIComponent(message)}`;

  window.open(url, '_blank');
  cart = [];
  pendingOrder = null;
  closeCheckoutModal();
  $('orderForm').reset();
  updateCartUI();
  showToast('Pesanan dibuat! Membuka WhatsApp...');
}


/* ---------- 9. FAQ & TOAST ---------- */
function toggleFaq(id) {
  const answer = $(`faq-answer-${id}`);
  const icon = $(`faq-icon-${id}`);
  const isHidden = answer.classList.toggle('hidden');
  icon.classList.toggle('rotate-180', !isHidden);
}

let toastTimeout = null;
function showToast(message, type = 'success') {
  const toast = $('toastNotification');
  const icon = $('toastIcon');

  $('toastMessage').textContent = message;
  icon.className = type === 'error'
    ? 'fa-solid fa-circle-exclamation text-red-300'
    : 'fa-solid fa-circle-check text-brand-melon';

  toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.add('hidden'), 3000);
}


/* ---------- START ---------- */
window.addEventListener('DOMContentLoaded', () => {
  loadCart();
  renderCategoryFilters();
  renderProductCards();
  updateCartUI();
});

// Tekan Esc untuk menutup popup yang sedang terbuka
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  closeCustomizeModal();
  closeCheckoutModal();
  closeQrisModal();
  toggleCartModal(false);
});