
/* =========================================
   LAN UMKM - APLIKASI UTAMA
========================================= */

const $ = id => document.getElementById(id);

const STORAGE_KEY = "lan_umkm_data_v2";
const ROLE_KEY = "lan_role";
const ADMIN_EMAILS = [
  "arunaradine@gmail.com",
  "dindaoktaviyana161009@gmail.com"
];

// Beberapa browser membatasi Web Storage saat halaman dibuka lewat file://.
// Aplikasi tetap berjalan; penyimpanan persisten dipakai jika diizinkan.
function readStorage(storageName, key) {
  try {
    return window[storageName].getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storageName, key, value) {
  try {
    window[storageName].setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeStorage(storageName, key) {
  try {
    window[storageName].removeItem(key);
  } catch {}
}

const DEFAULT_PRODUCTS = [
  {id:"1",name:"Aqua 600 ml",price:3000,stock:5,category:"Minuman",emoji:"💧"},
  {id:"2",name:"Indomie Goreng",price:3500,stock:50,category:"Makanan",emoji:"🍜"},
  {id:"3",name:"Susu Ultra Milk",price:6000,stock:25,category:"Minuman",emoji:"🧃"},
  {id:"4",name:"Roti Tawar",price:12000,stock:15,category:"Makanan",emoji:"🍞"},
  {id:"5",name:"Sabun Mandi",price:5000,stock:20,category:"Barang Lainnya",emoji:"🧼"},
  {id:"6",name:"Es Krim",price:4000,stock:18,category:"Makanan",emoji:"🍦"},
  {id:"7",name:"Telur per butir",price:2500,stock:60,category:"Makanan",emoji:"🥚"},
  {id:"8",name:"Beras 1 kg",price:15000,stock:30,category:"Makanan",emoji:"🍚"},
  {id:"9",name:"Minyak Goreng 1 Liter",price:18000,stock:20,category:"Barang Lainnya",emoji:"🫗"},
  {id:"10",name:"Gula 1 kg",price:16000,stock:22,category:"Barang Lainnya",emoji:"🧂"}
];

function defaultData() {
  return {
    products: DEFAULT_PRODUCTS.map(p => ({...p})),
    orders: [],
    settings: {
      storeName: "Toko Nana Yana",
      storeNote: "",
      cashier: "Admin",
      dark: false,
      background: "pastel-1",
      music: "drop-dead",
      musicMuted: true
    }
  };
}

function loadData() {
  try {
    const saved = readStorage("localStorage", STORAGE_KEY);
    if (!saved) return defaultData();

    const data = JSON.parse(saved);
    return {
      ...defaultData(),
      ...data,
      settings: {
        ...defaultData().settings,
        ...(data.settings || {})
      }
    };
  } catch {
    return defaultData();
  }
}

let appData = loadData();
let cart = {};
let currentRole = readStorage("sessionStorage", ROLE_KEY) ||
  new URLSearchParams(location.search).get("role") || "";
let currentOrderId = "";
let activeCategory = "Semua";
let qrScanner = null;

const MUSIC_TRACKS = {
  "drop-dead": "assets/music/drop-dead.mpeg",
  "stay": "assets/music/stay.mpeg",
  "birds-of-a-feather": "assets/music/birds-of-a-feather.mpeg"
};
const MUSIC_SESSION_KEY = "lan_music_playing";
const MUSIC_TIME_KEY = "lan_music_time";

function restoreMusicPosition(audio) {
  const restore = () => {
    const position = Number(readStorage("sessionStorage", MUSIC_TIME_KEY));
    if (position > 0 && Number.isFinite(audio.duration)) audio.currentTime = position % audio.duration;
  };
  if (audio.readyState) restore();
  else audio.addEventListener("loadedmetadata", restore, {once:true});
  if (!audio.dataset.timeTracking) {
    audio.dataset.timeTracking = "true";
    audio.addEventListener("timeupdate", () => {
      writeStorage("sessionStorage", MUSIC_TIME_KEY, String(audio.currentTime));
    });
  }
}

function startBackgroundMusic() {
  const audio = $("backgroundMusic");
  if (!audio || readStorage("sessionStorage", MUSIC_SESSION_KEY) === "false") return;
  const selected = appData.settings.music || "drop-dead";
  audio.src = MUSIC_TRACKS[selected] || MUSIC_TRACKS["drop-dead"];
  audio.volume = 0.32;
  writeStorage("sessionStorage", MUSIC_SESSION_KEY, "true");
  restoreMusicPosition(audio);
  audio.play().then(() => {
    writeStorage("sessionStorage", MUSIC_SESSION_KEY, "true");
  }).catch(() => {
    // Browser autoplay policy may require the user's first interaction.
  });
}

function saveData() {
  writeStorage("localStorage", STORAGE_KEY, JSON.stringify(appData));
}

function formatMoney(number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(number) || 0).replace(/\u00a0/g, " ");
}

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  })[char]);
}

function isDashboard() {
  return location.pathname.toLowerCase().endsWith("dashboard.html");
}

/* =========================================
   LOGIN
========================================= */

function initLogin() {
  const customerForm = $("customerLoginForm");
  const adminForm = $("adminLoginForm");

  if (!customerForm || !adminForm) return;

  const tabs = document.querySelectorAll(".role-tab");
  document.body.classList.toggle("dark", Boolean(appData.settings.dark));
  startBackgroundMusic();
  const slides = [...document.querySelectorAll(".login-slideshow .slide")];
  const dots = [...document.querySelectorAll(".slide-dots i")];
  if (slides.length > 1) {
    let activeSlide = 0;
    setInterval(() => {
      slides[activeSlide].classList.remove("active");
      dots[activeSlide]?.classList.remove("active");
      activeSlide = (activeSlide + 1) % slides.length;
      slides[activeSlide].classList.add("active");
      dots[activeSlide]?.classList.add("active");
    }, 10000);
  }

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");

      const admin = tab.dataset.role === "admin";

      customerForm.hidden = admin;
      adminForm.hidden = !admin;

      $("loginFeedback").textContent = "";
    });
  });

  if (new URLSearchParams(location.search).get("access") === "admin") {
    document.querySelector('[data-role="admin"]')?.click();
    $("loginFeedback").textContent = window.supabaseClient
      ? "Sesi Admin berakhir. Silakan login kembali."
      : "Login Admin memerlukan URL dan publishable key Supabase.";
  }

  customerForm.addEventListener("submit", event => {
    event.preventDefault();
    startBackgroundMusic();

    currentRole = "customer";
    writeStorage("sessionStorage", ROLE_KEY, currentRole);

    location.href = "dashboard.html?role=customer";
  });

  adminForm.addEventListener("submit", async event => {
    event.preventDefault();
    startBackgroundMusic();

    const email = $("adminEmail").value.trim();
    const password = $("adminPassword").value;
    const feedback = $("loginFeedback");

    if (!ADMIN_EMAILS.includes(email.toLowerCase())) {
      feedback.textContent = "Email ini tidak terdaftar sebagai Admin.";
      return;
    }

    if (!window.supabaseClient) {
      feedback.textContent =
        "Supabase belum dikonfigurasi. Periksa supabase-config.js.";
      return;
    }

    feedback.textContent = "Memeriksa akun admin...";

    try {
      const { data, error } =
        await window.supabaseClient.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      const { data: profile, error: profileError } =
        await window.supabaseClient
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();

      if (profileError) throw profileError;

      if (profile.role !== "admin") {
        await window.supabaseClient.auth.signOut();
        throw new Error("Akun bukan Admin.");
      }

      currentRole = "admin";
      sessionStorage.setItem("lan_role", "admin");

      location.href = "dashboard.html";

    } catch (error) {
      feedback.textContent =
        error.message || "Login gagal. Periksa akun dan password.";
    }
  });
}

/* =========================================
   WAKTU WIB
========================================= */

function updateClock() {
  const clock = $("liveClock");
  if (!clock) return;

  clock.textContent =
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(new Date()).replaceAll(".", ":") + " WIB";
}

/* =========================================
   PENGATURAN TEMA
========================================= */

function applySettings() {
  document.body.classList.toggle(
    "dark",
    Boolean(appData.settings.dark)
  );

  document.querySelectorAll("[data-theme]").forEach(button => {
    const active = button.dataset.theme === (appData.settings.dark ? "dark" : "light");
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  const backgrounds = {
    "pastel-1": "linear-gradient(135deg,#fff6ec 0%,#e9faff 52%,#eef1ff 100%)",
    "pastel-2": "linear-gradient(135deg,#e5f8ff 0%,#f4eaff 52%,#ffe9f0 100%)",
    "pastel-3": "linear-gradient(135deg,#f8e8f5 0%,#e5f3ff 52%,#fff3dd 100%)",
    "shop-1": "linear-gradient(135deg,#fff6ec 0%,#e9faff 52%,#eef1ff 100%)",
    "shop-2": "linear-gradient(135deg,#fff6ec 0%,#e9faff 52%,#eef1ff 100%)"
  };
  const shopHeaders = {
    "shop-1": "assets/toko-1.jpeg",
    "shop-2": "assets/toko-2.jpeg"
  };
  const background = backgrounds[appData.settings.background] || backgrounds["pastel-1"];
  const header = shopHeaders[appData.settings.background] || shopHeaders["shop-1"];
  document.documentElement.style.setProperty("--page-gradient", background);
  document.documentElement.style.setProperty("--header-image", `url("${header}")`);
  document.querySelectorAll("[data-background]").forEach(button => {
    const active = button.dataset.background === (appData.settings.background || "pastel-1");
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  if ($("headerStoreName")) {
    $("headerStoreName").textContent =
      appData.settings.storeName;
  }

  updateTodayTotal();
}

function updateTodayTotal() {
  if (!$("todayTotal")) return;
  if (currentRole !== "admin") {
    const selectedTotal = Object.entries(cart).reduce((sum, [id, quantity]) => {
      const product = appData.products.find(item => item.id === id);
      return sum + (product ? product.price * quantity : 0);
    }, 0);
    $("todayTotal").textContent = formatMoney(selectedTotal);
    const label = document.querySelector(".summary-label");
    if (label) label.textContent = "Total Belanja Dipilih";
    return;
  }
  const label = document.querySelector(".summary-label");
  if (label) label.textContent = "Total Transaksi Hari Ini";

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta"
  }).format(new Date());

  const total = appData.orders
    .filter(order => {
      if (order.status !== "PAID") return false;

      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta"
      }).format(new Date(order.paidAt || order.createdAt)) === today;
    })
    .reduce((sum, order) => sum + order.total, 0);

  $("todayTotal").textContent = formatMoney(total);
}

/* =========================================
   KATALOG PRODUK
========================================= */

function renderProducts() {
  const container = $("productList");
  if (!container) return;

  const keyword = ($("searchInput")?.value || "")
    .toLowerCase()
    .trim();

  const products = appData.products.filter(product => {
    const categoryMatch =
      activeCategory === "Semua" ||
      product.category === activeCategory;

    const searchMatch =
      product.name.toLowerCase().includes(keyword);

    return categoryMatch && searchMatch;
  });

  if (!products.length) {
    container.innerHTML =
      '<p class="empty-state">Barang tidak ditemukan.</p>';
    return;
  }

  container.innerHTML = products.map(product => `
    <article class="product-card">

      <div class="product-image">
        ${safeText(product.emoji)}
      </div>

      <div class="product-info">

        <strong>${safeText(product.name)}</strong>

        <span>${formatMoney(product.price)}</span>

        <small>
          Stok tersedia: ${product.stock}
        </small>

      </div>

      <button
        class="add-btn"
        data-add="${safeText(product.id)}"
        ${product.stock <= 0 ? "disabled" : ""}
        aria-label="Tambah ${safeText(product.name)}"
      >
        +
      </button>

    </article>
  `).join("");

  container.querySelectorAll("[data-add]").forEach(button => {
    button.addEventListener("click", () => {
      addToCart(button.dataset.add);
    });
  });
}

/* =========================================
   FILTER KATEGORI
========================================= */

function initCategories() {
  document.querySelectorAll("[data-category]").forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;

      document.querySelectorAll("[data-category]").forEach(item => {
        item.classList.toggle("active", item === button);
      });

      renderProducts();
    });
  });

  $("showAllBtn")?.addEventListener("click", () => {
    activeCategory = "Semua";

    document.querySelectorAll("[data-category]").forEach(item => {
      item.classList.toggle(
        "active",
        item.dataset.category === "Semua"
      );
    });

    $("searchInput").value = "";
    renderProducts();
  });

  $("searchInput")?.addEventListener("input", renderProducts);

  $("clearSearch")?.addEventListener("click", () => {
    $("searchInput").value = "";
    renderProducts();
  });
}

/* =========================================
   KERANJANG
========================================= */

function addToCart(id) {
  const product = appData.products.find(p => p.id === id);

  if (!product || product.stock <= 0) return;

  const quantity = cart[id] || 0;

  if (quantity >= product.stock) {
    alert("Stok barang tidak mencukupi.");
    return;
  }

  cart[id] = quantity + 1;

  renderCart();
}

function renderCart() {
  const container = $("cartItems");
  if (!container) return;

  const entries = Object.entries(cart)
    .filter(([, quantity]) => quantity > 0);

  let total = 0;
  let count = 0;

  entries.forEach(([id, quantity]) => {
    const product = appData.products.find(p => p.id === id);

    if (product) {
      total += product.price * quantity;
      count += quantity;
    }
  });

  if (!entries.length) {
    container.innerHTML =
      '<p class="empty-state">Keranjang masih kosong.</p>';
  } else {
    container.innerHTML = entries.map(([id, quantity]) => {
      const product = appData.products.find(p => p.id === id);

      if (!product) return "";

      return `
        <div class="cart-row">

          <div>
            <strong>${safeText(product.name)}</strong>
            <br>
            <span class="muted">
              ${formatMoney(product.price)} × ${quantity}
            </span>
          </div>

          <div class="qty-controls">

            <button data-dec="${id}">−</button>

            <b>${quantity}</b>

            <button data-inc="${id}">+</button>

          </div>

        </div>
      `;
    }).join("");
  }

  container.querySelectorAll("[data-dec]").forEach(button => {
    button.onclick = () => {
      const id = button.dataset.dec;

      cart[id]--;

      if (cart[id] <= 0) delete cart[id];

      renderCart();
    };
  });

  container.querySelectorAll("[data-inc]").forEach(button => {
    button.onclick = () => addToCart(button.dataset.inc);
  });

  $("cartTotal").textContent = formatMoney(total);
  $("cartCount").textContent = count + " barang dipilih";
  updateTodayTotal();
}

/* =========================================
   MEMBUAT TRANSAKSI
========================================= */

function createOrder() {
  const buyer = $("buyerName").value.trim();

  const entries = Object.entries(cart)
    .filter(([, quantity]) => quantity > 0);

  if (!entries.length) {
    alert("Keranjang masih kosong.");
    return;
  }

  if (!buyer) {
    alert("Silakan isi nama pembeli terlebih dahulu.");
    $("buyerName").focus();
    return;
  }

  const items = entries.map(([id, quantity]) => {
    const product = appData.products.find(p => p.id === id);

    return {
      productId: id,
      name: product.name,
      price: product.price,
      qty: quantity,
      subtotal: product.price * quantity
    };
  });

  for (const item of items) {
    const product = appData.products.find(
      p => p.id === item.productId
    );

    if (!product || product.stock < item.qty) {
      alert("Stok " + item.name + " tidak mencukupi.");
      return;
    }
  }

  const total = items.reduce(
    (sum, item) => sum + item.subtotal, 0
  );

  const paidInput = Number($("paidAmount").value) || 0;

  if (paidInput > 0 && paidInput < total) {
    alert("Uang pembayaran masih kurang.");
    return;
  }

  const dateCode = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta"
  }).format(new Date()).replaceAll("-", "");

  const order = {
    id: "LAN-" + dateCode + "-" +
      Math.random().toString(36).substring(2, 8).toUpperCase(),

    buyer,
    items,
    total,
    paid: paidInput || total,
    change: Math.max(0, (paidInput || total) - total),
    status: "PENDING",
    createdAt: new Date().toISOString()
  };

  appData.orders.push(order);
  saveData();

  currentOrderId = order.id;
  cart = {};

  renderCart();
  showPaymentQR(order);
}

/* =========================================
   QR TRANSAKSI
========================================= */

function showPaymentQR(order) {
  const qrContainer = $("qrCode");
  qrContainer.innerHTML = "";

  const qrData = JSON.stringify({
    app: "LAN UMKM",
    orderId: order.id,
    total: order.total
  });

  if (window.QRCode) {
    new QRCode(qrContainer, {
      text: qrData,
      width: 210,
      height: 210,
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrContainer.textContent = "QR tidak dapat dimuat.";
  }

  $("qrOrderId").textContent = order.id;
  $("qrAmount").textContent = formatMoney(order.total);

  $("paymentDialog").showModal();
}

/* =========================================
   KONFIRMASI PEMBAYARAN ADMIN
========================================= */

function confirmPayment(id) {
  const order = appData.orders.find(item => item.id === id);

  if (!order) {
    $("adminMessage").textContent =
      "ID transaksi tidak ditemukan.";
    return;
  }

  if (order.status === "PAID") {
    $("adminMessage").textContent =
      "Transaksi ini sudah LUNAS.";
    return;
  }

  for (const item of order.items) {
    const product = appData.products.find(
      p => p.id === item.productId
    );

    if (!product || product.stock < item.qty) {
      $("adminMessage").textContent =
        "Stok tidak mencukupi untuk transaksi ini.";
      return;
    }
  }

  order.items.forEach(item => {
    const product = appData.products.find(
      p => p.id === item.productId
    );

    product.stock -= item.qty;
  });

  order.status = "PAID";
  order.paidAt = new Date().toISOString();

  saveData();
  renderAll();

  renderReceipt(order);
  renderPendingOrders();

  if ($("adminDialog").open) $("adminDialog").close();
  $("receiptDialog").showModal();
}

/* =========================================
   STRUK DIGITAL
========================================= */

function renderReceipt(order) {
  const date = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date(order.paidAt || order.createdAt));

  $("receiptContent").innerHTML = `

    <h3>${safeText(appData.settings.storeName)}</h3>

    <p class="center">
      ${safeText(appData.settings.storeNote || "Struk Kasir Digital")}
    </p>

    <p class="center"><b>PEMBAYARAN LUNAS</b></p>

    <div class="receipt-rule"></div>

    <p>No: ${safeText(order.id)}</p>
    <p>Waktu: ${date} WIB</p>
    <p>Pembeli: ${safeText(order.buyer)}</p>
    <p>Kasir: ${safeText(appData.settings.cashier)}</p>

    <div class="receipt-rule"></div>

    ${order.items.map(item => `
      <p><b>${safeText(item.name)}</b></p>

      <div class="receipt-line">
        <span>${item.qty} × ${formatMoney(item.price)}</span>
        <span>${formatMoney(item.subtotal)}</span>
      </div>
    `).join("")}

    <div class="receipt-rule"></div>

    <div class="receipt-line">
      <b>TOTAL</b>
      <b>${formatMoney(order.total)}</b>
    </div>

    <div class="receipt-line">
      <span>Uang dibayar</span>
      <span>${formatMoney(order.paid)}</span>
    </div>

    <div class="receipt-line">
      <span>Kembalian</span>
      <span>${formatMoney(order.change)}</span>
    </div>

    <div class="receipt-rule"></div>

    <p class="center">
      Terima kasih telah berbelanja di sini
    </p>

    <p class="center">LAN UMKM</p>

  `;
}

/* =========================================
   STOK BARANG
========================================= */

function renderStock() {
  const container = $("stockList");
  if (!container) return;

  const lowStockCount = appData.products.filter(product => Number(product.stock) <= 5).length;
  const totalStock = appData.products.reduce((sum, product) => sum + (Number(product.stock) || 0), 0);
  const summary = $("stockSummary");
  if (summary) summary.innerHTML = `
    <div><strong>${appData.products.length}</strong><span>Detail Produk</span></div>
    <div><strong>${new Set(appData.products.map(product => product.category)).size}</strong><span>Jenis Produk</span></div>
    <div><strong>${totalStock}</strong><span>Total Semua Stok</span></div>
    <div class="${lowStockCount ? "low-stock" : ""}"><strong>${lowStockCount}</strong><span>Stok Menipis</span></div>`;

  container.innerHTML = appData.products.map(product => `
    <div class="stock-row">

      <div>
        <b>${safeText(product.emoji)} ${safeText(product.name)}</b>
        ${Number(product.stock) <= 5 ? '<small class="stock-warning">Stok tersisa sedikit</small>' : ""}
        <br>
        <span class="muted">
          ${formatMoney(product.price)} · Stok ${product.stock}
        </span>
      </div>

      <div class="stock-controls">

        <button data-stock="-1" data-id="${product.id}">−</button>

        <button data-stock="1" data-id="${product.id}">+</button>

        <button data-edit="${product.id}">✎</button>

        <button data-delete="${product.id}">×</button>

      </div>

    </div>
  `).join("");

  container.querySelectorAll("[data-stock]").forEach(button => {
    button.onclick = () => {
      const product = appData.products.find(
        p => p.id === button.dataset.id
      );

      product.stock = Math.max(
        0,
        product.stock + Number(button.dataset.stock)
      );

      saveData();
      renderAll();
    };
  });

  container.querySelectorAll("[data-edit]").forEach(button => {
    button.onclick = () => openProductForm(button.dataset.edit);
  });

  container.querySelectorAll("[data-delete]").forEach(button => {
    button.onclick = () => {
      if (!confirm("Hapus produk ini?")) return;

      const id = button.dataset.delete;

      appData.products = appData.products.filter(
        p => p.id !== id
      );

      delete cart[id];

      saveData();
      renderAll();
    };
  });
}

/* =========================================
   TAMBAH / EDIT PRODUK
========================================= */

function openProductForm(id = "") {
  const product = appData.products.find(p => p.id === id);

  $("productDialogTitle").textContent =
    product ? "Edit Produk" : "Tambah Produk";

  $("editProductId").value = product?.id || "";
  $("productName").value = product?.name || "";
  $("productCategory").value = product?.category || "Minuman";
  $("productPrice").value = product?.price ?? "";
  $("productStock").value = product?.stock ?? "";
  $("productEmoji").value = product?.emoji || "";

  $("productDialog").showModal();
}

function saveProduct(event) {
  event.preventDefault();

  const id = $("editProductId").value;

  const product = {
    id: id || "p" + Date.now(),
    name: $("productName").value.trim(),
    category: $("productCategory").value,
    price: Number($("productPrice").value),
    stock: Number($("productStock").value),
    emoji: $("productEmoji").value.trim() || "🛍️"
  };

  if (!product.name || product.price < 0 || product.stock < 0) {
    alert("Periksa kembali data produk.");
    return;
  }

  const index = appData.products.findIndex(p => p.id === id);

  if (index >= 0) {
    appData.products[index] = product;
  } else {
    appData.products.push(product);
  }

  saveData();

  $("productDialog").close();

  renderAll();
}

/* =========================================
   RIWAYAT TRANSAKSI
========================================= */

function renderHistory() {
  const container = $("historyList");
  if (!container) return;

  const orders = appData.orders
    .filter(order => order.status === "PAID")
    .slice()
    .reverse();

  if (!orders.length) {
    container.innerHTML =
      '<p class="empty-state">Belum ada transaksi lunas.</p>';
    return;
  }

  container.innerHTML = orders.map(order => `
    <div class="history-row">

      <div>
        <b>${safeText(order.buyer)}</b>
        <br>
        <span class="muted">${safeText(order.id)}</span>
      </div>

      <div class="center">
        <b>${formatMoney(order.total)}</b>
        <br>
        <span class="success-text">LUNAS</span>
      </div>

    </div>
  `).join("");
}

/* =========================================
   EKSPOR RIWAYAT CSV
========================================= */

function exportHistory() {
  const rows = [
    ["ID Transaksi", "Pembeli", "Total", "Status"],
    ...appData.orders
      .filter(order => order.status === "PAID")
      .map(order => [
        order.id,
        order.buyer,
        order.total,
        order.status
      ])
  ];

  const csv = rows.map(row =>
    row.map(value =>
      '"' + String(value).replaceAll('"', '""') + '"'
    ).join(",")
  ).join("\n");

  const blob = new Blob(["\ufeff" + csv], {
    type: "text/csv;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "riwayat-lan-umkm.csv";
  link.click();

  URL.revokeObjectURL(url);
}

/* =========================================
   NAVIGASI
========================================= */

function setPage(page) {
  const sections = {
    home: "homeSection",
    transaction: "transactionSection",
    stock: "stockSection",
    history: "historySection",
    scan: "scanSection",
    settings: "settingsSection"
  };

  Object.values(sections).forEach(id => {
    $(id)?.classList.add("hidden");
  });

  $(sections[page])?.classList.remove("hidden");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if (page === "transaction") renderCart();
  if (page === "scan") renderPendingOrders();
  if (page !== "scan") stopScanner();

  window.scrollTo({top: 0, behavior: "smooth"});
}

function renderPendingOrders() {
  const container = $("pendingOrders");
  if (!container) return;
  const pending = appData.orders.filter(order => order.status !== "PAID");
  container.innerHTML = pending.length ? pending.map(order => `
    <article class="pending-order"><div><b>${safeText(order.buyer || "Pelanggan")}</b>
    <small>${safeText(order.id)} · ${formatMoney(order.total)}</small></div>
    <button class="btn-small" data-pending-id="${safeText(order.id)}" type="button">Konfirmasi</button></article>`).join("") : '<p class="empty-state">Tidak ada pesanan menunggu.</p>';
  container.querySelectorAll("[data-pending-id]").forEach(button => button.onclick = () => {
    $("manualOrderId").value = button.dataset.pendingId;
    confirmPayment(button.dataset.pendingId);
  });
}

/* =========================================
   PEMINDAI QR ADMIN
========================================= */

async function startScanner() {
  if (!window.Html5Qrcode) {
    $("adminMessage").textContent =
      "Pemindai tidak tersedia. Masukkan ID transaksi manual.";
    return;
  }

  try {
    qrScanner = new Html5Qrcode("qrReader");

    await qrScanner.start(
      {facingMode: "environment"},
      {fps: 10, qrbox: {width: 220, height: 220}},
      decoded => {
        let id = decoded;

        try {
          id = JSON.parse(decoded).orderId || decoded;
        } catch {}

        $("manualOrderId").value = id;

        stopScanner();

        $("adminMessage").textContent =
          "QR berhasil dibaca. Silakan konfirmasi pembayaran.";
      },
      () => {}
    );

  } catch (error) {
    $("adminMessage").textContent =
      "Kamera tidak bisa dibuka. Periksa izin kamera atau masukkan ID manual.";
  }
}

async function lookupReceiptImage(file) {
  const result = $("receiptLookupResult");
  if (!file || !result) return;
  if (!window.Html5Qrcode) { result.textContent = "Pemindai gambar tidak tersedia."; return; }
  const reader = new Html5Qrcode("receiptLookupResult");
  let message = "QR tidak terbaca. Coba gunakan gambar yang lebih jelas.";
  try {
    const decoded = await reader.scanFile(file, true);
    let id = decoded;
    try { id = JSON.parse(decoded).orderId || decoded; } catch {}
    const order = appData.orders.find(item => item.id === id || decoded.includes(item.id));
    message = order
      ? `Pesanan ${order.id} · ${order.status === "PAID" ? "LUNAS" : "Menunggu konfirmasi"} · ${formatMoney(order.total)}`
      : `QR terbaca (${id}), tetapi pesanan tidak ditemukan pada perangkat ini.`;
  } catch {}
  finally { try { reader.clear(); } catch {} result.textContent = message; }
}

async function stopScanner() {
  if (!qrScanner) return;

  try {
    if (qrScanner.isScanning) {
      await qrScanner.stop();
    }

    qrScanner.clear();
  } catch {}

  qrScanner = null;
}

/* =========================================
   SEMUA TAMPILAN
========================================= */

function renderAll() {
  applySettings();
  renderProducts();
  renderCart();
  renderStock();
  renderHistory();
}

/* =========================================
   PENGATURAN
========================================= */

function initSettings() {
  if (!$("settingsSection")) return;

  if ($("settingStoreName")) {
    $("settingStoreName").value = appData.settings.storeName;
    $("settingStoreNote").value = appData.settings.storeNote;
    $("settingCashier").value = appData.settings.cashier;
  }

  document.querySelectorAll("[data-theme]").forEach(button => {
    button.onclick = () => {
      appData.settings.dark = button.dataset.theme === "dark";
      saveData();
      applySettings();
    };
  });

  document.querySelectorAll("[data-background]").forEach(button => {
    button.onclick = () => {
      appData.settings.background = button.dataset.background;
      saveData();
      applySettings();
    };
  });

  const music = $("backgroundMusic");
  const musicSelect = $("musicSelect");
  const musicToggle = $("musicToggle");
  const musicStatus = $("musicStatus");
  if (music && musicSelect && musicToggle) {
    musicSelect.value = MUSIC_TRACKS[appData.settings.music] ? appData.settings.music : "drop-dead";
    music.src = MUSIC_TRACKS[musicSelect.value];
    music.volume = 0.32;
    restoreMusicPosition(music);
    if (readStorage("sessionStorage", MUSIC_SESSION_KEY) === "true") {
      music.play().then(() => {
        musicToggle.textContent = "⏸ Jeda musik";
        musicStatus.textContent = "Musik diputar";
      }).catch(() => {
        musicStatus.textContent = "Tekan Putar musik jika audio tertahan browser";
      });
    }
    musicSelect.onchange = () => {
      appData.settings.music = musicSelect.value;
      music.src = MUSIC_TRACKS[musicSelect.value];
      saveData();
      if (!appData.settings.musicMuted) music.play().catch(() => {});
    };
    musicToggle.onclick = async () => {
      if (music.paused) {
        try {
          await music.play();
          appData.settings.musicMuted = false;
          writeStorage("sessionStorage", MUSIC_SESSION_KEY, "true");
          musicToggle.textContent = "⏸ Jeda musik";
          musicStatus.textContent = "Musik diputar";
        } catch {
          musicStatus.textContent = "Audio tidak dapat diputar di browser ini";
        }
      } else {
        music.pause();
        appData.settings.musicMuted = true;
        writeStorage("sessionStorage", MUSIC_SESSION_KEY, "false");
        musicToggle.textContent = "▶ Putar musik";
        musicStatus.textContent = "Musik dijeda";
      }
      saveData();
    };
  }

  $("settingsLogoutBtn")?.addEventListener("click", () => $("logoutBtn")?.click());
  document.querySelectorAll('.account-actions a[href="index.html"]').forEach(link => {
    link.addEventListener("click", () => removeStorage("sessionStorage", ROLE_KEY));
  });

  if ($("saveSettingsBtn")) $("saveSettingsBtn").onclick = () => {
    appData.settings.storeName =
      $("settingStoreName").value.trim() || "Toko Nana Yana";

    appData.settings.storeNote =
      $("settingStoreNote").value.trim();

    appData.settings.cashier =
      $("settingCashier").value.trim() || "Kasir";

    saveData();
    renderAll();

    alert("Pengaturan berhasil disimpan.");
  };

  if ($("resetDataBtn")) $("resetDataBtn").onclick = () => {
    if (!confirm("Kembalikan data demo ke awal?")) return;

    appData = defaultData();
    cart = {};

    saveData();
    initSettings();
    renderAll();
  };
}

/* =========================================
   DASHBOARD
========================================= */

async function initDashboard() {
  if (!currentRole) {
    location.href = "index.html";
    return;
  }

  if (currentRole === "admin") {
    if (!window.supabaseClient) {
      removeStorage("sessionStorage", ROLE_KEY);
      location.href = "index.html?access=admin";
      return;
    }

    try {
      const {data: {user}, error: authError} =
        await window.supabaseClient.auth.getUser();

      if (authError || !user || !ADMIN_EMAILS.includes(user.email?.toLowerCase())) {
        throw new Error("Sesi Admin tidak valid.");
      }

      const {data: profile, error: profileError} =
        await window.supabaseClient
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (profileError || profile?.role !== "admin") {
        throw new Error("Akun belum memiliki hak Admin.");
      }
    } catch {
      try {
        await window.supabaseClient.auth.signOut();
      } catch {}
      removeStorage("sessionStorage", ROLE_KEY);
      location.href = "index.html?access=admin";
      return;
    }

    document.querySelectorAll(".admin-only").forEach(element => {
      element.classList.remove("hidden");
    });
    document.querySelectorAll(".customer-only").forEach(element => element.classList.add("hidden"));

    $("roleLabel").textContent = "Admin";
  } else {
    document.querySelectorAll(".admin-only").forEach(element => {
      element.classList.add("hidden");
    });
    document.querySelectorAll(".customer-only").forEach(element => element.classList.remove("hidden"));

    $("roleLabel").textContent = "Pelanggan";
  }

  $("logoutBtn").onclick = async () => {
    if (currentRole === "admin" && window.supabaseClient) {
      await window.supabaseClient.auth.signOut();
    }

    removeStorage("sessionStorage", ROLE_KEY);
    location.href = "index.html";
  };

  initCategories();

  $("checkoutBtn").onclick = createOrder;

  $("emptyCartBtn").onclick = () => {
    cart = {};
    renderCart();
  };

  $("addProductBtn")?.addEventListener("click", () => {
    openProductForm();
  });

  $("productForm").addEventListener("submit", saveProduct);

  $("exportHistoryBtn").onclick = exportHistory;

  $("confirmPaymentBtn").onclick = () => {
    const id = $("manualOrderId").value.trim();
    if (id) confirmPayment(id);
  };

  $("startScannerBtn").onclick = startScanner;
  $("stopScannerBtn").onclick = stopScanner;
  $("refreshOrdersBtn").onclick = renderPendingOrders;
  $("addStockProductBtn").onclick = () => openProductForm();
  $("receiptImageInput").onchange = event => lookupReceiptImage(event.target.files?.[0]);

  $("adminDialog").addEventListener("close", stopScanner);

  $("printReceiptBtn").onclick = () => window.print();

  $("shareReceiptBtn").onclick = async () => {
    const text = $("receiptContent").innerText;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Struk LAN UMKM",
          text
        });
      } catch {}
    } else {
      await navigator.clipboard?.writeText(text);
      alert("Struk berhasil disalin.");
    }
  };

  $("copyOrderBtn").onclick = async () => {
    await navigator.clipboard?.writeText(currentOrderId);
    alert("ID transaksi berhasil disalin.");
  };

  document.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => {
      $(button.dataset.close).close();
    };
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.onclick = () => setPage(button.dataset.page);
  });

  initSettings();

  renderAll();
  renderPendingOrders();
  updateClock();

  setInterval(updateClock, 15000);
}

/* =========================================
   MENJALANKAN APLIKASI
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (isDashboard()) {
    initDashboard();
  } else {
    initLogin();
  }
});
