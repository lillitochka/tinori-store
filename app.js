const FALLBACK_PRODUCTS = [
  {
    id: "lamp",
    name: "Лампа Hello Kitty",
    category: "Нічники 💡",
    price: 450,
    stock: 1,
    unit: "",
    images: ["IMG_20261227_150125_585.jpg"],
    description: "Мила лампа у вигляді Hello Kitty, яка світиться різними кольорами: червоним, зеленим, синім, жовтим, бірюзовим, фіолетовим та білим. Вмикається за допомогою кнопки. Розмір: 11,5 × 19 см.",
    variants: []
  },
  {
    id: "hk-case",
    name: "Пенал Hello Kitty",
    category: "Пенали 👝",
    price: 180,
    stock: 1,
    unit: "",
    images: ["IMG_20261227_150125_189.jpg"],
    description: "Милий білий пенал із зображенням Hello Kitty та красивим червоним бантиком. Розмір: 18 × 11 × 4 см.",
    variants: []
  },
  {
    id: "ties",
    name: "Рожева гумка для волосся",
    category: "Інше 🛍️",
    price: 15,
    stock: 8,
    unit: "шт.",
    images: ["IMG_20261227_150125_281.jpg", "IMG_20261227_150125_667.jpg", "IMG_20261227_150125_709.jpg"],
    description: "Красива та еластична гумка для волосся, яка добре розтягується та зручно фіксує волосся.",
    variants: []
  },
  {
    id: "pusheen",
    name: "Пенал Pusheen",
    category: "Пенали 👝",
    price: 180,
    stock: 1,
    unit: "",
    images: ["IMG_20261227_150125_382.jpg"],
    description: "Милий сіренький пенал із зображенням котика Pusheen.",
    variants: []
  },
  {
    id: "leaper",
    name: "Силіконовий ліпер для телефону",
    category: "Для телефону 📱",
    price: 30,
    stock: 16,
    unit: "",
    images: ["IMG_20261227_150125_088.jpg"],
    description: "Компактний аксесуар для телефону з маленькими присосками. Розмір: 8,2 × 5,6 см. Кольори: рожевий та білий.",
    variants: [
      { id: null, name: "Рожевий", stock: 8 },
      { id: null, name: "Білий", stock: 8 }
    ]
  },
  {
    id: "cats",
    name: "Брелок-котик",
    category: "Брелки 🐱",
    price: 50,
    stock: 6,
    unit: "",
    images: ["IMG_20261227_150125_317.jpg"],
    description: "Милий брелок у вигляді котика з кулькою. Розмір: 8 см. Акція: 2 шт. — 70 грн замість 100 грн.",
    variants: [
      { id: null, name: "Рожевий", stock: 1 },
      { id: null, name: "Сірий", stock: 1 },
      { id: null, name: "Сіамський", stock: 1 },
      { id: null, name: "Рудий", stock: 1 },
      { id: null, name: "Чорно-білий", stock: 1 },
      { id: null, name: "Біло-рудо-коричневий", stock: 1 }
    ]
  },
  {
    id: "perfume",
    name: "Мініфлакон для парфумів",
    category: "Міні баночки 🧴",
    price: 35,
    stock: 5,
    unit: "",
    images: ["IMG_20261227_150125_356.jpg"],
    description: "Компактний флакончик, який зручно брати із собою. Об’єм: 5 мл. Розмір: 8 × 1,65 см.",
    variants: [
      { id: null, name: "Фіолетовий", stock: 1 },
      { id: null, name: "Рожевий", stock: 1 },
      { id: null, name: "Чорний", stock: 1 },
      { id: null, name: "Білий", stock: 1 },
      { id: null, name: "Світло-рожевий", stock: 1 }
    ]
  },
  {
    id: "patches",
    name: "Патчі для обличчя ⭐",
    category: "Інше 🛍️",
    price: 20,
    stock: 10,
    unit: "набір (2 шт.)",
    images: ["IMG_20261227_150711_199.jpg", "IMG_20261227_150129_051.jpg", "IMG_20261227_150128_471.jpg"],
    description: "Милі патчі у формі зірочок, які не лише прикрашають, а й допомагають доглядати за шкірою. Доступні в 10 різних кольорах. 2 шт. в одному наборі.",
    variants: [
      { id: null, name: "Зелений", stock: 1 },
      { id: null, name: "Прозорий", stock: 1 },
      { id: null, name: "Жовтий", stock: 1 },
      { id: null, name: "Різнокольоровий", stock: 1 },
      { id: null, name: "Рожевий", stock: 1 },
      { id: null, name: "Фіолетовий", stock: 1 },
      { id: null, name: "Бірюзовий", stock: 1 },
      { id: null, name: "Темно-рожевий", stock: 1 },
      { id: null, name: "Чорний", stock: 1 },
      { id: null, name: "Бежевий", stock: 1 }
    ]
  }
];

const CATEGORIES = [
  "Усі товари",
  "Нічники 💡",
  "Пенали 👝",
  "Для телефону 📱",
  "Брелки 🐱",
  "Міні баночки 🧴",
  "Інше 🛍️"
];

const DEFAULT_WORKER_URL = "https://tinori-api.villie803.workers.dev";
const API_BASE = (window.TINORI_API_URL || DEFAULT_WORKER_URL).replace(/\/+$/, "");
window.TINORI_API_URL = API_BASE;

const $ = (s) => document.querySelector(s);
const money = (n) => `${n} грн`;

let PRODUCTS = FALLBACK_PRODUCTS.slice();
let cart = JSON.parse(localStorage.getItem("tinori-cart") || "[]");
let activeCategory = "Усі товари";

const saveCart = () => localStorage.setItem("tinori-cart", JSON.stringify(cart));
const getProduct = (id) => PRODUCTS.find((p) => p.id === id);

function getVariantStock(product, variantIndex) {
  if (!product) return 0;
  if (Array.isArray(product.variants) && product.variants.length) {
    const v = product.variants[variantIndex];
    return v ? Number(v.stock || 0) : 0;
  }
  return Number(product.stock || 0);
}

function getCartTotals() {
  const subtotal = cart.reduce((sum, x) => {
    const p = getProduct(x.id);
    return sum + (p ? p.price * x.qty : 0);
  }, 0);
  const catQty = cart
    .filter((x) => x.id === "cats")
    .reduce((sum, x) => sum + x.qty, 0);
  const discount = Math.floor(catQty / 2) * 30;
  return { subtotal, discount, total: Math.max(0, subtotal - discount) };
}

function photo(src, alt, cls = "product-photo") {
  const safeSrc = src || "IMG_20261227_151504_630.jpg";
  return `<img class="${cls}" src="${safeSrc}" alt="${alt}" onerror="this.outerHTML='<div class=\\'product-photo placeholder\\'>Фото товару</div>'">`;
}

async function fetchProductsFromApi() {
  if (!API_BASE) return;
  try {
    const res = await fetch(`${API_BASE}/api/products`);
    const data = await res.json();
    if (!res.ok || !data.success || !Array.isArray(data.products)) return;

    PRODUCTS = data.products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: Number(p.price),
      stock: Number(p.stock),
      unit: p.unit || "",
      description: p.description || "",
      images: Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []),
      variants: Array.isArray(p.variants) ? p.variants : []
    }));

    cart = cart.filter((x) => Boolean(getProduct(x.id)));
    saveCart();
    renderCatalog();
    renderCart();
  } catch (_) {}
}

function renderCatalog() {
  const cats = $("#categories");
  const grid = $("#products");
  if (!cats || !grid) return;

  cats.innerHTML = CATEGORIES.map(
    (c) => `<button class="category-chip ${c === activeCategory ? "active" : ""}" data-category="${c}">${c}</button>`
  ).join("");

  cats.querySelectorAll("[data-category]").forEach((b) => {
    b.onclick = () => {
      activeCategory = b.dataset.category;
      renderCatalog();
    };
  });

  const visible = PRODUCTS.filter(
    (p) => p.stock > 0 && (activeCategory === "Усі товари" || p.category === activeCategory)
  );

  grid.innerHTML = visible
    .map(
      (p) => `<article class="product-card">
        ${photo(p.images[0], p.name)}
        <div class="product-info">
          <h3>${p.name}</h3>
          <p class="price">${money(p.price)}${p.unit ? " / " + p.unit : ""}</p>
          <button data-product="${p.id}">Переглянути товар</button>
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll("[data-product]").forEach((b) => {
    b.onclick = () => openProduct(b.dataset.product);
  });
}

function openProduct(id) {
  const p = getProduct(id);
  if (!p) return;
  const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;

  $("#product-content").innerHTML = `
    <div class="product-gallery">${p.images.map((src) => photo(src, p.name, "")).join("")}</div>
    <h2>${p.name}</h2>
    <p>${p.description}</p>
    ${hasVariants
      ? `<label class="form-field"><span>Варіант</span><select id="product-variant">${p.variants
          .map(
            (v, i) =>
              `<option value="${i}" ${Number(v.stock) <= 0 ? "disabled" : ""}>${v.name} — ${
                Number(v.stock) > 0 ? `залишок ${v.stock} шт.` : "немає в наявності"
              }</option>`
          )
          .join("")}</select></label>`
      : ""}
    <p class="price">${money(p.price)}${p.unit ? " / " + p.unit : ""}</p>
    <button class="primary-button full" id="product-add">Додати в кошик</button>
  `;

  $("#product-backdrop").hidden = false;
  $("#product-add").onclick = () => {
    const v = hasVariants ? Number($("#product-variant").value) : null;
    addToCart(id, v);
    $("#product-backdrop").hidden = true;
  };
}

function addToCart(id, variantIndex = null) {
  const p = getProduct(id);
  if (!p) return;
  const key = `${id}:${variantIndex}`;
  const found = cart.find((x) => x.key === key);
  const available = variantIndex === null ? Number(p.stock || 0) : getVariantStock(p, variantIndex);
  if (available <= 0 || (found?.qty || 0) >= available) {
    alert("Наразі більше немає доступної кількості.");
    return;
  }
  if (found) found.qty += 1;
  else {
    const variantObj = variantIndex !== null && p.variants?.[variantIndex] ? p.variants[variantIndex] : null;
    cart.push({
      key,
      id,
      variant: variantIndex,
      variant_id: variantObj?.id ?? null,
      variant_name: variantObj?.name ?? "",
      qty: 1
    });
  }
  saveCart();
  renderCart();
}

function renderCart() {
  const count = cart.reduce((a, x) => a + x.qty, 0);
  const { total } = getCartTotals();
  if ($("#cart-count")) $("#cart-count").textContent = count;
  if ($("#cart-total")) $("#cart-total").textContent = money(total);

  const host = $("#cart-items");
  if (!host) return;
  host.innerHTML = cart.length
    ? cart
        .map((x) => {
          const p = getProduct(x.id);
          if (!p) return "";
          const vName = x.variant_name || (x.variant !== null && p.variants?.[x.variant]?.name) || "";
          return `<div class="cart-row">
            ${photo(p.images[0], p.name, "cart-thumb")}
            <div>
              <strong>${p.name}</strong>
              <small>${vName ? vName + " · " : ""}${money(p.price)}${p.unit ? " / " + p.unit : ""}</small>
              <div class="qty-controls">
                <button data-dec="${x.key}">−</button>${x.qty}<button data-inc="${x.key}">+</button>
              </div>
            </div>
            <button data-remove="${x.key}" aria-label="Видалити">×</button>
          </div>`;
        })
        .join("")
    : '<div class="empty-state">Твій кошик поки порожній ♡</div>';

  host.querySelectorAll("[data-dec]").forEach((b) => (b.onclick = () => changeQty(b.dataset.dec, -1)));
  host.querySelectorAll("[data-inc]").forEach((b) => (b.onclick = () => changeQty(b.dataset.inc, 1)));
  host.querySelectorAll("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        cart = cart.filter((x) => x.key !== b.dataset.remove);
        saveCart();
        renderCart();
      })
  );
}

function changeQty(key, d) {
  const x = cart.find((a) => a.key === key);
  if (!x) return;
  const p = getProduct(x.id);
  if (!p) return;
  if (d > 0) {
    const max = x.variant === null ? Number(p.stock || 0) : getVariantStock(p, x.variant);
    if (x.qty >= max) {
      alert("Більше немає в наявності.");
      return;
    }
  }
  x.qty += d;
  if (x.qty <= 0) cart = cart.filter((a) => a.key !== key);
  saveCart();
  renderCart();
}

function openCart() {
  $("#cart-drawer")?.classList.add("open");
  $("#cart-drawer")?.setAttribute("aria-hidden", "false");
  if ($("#drawer-shade")) $("#drawer-shade").hidden = false;
}

function closeCart() {
  $("#cart-drawer")?.classList.remove("open");
  $("#cart-drawer")?.setAttribute("aria-hidden", "true");
  if ($("#drawer-shade")) $("#drawer-shade").hidden = true;
}

function openInfo(key) {
  const info = {
    delivery: `<h2>🚚 ДОСТАВКА</h2><p>Ми дбаємо, щоб твоє замовлення якомога швидше потрапило до тебе! 🩷</p><p>📦 Відправлення замовлень здійснюється по Україні — Новою поштою у відділення або поштомат.</p><p>🤎 Після підтвердження ми узгодимо з тобою деталі доставки та повідомимо її вартість.</p><p>🎀 Кожне замовлення ми дбайливо пакуємо та додаємо маленький подарунок — наліпку!</p>`,
    payment: `<h2>💳 ОПЛАТА</h2><p>Оплата замовлення здійснюється за реквізитами ФОП. 🩷</p><p>🤎 Після підтвердження ми надішлемо тобі необхідні платіжні реквізити.</p>`,
    about: `<h2>🐹 ПРО НАС</h2><p>Привіт! Ми — tinori ♡</p><p>Tinori — це магазин цікавих знахідок, милих дрібничок та різних речей 🎀</p>`,
    contacts: `<h2>💌 КОНТАКТИ</h2><p>Instagram: @tinori_store</p><p>Telegram: @tinori_store</p>`
  };
  $("#info-content").innerHTML = info[key] || "";
  $("#info-backdrop").hidden = false;
}

function openCheckout() {
  if (!cart.length) return;
  closeCart();
  const { subtotal, discount, total } = getCartTotals();
  const customerToken = sessionStorage.getItem("tinori-customer-token") || "";

  $("#checkout-content").innerHTML = `
    <h2>Оформлення замовлення</h2>
    <div class="checkout-items">${cart
      .map((x) => {
        const p = getProduct(x.id);
        if (!p) return "";
        return `<div class="checkout-item">${photo(p.images[0], p.name, "")}${p.name}<br>${x.qty} × ${money(p.price)}</div>`;
      })
      .join("")}</div>
    <p>Сума: ${money(subtotal)}</p>
    ${discount ? `<p>Знижка на брелоки: −${money(discount)}</p>` : ""}
    <p class="price">Разом: ${money(total)}</p>
    <label class="form-field"><span>Ім’я (необов’язково)</span><input id="buyer-name" placeholder="Твоє ім’я"></label>
    <p>Як з тобою зв’язатися?</p>
    <div class="button-row">
      <button class="secondary-button contact-choice" type="button" data-contact="Instagram">Instagram</button>
      <button class="secondary-button contact-choice" type="button" data-contact="Telegram">Telegram</button>
    </div>
    <label class="form-field"><span>Твій нік</span><input id="buyer-handle" placeholder="@username"></label>
    <label class="form-field"><span>Промокод (за наявності)</span><input id="promo" placeholder="Введи промокод"></label>
    ${customerToken ? `<label class="form-field"><input type="checkbox" id="use-free-shipping"> Використати безкоштовну доставку (3 насінинки)</label>` : ""}
    <p class="form-note">Після оформлення ми зв’яжемося з тобою для уточнення деталей доставки.</p>
    <button class="primary-button full" id="place-order">Підтвердити замовлення</button>
    <div id="checkout-message" class="form-note"></div>
  `;

  $("#checkout-backdrop").hidden = false;
  let method = "";

  document.querySelectorAll("[data-contact]").forEach((b) => {
    b.onclick = () => {
      method = b.dataset.contact;
      document.querySelectorAll("[data-contact]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
    };
  });

  $("#place-order").onclick = async () => {
    const handle = $("#buyer-handle").value.trim();
    const name = $("#buyer-name").value.trim();
    if (!method || !handle) {
      $("#checkout-message").textContent = "Обери спосіб зв’язку та введи свій нік.";
      return;
    }

    const payload = {
      name,
      contact_method: method,
      contact_handle: handle,
      promo_code: $("#promo").value.trim(),
      use_free_shipping: Boolean($("#use-free-shipping")?.checked),
      items: cart.map((x) => ({
        product_id: x.id,
        variant_id: x.variant_id ?? null,
        variant: x.variant_name || x.variant,
        quantity: x.qty
      }))
    };

    const headers = { "Content-Type": "application/json" };
    if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

    try {
      const r = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Не вдалося оформити замовлення");

      $("#checkout-content").innerHTML = `
        <h2>Дякуємо за замовлення! ♡</h2>
        <p>Ми скоро зв’яжемося з тобою! 💌</p>
        ${d.order?.is_test ? "<p>Тестове замовлення створено без номера.</p>" : d.order?.order_number ? `<p>Замовлення №${d.order.order_number}</p>` : ""}
      `;
      cart = [];
      saveCart();
      renderCart();
      await fetchProductsFromApi();
    } catch (e) {
      $("#checkout-message").textContent = e.message;
    }
  };
}

async function loadCustomerOrders(token) {
  const host = $("#account-screen");
  if (!host) return;
  const r = await fetch(`${API_BASE}/api/account/orders`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const d = await r.json();
  if (!r.ok) {
    sessionStorage.removeItem("tinori-customer-token");
    showAccountStep("buyer");
    return;
  }

  const seeds = Number(d.customer?.seeds || 0);
  const freeShippingReady = seeds >= 3;

  host.innerHTML = `
    <button class="back-link" id="account-logout"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h12"/></svg>Вийти</button>
    <h1>Мій кабінет</h1>
    <p>Насінинки лояльності: <strong>${seeds}</strong> ${freeShippingReady ? "(доступна безкоштовна доставка!)" : `(ще ${3 - seeds} до безкоштовної доставки)`}</p>
    <div id="customer-orders">
      ${
        d.orders.length
          ? d.orders
              .map(
                (o) => `<div class="cart-row">
                  <div>
                    <strong>${o.is_test ? "Тестове замовлення" : `Замовлення №${o.order_number || "—"}`}</strong>
                    <small>Статус: ${o.status} · Разом: ${o.total} грн</small>
                    ${o.status === "Нове" ? `<button class="secondary-button" data-cancel-order="${o.id}">Скасувати замовлення</button>` : ""}
                  </div>
                </div>`
              )
              .join("")
          : '<div class="empty-state">Замовлень поки немає ♡</div>'
      }
    </div>
  `;

  $("#account-logout").onclick = () => {
    sessionStorage.removeItem("tinori-customer-token");
    showAccountStep("home");
  };

  host.querySelectorAll("[data-cancel-order]").forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.cancelOrder;
      const cr = await fetch(`${API_BASE}/api/account/orders/${id}/cancel`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const cd = await cr.json();
      if (!cr.ok) return alert(cd.error || "Не вдалося скасувати замовлення.");
      await loadCustomerOrders(token);
      await fetchProductsFromApi();
    };
  });
}

function showAccountStep(step) {
  const host = $("#account-screen");
  if (!host) return;

  if (step === "home") {
    host.innerHTML = `<h1>Хто ти?</h1><p>Обери, до якого кабінету хочеш увійти.</p><div class="button-row"><button class="primary-button" id="buyer-choice">Я покупець</button><button class="secondary-button" id="admin-choice">Я адміністратор</button></div>`;
    bindAccount();
    return;
  }

  if (step === "buyer") {
    const saved = sessionStorage.getItem("tinori-customer-token");
    if (saved) {
      loadCustomerOrders(saved);
      return;
    }
    host.innerHTML = `
      <button class="back-link" id="account-back"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h12"/></svg>Назад</button>
      <h1>Вхід покупця</h1>
      <label class="form-field"><span>Особистий код</span><input id="buyer-code" placeholder="TN-XXXX-XXXX" autocomplete="one-time-code"></label>
      <button class="primary-button full" id="buyer-login">Увійти</button>
      <div id="account-message" class="form-note">Особистий код видає адміністратор магазину.</div>
    `;
    $("#account-back").onclick = () => showAccountStep("home");
    $("#buyer-login").onclick = async () => {
      const code = $("#buyer-code").value.trim();
      try {
        const r = await fetch(`${API_BASE}/api/account/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code })
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Помилка входу");
        sessionStorage.setItem("tinori-customer-token", d.token);
        await loadCustomerOrders(d.token);
      } catch (e) {
        $("#account-message").textContent = e.message;
      }
    };
    return;
  }

  if (step === "admin") {
    host.innerHTML = `
      <button class="back-link" id="account-back"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h12"/></svg>Назад</button>
      <h1>Вхід адміністратора</h1>
      <label class="form-field"><span>Пароль адміністратора</span><input type="password" id="admin-password"></label>
      <button class="primary-button full" id="admin-login">Увійти</button>
      <div id="account-message" class="form-note">Вхід через захищений сервер Cloudflare.</div>
    `;
    $("#account-back").onclick = () => showAccountStep("home");
    $("#admin-login").onclick = async () => {
      try {
        const r = await fetch(`${API_BASE}/api/admin/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: $("#admin-password").value })
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Помилка входу.");
        sessionStorage.setItem("tinori-admin-token", d.token);
        location.href = "admin.html";
      } catch (e) {
        $("#account-message").textContent = e.message || "Помилка входу.";
      }
    };
  }
}

function bindAccount() {
  $("#buyer-choice")?.addEventListener("click", () => showAccountStep("buyer"));
  $("#admin-choice")?.addEventListener("click", () => showAccountStep("admin"));
}

document.addEventListener("DOMContentLoaded", () => {
  renderCatalog();
  renderCart();
  bindAccount();
  fetchProductsFromApi();

  $("#cart-open")?.addEventListener("click", openCart);
  $("#cart-close")?.addEventListener("click", closeCart);
  $("#drawer-shade")?.addEventListener("click", closeCart);
  $("#checkout-open")?.addEventListener("click", openCheckout);
  document.querySelectorAll("[data-info]").forEach((b) => b.addEventListener("click", () => openInfo(b.dataset.info)));
  $("[data-close-checkout]")?.addEventListener("click", () => ($("#checkout-backdrop").hidden = true));
  $("[data-close-info]")?.addEventListener("click", () => ($("#info-backdrop").hidden = true));
  $("[data-close-product]")?.addEventListener("click", () => ($("#product-backdrop").hidden = true));
});
