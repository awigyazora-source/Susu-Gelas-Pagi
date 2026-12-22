/* =========================================================
   GELAS PAGI - script.js (Peta Kode / Daftar Isi)
   Cari nomor seksi di bawah ini (Ctrl+F) untuk navigasi cepat:
   [01] CONFIG (No. WA, Voucher, Diskon, QRIS, URL Sheets)
   [02] DATA KATEGORI & PRODUK (Edit Nama/Harga/Foto di sini)
   [03] STATE APLIKASI
   [04] HELPER (Format Rupiah, Escape HTML, LocalStorage, Timestamp)
   [05] KATALOG, FILTER & PENCARIAN
   [06] MODAL KUSTOMISASI
   [07] KERANJANG, DISKON & VOUCHER
   [08] CHECKOUT, QRIS, GOOGLE SHEETS & WHATSAPP
   [09] FAQ, TOAST & INISIALISASI
   ========================================================= */


/* ===================== [01] CONFIG (No. WA, Voucher, Diskon, QRIS, URL Sheets) ===================== */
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
  STORAGE_KEY: 'gelaspagi_cart_v1',
  LAST_ORDER_TS_KEY: 'gelaspagi_last_order_ts',
  ORDER_COOLDOWN_MS: 60000
};


/* ===================== [02] DATA KATEGORI & PRODUK (Edit Nama/Harga/Foto di sini) ===================== */
const DEFAULT_SUGAR = 'Normal 100%';
const DEFAULT_TEMP = 'Dingin Segar (Cold)';

// Daftar tombol filter kategori di atas katalog
const categories = [
  { id: 'all',    label: 'Semua' },
  { id: 'best',   label: 'Best Seller' },
  { id: 'fruit',  label: 'Buah' },
  { id: 'choco',  label: 'Cokelat' },
  { id: '1liter', label: '1 Liter' }
];

// Daftar seluruh produk toko (ubah nama, foto, harga, atau deskripsi di sini)
const products = [
  {
    id: 'gp-orig',
    name: 'Original Fresh Milk',
    image: 'images/Susu-Original-Display.webp',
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
    image: 'images/Susu-Melon-Display.webp',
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
    image: 'images/Susu-Oreo-Display.webp',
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
    image: 'images/Susu-Coklat-Display.webp',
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
    image: 'images/Susu-Vanilla-Display.webp',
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
    id: 'gp-orig-1l',
    name: 'Susu Original 1 Liter',
    image: 'images/Susu-Original-1L-Banner.webp', // TODO: sesuaikan nama file jika berbeda
    price: 30000, // TODO: sesuaikan harga asli
    category: '1liter',
    volume: '1 Liter',
    badge: 'Ukuran Keluarga 🥛',
    badgeColor: 'bg-brand-sage text-white',
    bgColor: '#F6EEDB',
    borderCol: '#E8DBC0',
    textColor: '#685437',
    accentIcon: 'fa-cow',
    allowCustomSugar: true,
    isBanner: true,
    description: 'Susu sapi murni segar kemasan 1 liter, pas untuk stok kulkas dan dinikmati bersama keluarga.'
  }
];


/* ===================== [03] STATE APLIKASI ===================== */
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


/* ===================== [04] HELPER (Format Rupiah, Escape HTML, LocalStorage, Timestamp) ===================== */
// Ubah angka menjadi format mata uang Rupiah (contoh: Rp 9.000)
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

// Singkatan untuk mengambil elemen HTML berdasarkan atribut id
function $(id) {
  return document.getElementById(id);
}

// Hitung jumlah item, subtotal, diskon tertinggi (kupon vs grosir), ongkir, dan total akhir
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

// Muat kembali data keranjang & kupon dari localStorage saat halaman dibuka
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


/* ===================== [05] KATALOG, FILTER & PENCARIAN ===================== */
// Tampilkan deretan tombol filter kategori produk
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

// Ganti kategori aktif lalu perbarui tampilan tombol filter dan kartu produk
function setFilter(catId) {
  currentCategory = catId;
  renderCategoryFilters();
  renderProductCards();
}

// Saring produk berdasarkan kata kunci yang diketik di kolom pencarian
function handleSearch(value) {
  searchQuery = value.toLowerCase().trim();
  // sinkronkan kedua kolom pencarian (desktop & mobile)
  document.querySelectorAll('.search-input').forEach(input => {
    if (input.value !== value) input.value = value;
  });
  renderProductCards();
}

// Kembalikan pencarian dan filter kategori ke tampilan semula (Semua)
function resetSearchAndFilter() {
  currentCategory = 'all';
  searchQuery = '';
  document.querySelectorAll('.search-input').forEach(input => (input.value = ''));
  renderCategoryFilters();
  renderProductCards();
}

// Gulir layar dengan halus menuju bagian katalog produk
function scrollToCatalog() {
  $('menu-katalog').scrollIntoView({ behavior: 'smooth' });
}

// Visual produk: foto (kalau ada field image) atau botol buatan CSS
function productVisual(p) {
  if (p.image) {
    return `<img src="${p.image}" alt="${p.name}" loading="lazy" class="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105">`;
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

// Render kartu produk 250 ml di grid atas dan banner 1 Liter di bagian bawah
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

  const regularProducts = filtered.filter(p => !p.isBanner);
  const bannerProducts = filtered.filter(p => p.isBanner);
  const isFiveLayout = regularProducts.length === 5;

  grid.className = isFiveLayout
    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6 sm:gap-8'
    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8';

  const regularHtml = regularProducts.map((p, idx) => {
    const isWideCard = isFiveLayout && idx >= 3;
    const spanClass = isFiveLayout
      ? (idx < 3 ? 'lg:col-span-2' : (idx === 4 ? 'sm:col-span-2 lg:col-span-3' : 'lg:col-span-3'))
      : '';
    const imgHeightClass = isWideCard ? 'h-52 lg:h-auto lg:aspect-video' : 'h-52';
    return `
    <div class="${spanClass} group relative bg-white rounded-3xl p-5 border border-gray-100 soft-shadow hover:shadow-xl transition-all duration-300 flex flex-col justify-between hover:-translate-y-1.5">
      <div>
        <div class="relative w-full ${imgHeightClass} rounded-2xl flex items-center justify-center overflow-hidden mb-4" style="background-color: ${p.bgColor}30; border: 1px solid ${p.borderCol}60;">
          <span class="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full ${p.badgeColor} shadow-sm z-10">${p.badge}</span>
          <span class="absolute top-3 right-3 text-xs font-mono font-semibold text-gray-600 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full shadow-sm z-10">${p.volume}</span>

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
  `;
  }).join('');

  const bannerHtml = bannerProducts.map(p => `
    <div class="col-span-full group flex flex-col md:flex-row overflow-hidden bg-white rounded-3xl border border-gray-100 soft-shadow hover:shadow-xl transition-all duration-300">
      <div class="md:w-3/5 relative min-h-[220px] md:min-h-[280px] flex items-center justify-center overflow-hidden" style="background-color: ${p.bgColor}45;">
        <span class="absolute top-4 left-4 text-xs font-bold px-3 py-1 rounded-full ${p.badgeColor} shadow-sm z-10">${p.badge}</span>
        <span class="absolute top-4 right-4 text-xs font-mono font-semibold text-gray-700 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full shadow-sm z-10">${p.volume}</span>
        <div class="flex flex-col items-center justify-center gap-1.5 opacity-60">
          <i class="fa-solid ${p.accentIcon} text-4xl" style="color: ${p.textColor};"></i>
          <span class="font-cute text-sm font-bold" style="color: ${p.textColor};">${p.name}</span>
        </div>
        ${p.image ? `<img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.classList.add('hidden')" class="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">` : ''}
      </div>

      <div class="md:w-2/5 p-6 md:p-8 flex flex-col justify-center gap-4">
        <div>
          <span class="inline-block text-[11px] font-bold uppercase tracking-wider text-brand-sageDark bg-brand-sageLight px-2.5 py-1 rounded-full mb-2">Kemasan Spesial ${p.volume}</span>
          <h3 class="font-cute text-2xl sm:text-3xl font-bold text-gray-800 leading-tight group-hover:text-brand-sageDark transition-colors">${p.name}</h3>
          <p class="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">${p.description}</p>
        </div>

        <div class="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span class="text-[11px] text-gray-400 block font-semibold">Harga Spesial</span>
            <span class="font-cute text-2xl font-bold text-brand-charcoal">${rupiah(p.price)}</span>
          </div>
          <button
            onclick="openCustomizeModal('${p.id}')"
            class="px-5 py-3 rounded-2xl bg-brand-sage hover:bg-brand-sageDark text-white font-cute text-sm font-bold shadow-md shadow-brand-sage/20 transition-all flex items-center gap-2 active:scale-95">
            <i class="fa-solid fa-sliders"></i>
            <span>Kustom & Pesan</span>
          </button>
        </div>
      </div>
    </div>
  `).join('');

  grid.innerHTML = regularHtml + bannerHtml;
}


/* ===================== [06] MODAL KUSTOMISASI ===================== */
// Buka popup kustomisasi (gula, suhu, catatan) untuk produk yang dipilih
function openCustomizeModal(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  activeProduct = product;
  selectedToppings = []; // Reset state topping saat modal dibuka
  $('modalNoteInput').value = '';

  // Atur kemanisan default
  selectedSugar = product.allowCustomSugar ? 'No Sugar (0%)' : 'Standar Resep';
  setOption('sugar', selectedSugar);
  setOption('temp', DEFAULT_TEMP);

  // Tampilkan pilihan kemanisan hanya untuk produk yang mengizinkan (Original 250ml & 1 Liter)
  const sugarContainer = $('sugarOptionContainer');
  if (sugarContainer) {
    sugarContainer.classList.toggle('hidden', !product.allowCustomSugar);
  }
  const tempTitle = $('tempOptionTitle');
  if (tempTitle) {
    tempTitle.textContent = product.allowCustomSugar ? '2. Kondisi Suhu Susu:' : '1. Kondisi Suhu Susu:';
  }

  $('modalProductName').textContent = product.name;
  $('modalProductPrice').textContent = rupiah(product.price);
  const bottle = $('modalBottleIcon');
  bottle.style.backgroundColor = product.bgColor;
  bottle.style.color = product.textColor;

  $('modalCalculatedTotal').textContent = rupiah(product.price);
  $('customizeModal').classList.remove('hidden');
}

// Masukkan produk beserta pilihan gula, suhu, dan catatan ke dalam keranjang
function confirmAddToCartFromModal() {
  if (!activeProduct) return;

  const note = $('modalNoteInput').value.trim();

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

// Tutup popup kustomisasi produk dan bersihkan state sementara
function closeCustomizeModal() {
  $('customizeModal').classList.add('hidden');
  activeProduct = null;
  selectedToppings = [];
}

// Pilih opsi kustomisasi ('sugar' untuk kemanisan atau 'temp' untuk suhu)
function setOption(type, value) {
  if (type === 'sugar') selectedSugar = value;
  if (type === 'temp') selectedTemp = value;

  document.querySelectorAll(`.option-btn[data-group="${type}"]`).forEach(btn => {
    btn.classList.toggle('is-selected', btn.dataset.val === value);
  });
}


/* ===================== [07] KERANJANG, DISKON & VOUCHER ===================== */
// Buka atau tutup panel samping (drawer) keranjang belanja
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

// Tambah atau kurangi jumlah botol per item di keranjang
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

// Hapus satu baris item sepenuhnya dari keranjang
function removeCartItem(cartId) {
  cart = cart.filter(i => i.cartId !== cartId);
  updateCartUI();
  showToast('Item dihapus dari keranjang');
}

// Perbarui seluruh tampilan keranjang, badge jumlah, info diskon, dan ringkasan harga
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

  // Badge kupon promo manual & hint 1-klik kupon
  const hasVoucher = appliedDiscountPercent > 0;
  promoBadge.classList.toggle('hidden', !hasVoucher);
  promoBadge.classList.toggle('flex', hasVoucher);
  if (hasVoucher && promoText) {
    promoText.textContent = `🎉 Kupon ${CONFIG.VOUCHER_CODE} (${appliedDiscountPercent}%) Terpasang!`;
  }

  let voucherHint = $('voucherHintRow');
  const voucherRow = $('voucherInput')?.closest('.flex.gap-2');
  if (!voucherHint && voucherRow) {
    voucherHint = document.createElement('p');
    voucherHint.id = 'voucherHintRow';
    voucherHint.className = 'text-[11px] text-gray-500 -mt-2';
    voucherHint.innerHTML = `Belum punya kupon? <button type="button" onclick="applyPromoCode(CONFIG.VOUCHER_CODE)" class="font-bold text-brand-sageDark underline hover:text-brand-charcoal transition">Pakai kode ${CONFIG.VOUCHER_CODE} (Diskon ${CONFIG.VOUCHER_PERCENT}%)</button>`;
    voucherRow.insertAdjacentElement('afterend', voucherHint);
  }
  if (voucherHint) {
    voucherHint.classList.toggle('hidden', hasVoucher);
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

  updateFreeShippingBar(t.itemCount);
  saveCart();

  if (isEmpty) return;

  list.innerHTML = cart.map(item => {
    const prod = products.find(p => p.id === item.productId);
    const thumbHtml = (prod && prod.image)
      ? `<img src="${prod.image}" alt="${escapeHTML(item.name)}" class="w-full h-full object-cover object-center" onerror="this.outerHTML='<span class=\\'text-lg\\'>🥛</span>'">`
      : `<span class="text-lg">🥛</span>`;
    const isOneLiter = item.productId === 'gp-orig-1l';

    return `
    <div class="py-3 flex items-start gap-3">
      <div class="w-16 h-16 rounded-2xl flex-shrink-0 overflow-hidden border border-gray-100 shadow-sm flex items-center justify-center" style="background-color: ${item.bgColor};">
        ${thumbHtml}
      </div>

      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between">
          <h4 class="text-xs font-bold text-gray-800 truncate">${escapeHTML(item.name)}</h4>
          <button onclick="removeCartItem('${item.cartId}')" aria-label="Hapus item" class="text-gray-400 hover:text-red-500 text-xs ml-2">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>

        <p class="text-[11px] text-gray-500 mt-0.5">${escapeHTML(item.sugar)} • ${escapeHTML(item.temp)}</p>
        <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
          <span class="text-[10px] font-medium text-gray-400">${rupiah(item.unitPrice)} / pcs</span>
          ${isOneLiter ? '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-sageLight text-brand-sageDark">1 Liter</span>' : ''}
        </div>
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
  `;
  }).join('');

  $('cartSubtotal').textContent = rupiah(t.subtotal);
  $('cartDiscount').textContent = t.discount > 0 ? '-' + rupiah(t.discount) : '-Rp 0';
  $('cartShipping').textContent = t.freeShipping ? 'GRATIS' : rupiah(t.shipping);
  $('cartGrandTotal').textContent = rupiah(t.total);
}

// Perbarui teks dan indikator progress diskon grosir & gratis ongkir di atas keranjang
function updateFreeShippingBar(itemCount) {
  const bar = $('shippingProgressBar');
  const text = $('shippingFreeText');
  const percentText = $('shippingFreePercent');

  if (itemCount >= CONFIG.BULK_MIN_QTY) {
    bar.style.width = '100%';
    text.textContent = `🎉 Gratis Ongkir + Diskon Grosir ${CONFIG.BULK_DISCOUNT_PERCENT}% Aktif!`;
    percentText.textContent = '100%';
  } else {
    const sisa = CONFIG.BULK_MIN_QTY - itemCount;
    const pct = Math.min(100, Math.round((itemCount / CONFIG.BULK_MIN_QTY) * 100));
    bar.style.width = pct + '%';
    text.textContent = `🚚 Gratis Ongkir aktif! Tambah ${sisa} item lagi untuk Diskon ${CONFIG.BULK_DISCOUNT_PERCENT}%!`;
    percentText.textContent = pct + '%';
  }
}

// Pasang kode kupon otomatis saat tombol klaim kupon di banner hero diklik
function applyPromoCode(code) {
  $('voucherInput').value = code;
  applyVoucherFromInput();
  toggleCartModal(true);
}

// Validasi kode kupon yang diketik pengguna di input keranjang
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

// Batalkan kupon promo yang sedang terpasang
function removeVoucher() {
  appliedDiscountPercent = 0;
  $('voucherInput').value = '';
  updateCartUI();
  showToast('Kupon dibatalkan');
}


/* ===================== [08] CHECKOUT, QRIS, GOOGLE SHEETS & WHATSAPP ===================== */
// Buka modal formulir alamat pengiriman dan metode pembayaran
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

// Tutup modal formulir checkout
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

// Buat tautan wa.me siap klik beserta teks pesan yang sudah di-encode
function buildWhatsAppUrl(order, cartItems, totals) {
  const msg = buildWhatsAppMessage(order, cartItems, totals);
  return `https://wa.me/${CONFIG.WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

// Kirim data pesanan ke Google Apps Script Web App (bebas CORS preflight dengan text/plain)
function sendOrderToSheets(order, cartItems, t) {
  if (!CONFIG.SHEETS_API_URL) return Promise.resolve(false);

  const noteEntries = [];
  const itemsFormatted = cartItems.map(item => {
    let bundleFlavor = '';
    let customNote = (item.note || '').trim();

    if (customNote.startsWith('4 Rasa:')) {
      const [flavorPart, ...restNote] = customNote.split(' | ');
      bundleFlavor = flavorPart.trim();
      customNote = restNote.join(' | ').trim();
    }

    if (customNote) {
      noteEntries.push(cartItems.length > 1 ? `${item.name}: ${customNote}` : customNote);
    }

    const detailParts = [item.sugar, item.temp, bundleFlavor].filter(Boolean).join(', ');
    return `${item.name} x${item.quantity} (${detailParts})`;
  }).join('; ');

  const combinedNote = noteEntries.join('; ');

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
    ? (t.discountSource === 'voucher'
        ? `Kupon ${CONFIG.VOUCHER_CODE} (${t.activeDiscountRate}%)`
        : `Promo Grosir >= ${CONFIG.BULK_MIN_QTY} Botol (${t.activeDiscountRate}%)`)
    : '';

  const d = order.timestamp ? new Date(order.timestamp) : new Date();
  const datePart = d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta'
  });
  const timePart = d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta'
  }).replace('.', ':');
  const wibTimestamp = `${datePart}, ${timePart} WIB`;

  const payload = {
    action: 'createOrder',
    id: order.id,
    orderId: order.id,
    timestamp: wibTimestamp,
    date: wibTimestamp,
    name: order.name,
    phone: order.phone,
    address: order.address,
    note: combinedNote,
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
    discountLabel,
    discountInfo: discountLabel,
    shipping: t.shipping,
    total: t.total,
    order: {
      id: order.id,
      name: order.name,
      phone: order.phone,
      address: order.address,
      note: combinedNote,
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

// Flag anti double-click saat mengirim pesanan
let isSubmittingOrder = false;

// Cek sisa waktu cooldown pesanan (60 detik) dari localStorage
function getOrderCooldownRemainingSeconds() {
  try {
    const lastTs = Number(localStorage.getItem(CONFIG.LAST_ORDER_TS_KEY) || 0);
    if (!lastTs) return 0;
    const elapsed = Date.now() - lastTs;
    return elapsed < CONFIG.ORDER_COOLDOWN_MS
      ? Math.ceil((CONFIG.ORDER_COOLDOWN_MS - elapsed) / 1000)
      : 0;
  } catch (e) {
    return 0;
  }
}

// Simpan timestamp pesanan terakhir ke localStorage
function recordLastOrderTimestamp() {
  try {
    localStorage.setItem(CONFIG.LAST_ORDER_TS_KEY, String(Date.now()));
  } catch (e) { /* abaikan jika storage diblokir */ }
}

// Validasi nomor WA: 10–14 digit angka dan diawali 08 atau 628
function isValidWhatsAppNumber(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  return /^((08)|(628))\d{8,12}$/.test(digits) && digits.length >= 10 && digits.length <= 14;
}

// Proses submit form checkout: buat ID pesanan, validasi anti-spam, lalu buka QRIS atau kirim Sheets + WA
function handleOrderSubmission(event) {
  event.preventDefault();
  if (isSubmittingOrder) return;

  // Honeypot: jika terisi (bot), batalkan diam-diam tanpa kirim ke Sheets atau buka WA
  const hpInput = $('hpWebsite');
  if (hpInput && hpInput.value.trim() !== '') {
    return;
  }

  if (cart.length === 0) {
    showToast('Keranjangmu masih kosong', 'error');
    return;
  }

  // Cooldown 60 detik antar pesanan
  const sisaDetik = getOrderCooldownRemainingSeconds();
  if (sisaDetik > 0) {
    showToast(`Mohon tunggu ${sisaDetik} detik sebelum membuat pesanan baru.`, 'error');
    return;
  }

  // Validasi nomor WhatsApp (10–14 digit, diawali 08 atau 628)
  const rawPhone = $('custPhone').value.trim();
  if (!isValidWhatsAppNumber(rawPhone)) {
    showToast('Nomor WhatsApp tidak valid (10–14 digit, diawali 08 atau 628)', 'error');
    $('custPhone').focus();
    return;
  }

  const submitBtn = event.target.querySelector('button[type="submit"]');
  isSubmittingOrder = true;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-60', 'cursor-not-allowed');
  }

  const releaseSubmitLock = () => {
    isSubmittingOrder = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('opacity-60', 'cursor-not-allowed');
    }
  };

  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
  const isQris = paymentMethod === 'QRIS';
  const t = getTotals();
  const cartSnapshot = cart.map(item => ({ ...item }));

  pendingOrder = {
    id: generateOrderId(),
    timestamp: new Date().toISOString(),
    name: $('custName').value.trim(),
    phone: rawPhone,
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
    // Khusus QRIS: JANGAN kirim ke Sheets dulu; kirim hanya saat tombol konfirmasi akhir di modal QRIS diklik
    showQrisModal();
    releaseSubmitLock();
    return;
  }

  // Non-QRIS (Transfer Bank & COD): kirim ke Google Sheets saat submit lalu buka WhatsApp
  const waUrl = buildWhatsAppUrl(pendingOrder, cartSnapshot, t);
  const orderId = pendingOrder.id;
  pendingOrder.sentToSheets = true;
  recordLastOrderTimestamp();
  sendOrderToSheets(pendingOrder, cartSnapshot, t);

  closeCheckoutModal();
  window.open(waUrl, '_blank', 'noopener,noreferrer');

  // Tampilkan modal link fallback <a href="..."> langsung ke WhatsApp agar aman dari popup blocker HP
  showWaFallbackModal(orderId, waUrl);
  resetOrderStateAfterCheckout();
  releaseSubmitLock();
  showToast('Pesanan tercatat! Membuka WhatsApp...');
}

// Tampilkan modal QRIS statis beserta ID pesanan, nominal, tombol unduh, dan link WA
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

// Salin angka nominal tagihan ke clipboard agar mudah ditempel di aplikasi pembayaran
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

// Metode salin cadangan untuk browser lama yang belum mendukung navigator.clipboard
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

// Tutup modal pembayaran QRIS
function closeQrisModal() {
  $('qrisModal').classList.add('hidden');
}

// Dipanggil saat pelanggan mengeklik tombol <a id="qrisWaLink" href="https://wa.me/...">
// Tidak memanggil preventDefault() sehingga navigasi link berjalan alami tanpa terblokir popup blocker
function proceedAfterQris() {
  if (!pendingOrder || pendingOrder.sentToSheets) return;

  const waLink = $('qrisWaLink');
  if (waLink) {
    waLink.classList.add('pointer-events-none', 'opacity-60');
  }

  pendingOrder.sentToSheets = true;
  recordLastOrderTimestamp();
  sendOrderToSheets(pendingOrder, pendingOrder.cartSnapshot, pendingOrder.totalsSnapshot);

  setTimeout(() => {
    closeQrisModal();
    resetOrderStateAfterCheckout();
    if (waLink) {
      waLink.classList.remove('pointer-events-none', 'opacity-60');
    }
    showToast('Membuka WhatsApp... Jangan lupa lampirkan bukti QRIS ya!');
  }, 100);
}

// Tampilkan modal tombol cadangan ke WhatsApp jika pop-up otomatis diblokir browser HP
function showWaFallbackModal(orderId, waUrl) {
  const modal = $('waFallbackModal');
  if (!modal) return;
  $('waFallbackOrderId').textContent = orderId;
  $('waFallbackLink').href = waUrl;
  modal.classList.remove('hidden');
}

// Tutup modal fallback WhatsApp
function closeWaFallbackModal() {
  const modal = $('waFallbackModal');
  if (modal) modal.classList.add('hidden');
}


/* ===================== [09] FAQ, TOAST & INISIALISASI ===================== */
// Buka atau tutup jawaban pada daftar pertanyaan populer (FAQ)
function toggleFaq(id) {
  const answer = $(`faq-answer-${id}`);
  const icon = $(`faq-icon-${id}`);
  const isHidden = answer.classList.toggle('hidden');
  icon.classList.toggle('rotate-180', !isHidden);
}

// Tampilkan pesan notifikasi singkat (toast) di bagian bawah layar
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


// Jalankan pemuatan keranjang dan render awal katalog saat halaman selesai dimuat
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
