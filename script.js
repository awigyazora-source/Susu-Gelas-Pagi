/* =========================================================
   GELAS PAGI - script.js
   Isi file ini (urut dari atas):
   1. CONFIG        -> pengaturan toko & endpoint Google Sheets
   2. DATA          -> daftar produk & kategori
   3. STATE         -> data yang berubah (keranjang, filter, dll)
   4. HELPER        -> fungsi bantu (format rupiah, escape HTML, ID pesanan)
   5. KATALOG       -> filter, pencarian, kartu produk
   6. MODAL KUSTOM  -> pilih gula & suhu
   7. KERANJANG     -> tambah/hapus item, voucher, diskon grosir, total
   8. CHECKOUT      -> Google Sheets POST, QRIS statis, kirim ke WhatsApp
   9. FAQ & TOAST
   ========================================================= */


/* ---------- 1. CONFIG ---------- */
const CONFIG = {
  WA_NUMBER: '62881080014640',
  SHEETS_API_URL: 'https://script.google.com/macros/s/AKfycbz45jy-RL2fyfTbFftt4QO759n83nyyd30wYBrqLxwxRbBCODxJrUDyfQlTWWNJZ7gsyA/exec',

  VOUCHER_CODE: 'PAGICERIA',
  VOUCHER_PERCENT: 15,

  // GRATIS FULL ONGKIR 100% UNTUK SEMUA TRANSAKSI
  SHIPPING_FEE: 0,
  FREE_SHIPPING_MIN: 0,

  // DISKON OTOMATIS PEMBELIAN VOLUME BESAR
  BULK_MIN_QTY: 8,
  BULK_DISCOUNT_PERCENT: 10,

  QRIS_IMAGE_URL: 'images/qris.png',
  STORAGE_KEY: 'gelaspagi_cart_v1'
};


/* ---------- KONSTANTA OPSI & KATEGORI ---------- */
const DEFAULT_SUGAR = 'Normal 100%';
const DEFAULT_TEMP = 'Dingin Segar (Cold)';

const categories = [
  { id: 'all',    label: 'Semua' },
  { id: 'best',   label: 'Best Seller' },
  { id: 'fruit',  label: 'Buah' },
  { id: 'choco',  label: 'Cokelat' },
  { id: 'bundle', label: 'Bundle' }
];


/* ---------- 2. DATA PRODUK ---------- */
const products = [
  {
    id: 'gp-orig',
    name: 'Original Fresh Milk',
    price: 8000,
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
    price: 9000,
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
    price: 9000,
    category: 'choco',
    volume: '250 ml',
    badge: 'Favorit Semua 🍪',
    badgeColor: 'bg-gray-200 text-gray-800',
    bgColor: '#A4A9AD',
    borderCol: '#898D91',
    textColor: '#2E3236',
    accentIcon: 'fa-cookie-bite',
    allowCustomSugar: false,
    description: 'Cokelat berpadu susu gurih dengan remahan biskuit oreo.'
  },
  {
    id: 'gp-choco',
    name: 'Silky Chocolate',
    price: 9000,
    category: 'choco',
    volume: '250 ml',
    badge: 'Rich Cocoa 🍫',
    badgeColor: 'bg-pink-100 text-pink-900',
    bgColor: '#D7A499',
    borderCol: '#BE8C81',
    textColor: '#572C24',
    accentIcon: 'fa-heart',
    allowCustomSugar: false,
    description: 'Cokelat pilihan berpadu susu segar, manis pas dan lembut.'
  },
  {
    id: 'gp-vanilla',
    name: 'Creamy Vanilla',
    price: 9000,
    category: 'best',
    volume: '250 ml',
    badge: 'Sweet Comfort 🌼',
    badgeColor: 'bg-yellow-100 text-yellow-900',
    bgColor: '#FAEBD7',
    borderCol: '#EAD7BF',
    textColor: '#6B583E',
    accentIcon: 'fa-seedling',
    allowCustomSugar: false,
    description: 'Aroma vanilla yang harum lembut dan menenangkan.'
  },
  {
    id: 'gp-bundle',
    name: 'Bundle Sarapan Ceria (4 Botol)',
    // HARGA BUNDLE (4 Botol): sesuaikan dengan harga promo resmi toko (harga normal 4 botol rasa = Rp 36.000)
    price: 34000,
    category: 'bundle',
    volume: '4 x 250 ml',
    badge: 'Paling Hemat 🎉',
    badgeColor: 'bg-brand-sage text-white',
    bgColor: '#E2EBDD',
    borderCol: '#BFD4B7',
    textColor: '#3A5432',
    accentIcon: 'fa-boxes-packing',
    allowCustomSugar: false,
    description: 'Paket hemat 4 botol susu bebas pilih rasa favoritmu dengan pengemasan dingin praktis.'
  }
];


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

// Data pesanan aktif yang sedang diproses (misal saat menampilkan modal QRIS)
let pendingOrder = null;


/* ---------- 4. HELPER ---------- */
function rupiah(n) {
  return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
}

// Format ID Pesanan: GP-YYYYMMDD-XXXX (4 karakter alfanumerik acak)
function generateOrderId() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `GP-${yyyy}${mm}${dd}-${rand}`;
}

// Mencegah teks dari pengguna dijalankan sebagai HTML (anti-XSS)
function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function $(id) {
  return document.getElementById(id);
}

/* ---------- KALKULASI TOTAL (KUPON 15% vs GROSIR >= 8 BOTOL 10% & FREE ONGKIR 100%) ---------- */
function getTotals() {
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const isBulk = itemCount >= CONFIG.BULK_MIN_QTY;
  const autoDiscountPercent = isBulk ? CONFIG.BULK_DISCOUNT_PERCENT : 0;

  // Ambil diskon tertinggi antara kupon manual atau promo grosir otomatis
  const activeDiscountRate = Math.max(appliedDiscountPercent, autoDiscountPercent);
  const discount = Math.round(subtotal * (activeDiscountRate / 100));

  let discountSource = null;
  if (activeDiscountRate > 0) {
    discountSource = (appliedDiscountPercent >= autoDiscountPercent && appliedDiscountPercent > 0)
      ? 'voucher'
      : 'bulk';
  }

  const freeShipping = CONFIG.FREE_SHIPPING_MIN === 0 || subtotal >= CONFIG.FREE_SHIPPING_MIN;
  const shipping = freeShipping ? 0 : CONFIG.SHIPPING_FEE;
  const total = Math.max(0, subtotal - discount + shipping);

  return {
    itemCount,
    subtotal,
    discount,
    shipping,
    freeShipping,
    total,
    activeDiscountRate,
    discountSource,
    isBulk
  };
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
    if (Array.isArray(data.cart)) {
      cart = data.cart.map(item => ({
        ...item,
        toppings: [] // Pastikan state topping lama dibersihkan agar konsisten dengan harga
      }));
    }
    if (typeof data.discount === 'number') appliedDiscountPercent = data.discount;
  } catch (e) { /* data rusak -> mulai dari kosong */ }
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
  selectedToppings = []; // Reset state topping saat modal dibuka
  $('modalNoteInput').value = '';
  $('bundleFlavorInput').value = '';

  // Atur kemanisan default
  selectedSugar = product.allowCustomSugar ? 'No Sugar (0%)' : 'Standar Resep';
  setOption('sugar', selectedSugar);
  setOption('temp', DEFAULT_TEMP);

  // Tampilkan pilihan kemanisan hanya untuk produk yang mengizinkan (Original Fresh Milk)
  const sugarContainer = $('sugarOptionContainer');
  if (sugarContainer) {
    sugarContainer.classList.toggle('hidden', !product.allowCustomSugar);
  }
  const tempTitle = $('tempOptionTitle');
  if (tempTitle) {
    tempTitle.textContent = product.allowCustomSugar ? '2. Kondisi Suhu Susu:' : '1. Kondisi Suhu Susu:';
  }

  $('bundleFlavorBox').classList.toggle('hidden', product.category !== 'bundle');

  $('modalProductName').textContent = product.name;
  $('modalProductPrice').textContent = rupiah(product.price);
  const bottle = $('modalBottleIcon');
  bottle.style.backgroundColor = product.bgColor;
  bottle.style.color = product.textColor;

  $('modalCalculatedTotal').textContent = rupiah(product.price);
  $('customizeModal').classList.remove('hidden');
}

function confirmAddToCartFromModal() {
  if (!activeProduct) return;

  let note = $('modalNoteInput').value.trim();
  if (activeProduct.category === 'bundle') {
    const flavors = $('bundleFlavorInput').value.trim();
    if (!flavors) {
      showToast('Tuliskan 4 varian rasa pilihanmu', 'error');
      $('bundleFlavorInput').focus();
      return;
    }
    note = `4 Rasa: ${flavors}` + (note ? ` | ${note}` : '');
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
      toppings: [],
      note,
      quantity: 1,
      bgColor: activeProduct.bgColor
    });
  }

  const addedName = activeProduct.name;
  closeCustomizeModal();
  updateCartUI();
  showToast(`"${addedName}" berhasil ditambahkan! ✨`);
}

function closeCustomizeModal() {
  $('customizeModal').classList.add('hidden');
  activeProduct = null;
  selectedToppings = [];
}

// type: 'sugar' atau 'temp'
function setOption(type, value) {
  if (type === 'sugar') selectedSugar = value;
  if (type === 'temp') selectedTemp = value;

  document.querySelectorAll(`.option-btn[data-group="${type}"]`).forEach(btn => {
    btn.classList.toggle('is-selected', btn.dataset.val === value);
  });
}


/* ---------- 7. KERANJANG ---------- */
function toggleCartModal(open) {
  const drawer = $('cartDrawer');
  const backdrop = $('cartDrawerBackdrop');

  if (open) {
    backdrop.classList.remove('hidden');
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
  const promoText = $('appliedPromoText');
  const bulkBadge = $('bulkPromoBadge');
  const bulkText = $('bulkPromoText');
  const discountLabel = $('cartDiscountLabel');
  const t = getTotals();

  $('cartCountBadge').textContent = t.itemCount;

  // Badge kupon promo manual
  const hasVoucher = appliedDiscountPercent > 0;
  promoBadge.classList.toggle('hidden', !hasVoucher);
  promoBadge.classList.toggle('flex', hasVoucher);
  if (hasVoucher && promoText) {
    promoText.textContent = `🎉 Kupon ${CONFIG.VOUCHER_CODE} (${appliedDiscountPercent}%) Terpasang!`;
  }

  // Info diskon grosir otomatis (>= 8 botol) di UI keranjang
  if (bulkBadge) {
    const showBulkBadge = t.isBulk;
    bulkBadge.classList.toggle('hidden', !showBulkBadge);
    bulkBadge.classList.toggle('flex', showBulkBadge);
    if (showBulkBadge && bulkText) {
      bulkText.textContent = hasVoucher && appliedDiscountPercent >= CONFIG.BULK_DISCOUNT_PERCENT
        ? `📦 Syarat grosir ≥ ${CONFIG.BULK_MIN_QTY} item terpenuhi (Kupon ${appliedDiscountPercent}% lebih besar dipakai)`
        : `🎊 Diskon Grosir ${CONFIG.BULK_DISCOUNT_PERCENT}% Otomatis Aktif (≥ ${CONFIG.BULK_MIN_QTY} item)!`;
    }
  }

  // Label rincian potongan diskon
  if (discountLabel) {
    if (t.discountSource === 'voucher') {
      discountLabel.textContent = `Potongan Diskon (${t.activeDiscountRate}% Kupon):`;
    } else if (t.discountSource === 'bulk') {
      discountLabel.textContent = `Potongan Diskon (${t.activeDiscountRate}% Grosir):`;
    } else {
      discountLabel.textContent = 'Potongan Diskon:';
    }
  }

  const isEmpty = cart.length === 0;
  list.classList.toggle('hidden', isEmpty);
  footer.classList.toggle('hidden', isEmpty);
  emptyView.classList.toggle('hidden', !isEmpty);
  emptyView.classList.toggle('flex', isEmpty);

  updateFreeShippingBar(t.subtotal);
  saveCart();

  if (isEmpty) return;

  list.innerHTML = cart.map(item => `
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
        ${item.note ? `<p class="text-[10px] text-amber-700 italic mt-0.5">"${escapeHTML(item.note)}"</p>` : ''}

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
  `).join('');

  $('cartSubtotal').textContent = rupiah(t.subtotal);
  $('cartDiscount').textContent = t.discount > 0 ? '-' + rupiah(t.discount) : '-Rp 0';
  $('cartShipping').textContent = t.freeShipping ? 'GRATIS' : rupiah(t.shipping);
  $('cartGrandTotal').textContent = rupiah(t.total);
}

function updateFreeShippingBar(subtotal) {
  const bar = $('shippingProgressBar');
  const text = $('shippingFreeText');
  const percentText = $('shippingFreePercent');

  if (CONFIG.FREE_SHIPPING_MIN === 0 || subtotal >= CONFIG.FREE_SHIPPING_MIN) {
    bar.style.width = '100%';
    text.innerHTML = '🎉 Selamat! Kamu dapat <strong>Gratis Ongkir 100%</strong>!';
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


/* ---------- 8. CHECKOUT, GOOGLE SHEETS & QRIS STATIS ---------- */
function openCheckoutModal() {
  if (cart.length === 0) {
    showToast('Keranjangmu masih kosong', 'error');
    return;
  }
  toggleCartModal(false);

  const t = getTotals();
  $('checkoutItemCount').textContent = `${t.itemCount} Item`;
  $('checkoutFinalAmount').textContent = rupiah(t.total);
  $('checkoutModal').classList.remove('hidden');
}

function closeCheckoutModal() {
  $('checkoutModal').classList.add('hidden');
}

// Bangun pesan WhatsApp lengkap dengan ID Pesanan, keterangan sumber diskon, dan pengingat bukti QRIS
function buildWhatsAppMessage(order, cartItems, t) {
  const itemLines = cartItems.map((item, index) => {
    const noteLine = item.note ? `\n   Catatan: ${item.note}` : '';
    return `${index + 1}. *${item.name}* x${item.quantity} (${item.sugar}, ${item.temp})${noteLine}\n   Subtotal: ${rupiah(item.unitPrice * item.quantity)}`;
  }).join('\n');

  let discountText = '-';
  if (t.discount > 0) {
    const sourceDesc = t.discountSource === 'voucher'
      ? `Kupon ${CONFIG.VOUCHER_CODE}`
      : `Promo Grosir >= ${CONFIG.BULK_MIN_QTY} Botol`;
    discountText = `-${rupiah(t.discount)} (${t.activeDiscountRate}% - ${sourceDesc})`;
  }

  const qrisReminder = order.isQris
    ? '\n\n📎 *CATATAN PEMBAYARAN QRIS:*\nMohon lampirkan *screenshot bukti transfer QRIS* di chat ini ya kak agar pesanan segera kami proses.'
    : '';

  return (
`Halo Admin *Gelas Pagi*! ☀️🥛
Saya mau konfirmasi pesanan:

🆔 *ID PESANAN: ${order.id}*

📋 *DETAIL PESANAN:*
${itemLines}
-------------------------
Subtotal: ${rupiah(t.subtotal)}
Diskon: ${discountText}
Ongkir: ${t.freeShipping ? 'GRATIS (100%)' : rupiah(t.shipping)}
*TOTAL: ${rupiah(t.total)}*

📍 *DATA PENERIMA:*
- Nama: ${order.name}
- No. WhatsApp: ${order.phone}
- Alamat: ${order.address}
- Pembayaran: ${order.paymentLabel || order.payment}${qrisReminder}

Mohon diproses ya kak. Terima kasih! ✨`
  );
}

function buildWhatsAppUrl(order, cartItems, totals) {
  const msg = buildWhatsAppMessage(order, cartItems, totals);
  return `https://wa.me/${CONFIG.WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

// Kirim data pesanan ke Google Apps Script Web App (bebas CORS preflight dengan text/plain)
function sendOrderToSheets(order, cartItems, t) {
  if (!CONFIG.SHEETS_API_URL) return Promise.resolve(false);

  const itemsFormatted = cartItems.map(item => {
    const notePart = item.note ? ` [${item.note}]` : '';
    return `${item.name} x${item.quantity} (${item.sugar}, ${item.temp})${notePart}`;
  }).join('; ');

  const cleanItems = cartItems.map(item => ({
    productId: item.productId,
    name: item.name,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    subtotal: item.unitPrice * item.quantity,
    sugar: item.sugar,
    temp: item.temp,
    note: item.note || ''
  }));

  const discountLabel = t.discount > 0
    ? `${t.activeDiscountRate}% (${t.discountSource === 'voucher' ? 'Kupon ' + CONFIG.VOUCHER_CODE : 'Promo Grosir >= ' + CONFIG.BULK_MIN_QTY + ' Botol'})`
    : '-';

  const payload = {
    action: 'createOrder',
    id: order.id,
    orderId: order.id,
    timestamp: order.timestamp,
    date: new Date(order.timestamp).toLocaleString('id-ID'),
    name: order.name,
    phone: order.phone,
    address: order.address,
    payment: order.payment,
    paymentMethod: order.payment,
    status: order.status || 'Menunggu Konfirmasi',
    qty: t.itemCount,
    itemCount: t.itemCount,
    totalBottles: t.itemCount,
    items: cleanItems,
    itemsText: itemsFormatted,
    itemsSummary: itemsFormatted,
    subtotal: t.subtotal,
    discount: t.discount,
    discountRate: t.activeDiscountRate,
    discountInfo: discountLabel,
    shipping: t.shipping,
    total: t.total,
    order: {
      id: order.id,
      name: order.name,
      phone: order.phone,
      address: order.address,
      payment: order.payment
    },
    totals: t
  };

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;

  return fetch(CONFIG.SHEETS_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    keepalive: true,
    signal: controller ? controller.signal : undefined
  })
    .then(() => true)
    .catch(err => {
      console.warn('Gagal mengirim pesanan ke Google Sheets (tetap lanjut ke WhatsApp):', err);
      return false;
    })
    .finally(() => {
      if (timeoutId) clearTimeout(timeoutId);
    });
}

// Bersihkan state keranjang, diskon, dan voucher setelah pesanan selesai dikirim
function resetOrderStateAfterCheckout() {
  cart = [];
  appliedDiscountPercent = 0;
  if ($('voucherInput')) $('voucherInput').value = '';
  pendingOrder = null;
  if ($('orderForm')) $('orderForm').reset();
  updateCartUI();
}

function handleOrderSubmission(event) {
  event.preventDefault();
  if (cart.length === 0) {
    showToast('Keranjangmu masih kosong', 'error');
    return;
  }

  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
  const isQris = paymentMethod === 'QRIS';
  const t = getTotals();
  const cartSnapshot = cart.map(item => ({ ...item }));

  pendingOrder = {
    id: generateOrderId(),
    timestamp: new Date().toISOString(),
    name: $('custName').value.trim(),
    phone: $('custPhone').value.trim(),
    address: $('custAddress').value.trim(),
    payment: paymentMethod,
    paymentLabel: isQris ? 'QRIS (Menunggu Lampiran Bukti Transfer)' : paymentMethod,
    status: 'Menunggu Konfirmasi',
    isQris,
    nominal: t.total,
    cartSnapshot,
    totalsSnapshot: t,
    sentToSheets: false
  };

  if (isQris) {
    // Simpan ke Google Sheets dengan status awal "Menunggu Konfirmasi" sebelum menampilkan QRIS
    pendingOrder.sentToSheets = true;
    sendOrderToSheets(pendingOrder, cartSnapshot, t);
    showQrisModal();
    return;
  }

  // Non-QRIS: kirim ke Google Sheets (non-blocking agar tetap aman jika lambat/gagal) & buka WhatsApp
  const waUrl = buildWhatsAppUrl(pendingOrder, cartSnapshot, t);
  const orderId = pendingOrder.id;
  pendingOrder.sentToSheets = true;
  sendOrderToSheets(pendingOrder, cartSnapshot, t);

  closeCheckoutModal();
  window.open(waUrl, '_blank', 'noopener,noreferrer');

  // Tampilkan modal link fallback <a href="..."> langsung ke WhatsApp agar aman dari popup blocker HP
  showWaFallbackModal(orderId, waUrl);
  resetOrderStateAfterCheckout();
  showToast('Pesanan tercatat! Membuka WhatsApp...');
}

function showQrisModal() {
  if (!pendingOrder) return;

  const hasRealQris = Boolean(CONFIG.QRIS_IMAGE_URL && CONFIG.QRIS_IMAGE_URL.trim() !== '');
  const qrisSrc = hasRealQris
    ? CONFIG.QRIS_IMAGE_URL
    : 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=GELASPAGI-DEMO-QR';

  const qrisImg = $('qrisImage');
  qrisImg.src = qrisSrc;
  qrisImg.onerror = () => {
    // Fallback jika qris.png tidak ditemukan, coba Foto-QRIS.jpg
    if (!qrisImg.dataset.fallbackTried) {
      qrisImg.dataset.fallbackTried = 'true';
      qrisImg.src = 'images/Foto-QRIS.jpg';
    }
  };

  $('qrisMockNote').classList.toggle('hidden', hasRealQris);
  $('qrisOrderId').textContent = pendingOrder.id;
  $('qrisTotalAmount').textContent = rupiah(pendingOrder.nominal);

  const downloadBtn = $('qrisDownloadBtn');
  if (downloadBtn) {
    downloadBtn.href = qrisSrc;
    downloadBtn.setAttribute('download', `QRIS-Gelas-Pagi-${pendingOrder.id}.png`);
  }

  // Pasang URL WhatsApp langsung pada elemen <a href="..."> agar bebas blokir pop-up di HP
  const waLink = $('qrisWaLink');
  if (waLink) {
    waLink.href = buildWhatsAppUrl(pendingOrder, pendingOrder.cartSnapshot, pendingOrder.totalsSnapshot);
  }

  closeCheckoutModal();
  $('qrisModal').classList.remove('hidden');
}

function copyQrisNominal() {
  const nominal = pendingOrder ? pendingOrder.nominal : getTotals().total;
  const textToCopy = String(nominal);
  const label = $('copyNominalText');

  const onCopied = () => {
    if (label) {
      label.textContent = 'Tersalin! ✓';
      setTimeout(() => { label.textContent = 'Salin Nominal'; }, 2000);
    }
    showToast(`Nominal ${nominal} berhasil disalin!`);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(textToCopy)
      .then(onCopied)
      .catch(() => fallbackCopyText(textToCopy, onCopied));
  } else {
    fallbackCopyText(textToCopy, onCopied);
  }
}

function fallbackCopyText(text, callback) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    if (callback) callback();
  } catch (e) {
    showToast('Salin manual nominal: ' + text, 'error');
  }
  document.body.removeChild(ta);
}

function closeQrisModal() {
  $('qrisModal').classList.add('hidden');
}

// Dipanggil saat pelanggan mengeklik tombol <a id="qrisWaLink" href="https://wa.me/...">
// Tidak memanggil preventDefault() sehingga navigasi link berjalan alami tanpa terblokir popup blocker
function proceedAfterQris() {
  if (!pendingOrder) return;

  if (!pendingOrder.sentToSheets) {
    pendingOrder.sentToSheets = true;
    sendOrderToSheets(pendingOrder, pendingOrder.cartSnapshot, pendingOrder.totalsSnapshot);
  }

  setTimeout(() => {
    closeQrisModal();
    resetOrderStateAfterCheckout();
    showToast('Membuka WhatsApp... Jangan lupa lampirkan bukti QRIS ya!');
  }, 100);
}

function showWaFallbackModal(orderId, waUrl) {
  const modal = $('waFallbackModal');
  if (!modal) return;
  $('waFallbackOrderId').textContent = orderId;
  $('waFallbackLink').href = waUrl;
  modal.classList.remove('hidden');
}

function closeWaFallbackModal() {
  const modal = $('waFallbackModal');
  if (modal) modal.classList.add('hidden');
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
  toastTimeout = setTimeout(() => toast.classList.add('hidden'), 3200);
}


/* ---------- START ---------- */
window.addEventListener('DOMContentLoaded', () => {
  loadCart();
  if (appliedDiscountPercent > 0 && $('voucherInput')) {
    $('voucherInput').value = CONFIG.VOUCHER_CODE;
  }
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
  closeWaFallbackModal();
  toggleCartModal(false);
});
