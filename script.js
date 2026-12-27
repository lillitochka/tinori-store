
let products = [];

const API_URL = 'https://tinori-api.villie803.workers.dev';

const categories = [
  'Усі товари',
  'Нічники 💡',
  'Пенали 👝',
  'Для телефону 📱',
  'Брелки 🐱',
  'Міні баночки 🧴',
  'Інше 🛍️'
];

let activeCategory = 'Усі товари';
let cart = JSON.parse(localStorage.getItem('tinori-cart') || '[]');

const $ = s => document.querySelector(s);
const money = n => `${n} грн`;
const save = () => localStorage.setItem('tinori-cart', JSON.stringify(cart));

const productIds = {
  'Лампа Hello Kitty': 'lamp',
  'Пенал Hello Kitty': 'hk-case',
  'Пенал Pusheen': 'pusheen',
  'Рожева гумка для волосся': 'ties',
  'Силіконовий ліпер для телефону': 'leaper',
  'Брелок-котик': 'cats',
  'Мініфлакон для парфумів': 'perfume',
  'Патчі для обличчя ⭐': 'patches'
};

async function loadProducts() {
  try {
    const response = await fetch(`${API_URL}/api/products`);
    if (!response.ok) throw new Error('Помилка API');

    const data = await response.json();
    if (!data.success) throw new Error('Не вдалося отримати товари');

    products = data.products.map(p => ({
      id: productIds[p.name] || String(p.id),
      name: p.name,
      category: p.category,
      price: p.price_uah,
      stock: p.stock,
      images: p.images || [],
      description: p.description || '',
      variants: (p.variants || []).map(v => v.name),
      variantStock: (p.variants || []).map(v => v.stock)
    }));

    const availableIds = products.map(p => p.id);
    cart = cart.filter(item => availableIds.includes(item.id));
    save();

    renderCategories();
    renderProducts();
    renderCart();

  } catch (error) {
    console.error('TINORI API:', error);
    $('#products').innerHTML =
      '<p>Не вдалося завантажити товари. Спробуй оновити сторінку.</p>';
  }
}

function photo(p, cls = 'product-photo') {
  const src = p.images?.[0];
  return src
    ? `<img class="${cls}" src="assets/products/${src}" alt="${p.name}" onerror="this.outerHTML='<div class=\\'product-photo placeholder\\'>Фото товару</div>'">`
    : `<div class="${cls} placeholder">Фото товару</div>`;
}

function renderCategories() {
  $('#categories').innerHTML = categories.map(c =>
    `<button class="category-chip ${c === activeCategory ? 'active' : ''}" data-category="${c}">${c}</button>`
  ).join('');

  document.querySelectorAll('[data-category]').forEach(b => {
    b.onclick = () => {
      activeCategory = b.dataset.category;
      renderCategories();
      renderProducts();
    };
  });
}

function renderProducts() {
  const list = products.filter(p =>
    p.stock > 0 &&
    (activeCategory === 'Усі товари' || p.category === activeCategory)
  );

  $('#products').innerHTML = list.map(p =>
    `<article class="product-card">
      ${photo(p)}
      <div class="product-info">
        <h3>${p.name}</h3>
        <p class="price">${money(p.price)}</p>
        <button data-detail="${p.id}">Детальніше</button>
      </div>
    </article>`
  ).join('');

  document.querySelectorAll('[data-detail]').forEach(b => {
    b.onclick = () => showProduct(b.dataset.detail);
  });
}

function showProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  $('#product-content').innerHTML = `
    <div class="gallery">
      ${p.images.map(src =>
        `<img src="assets/products/${src}" alt="${p.name}" onerror="this.style.display='none'">`
      ).join('')}
    </div>
    <h2>${p.name}</h2>
    <p>${p.description}</p>
    ${p.variants.length ? `
      <label class="form-field">
        <span>Варіант</span>
        <select id="variant">
          ${p.variants.map((v, i) =>
            `<option value="${i}" ${p.variantStock[i] <= 0 ? 'disabled' : ''}>${v} — ${p.variantStock[i]} шт.</option>`
          ).join('')}
        </select>
      </label>` : ''}
    <p class="price">${money(p.price)}</p>
    <button class="primary-button full" id="add-product">Додати в кошик</button>
  `;

  $('#product-backdrop').hidden = false;

  $('#add-product').onclick = () => {
    const v = $('#variant') ? Number($('#variant').value) : null;
    addToCart(id, v);
    $('#product-backdrop').hidden = true;
  };
}

function addToCart(id, variant = null) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  const key = id + ':' + variant;
  const found = cart.find(x => x.key === key);
  const available = variant === null ? p.stock : p.variantStock[variant];

  if (available <= 0 || (found?.qty || 0) >= available) {
    return alert('Наразі більше немає доступної кількості.');
  }

  if (found) found.qty++;
  else cart.push({ key, id, variant, qty: 1 });

  save();
  renderCart();
}

function renderCart() {
  const count = cart.reduce((a, x) => a + x.qty, 0);
  const total = cart.reduce((a, x) => {
    const p = products.find(p => p.id === x.id);
    return a + (p ? p.price * x.qty : 0);
  }, 0);

  $('#cart-count').textContent = count;
  $('#cart-total').textContent = money(total);

  $('#cart-items').innerHTML = cart.length
    ? cart.map(x => {
        const p = products.find(z => z.id === x.id);
        if (!p) return '';

        return `
          <div class="cart-row">
            <div class="cart-thumb"></div>
            <div>
              <strong>${p.name}</strong>
              <small>${x.variant !== null ? p.variants[x.variant] + ' · ' : ''}${money(p.price)}</small>
              <div class="qty-controls">
                <button data-dec="${x.key}">−</button>
                ${x.qty}
                <button data-inc="${x.key}">+</button>
              </div>
            </div>
            <button data-remove="${x.key}" aria-label="Видалити">×</button>
          </div>`;
      }).join('')
    : '<div class="empty-state">Твій кошик поки порожній ♡</div>';

  document.querySelectorAll('[data-dec]').forEach(b =>
    b.onclick = () => changeQty(b.dataset.dec, -1)
  );

  document.querySelectorAll('[data-inc]').forEach(b =>
    b.onclick = () => changeQty(b.dataset.inc, 1)
  );

  document.querySelectorAll('[data-remove]').forEach(b =>
    b.onclick = () => {
      cart = cart.filter(x => x.key !== b.dataset.remove);
      save();
      renderCart();
    }
  );
}

function changeQty(key, d) {
  const x = cart.find(a => a.key === key);
  if (!x) return;

  const p = products.find(a => a.id === x.id);
  if (!p) return;

  if (d > 0) {
    const max = x.variant === null ? p.stock : p.variantStock[x.variant];
    if (x.qty >= max) return alert('Більше немає в наявності.');
  }

  x.qty += d;
  if (x.qty <= 0) cart = cart.filter(a => a.key !== key);

  save();
  renderCart();
}

function openCart() {
  $('#cart-drawer').classList.add('open');
  $('#cart-drawer').setAttribute('aria-hidden', 'false');
}

function closeCart() {
  $('#cart-drawer').classList.remove('open');
  $('#cart-drawer').setAttribute('aria-hidden', 'true');
}

const info = {
  delivery: `<h2>🚚 ДОСТАВКА</h2><p>Ми дбаємо, щоб твоє замовлення якомога швидше потрапило до тебе! 🩷</p><p>📦 Відправлення замовлень здійснюється по Україні — Новою поштою у відділення або поштомат.</p><p>🤎 Після підтвердження ми узгодимо з тобою деталі доставки та повідомимо її вартість.</p><p>🎀 Кожне замовлення ми дбайливо пакуємо та додаємо маленький подарунок — наліпку!</p><p>Зверни увагу: вартість доставки оплачує покупець ♡</p>`,
  payment: `<h2>💳 ОПЛАТА</h2><p>Оплата замовлення здійснюється за реквізитами ФОП. 🩷</p><p>🤎 Після підтвердження ми надішлемо тобі необхідні платіжні реквізити.</p><p>📦 Після надходження оплати твоє замовлення буде підготовлене до відправлення.</p>`,
  about: `<h2>🐹 ПРО НАС</h2><p>Привіт! Ми — tinori ♡</p><p>Tinori — це магазин цікавих знахідок, милих дрібничок та різних речей 🎀</p>`,
  contacts: `<h2>💌 КОНТАКТИ</h2><p>Instagram: @tinori_store</p><p>Telegram: @tinori_store</p>`
};

document.querySelectorAll('[data-modal]').forEach(b =>
  b.onclick = () => {
    $('#modal-content').innerHTML = info[b.dataset.modal];
    $('#modal-backdrop').hidden = false;
  }
);

$('.modal-close').onclick = () => $('#modal-backdrop').hidden = true;
$('#cart-open').onclick = openCart;
$('#cart-close').onclick = closeCart;
$('#drawer-shade').onclick = closeCart;

$('#checkout-open').onclick = () => {
  if (!cart.length) return;

  closeCart();

  $('#checkout-content').innerHTML = `
    <h2>Оформлення замовлення</h2>
    <div class="checkout-items">
      ${cart.map(x => {
        const p = products.find(z => z.id === x.id);
        if (!p) return '';
        return `<div class="checkout-item">
          <div class="cart-thumb"></div>
          ${p.name}<br>${x.qty} × ${money(p.price)}
        </div>`;
      }).join('')}
    </div>
    <label class="form-field">
      <span>Ім’я (необов’язково)</span>
      <input id="buyer-name" placeholder="Твоє ім’я">
    </label>
    <p>Як з тобою зв’язатися?</p>
    <div class="button-row">
      <button class="secondary-button" data-contact="Instagram">Instagram</button>
      <button class="secondary-button" data-contact="Telegram">Telegram</button>
    </div>
    <label class="form-field">
      <span>Твій нік</span>
      <input id="buyer-handle" placeholder="@username">
    </label>
    <label class="form-field">
      <span>Промокод (за наявності)</span>
      <input id="promo" placeholder="Введи промокод">
    </label>
    <p class="form-note">Після оформлення ми зв’яжемося з тобою для уточнення деталей доставки.</p>
    <button class="primary-button full" id="place-order">Підтвердити замовлення</button>
  `;

  $('#checkout-backdrop').hidden = false;

  let method = '';

  document.querySelectorAll('[data-contact]').forEach(b => {
    b.onclick = () => {
      method = b.dataset.contact;
      document.querySelectorAll('[data-contact]').forEach(x =>
        x.className = 'secondary-button'
      );
      b.className = 'primary-button';
    };
  });

  $('#place-order').onclick = () => {
    if (!method || !$('#buyer-handle').value.trim()) {
      return alert('Обери спосіб зв’язку та введи свій нік.');
    }

    alert(
      'Дякуємо за замовлення! ♡\nМи скоро зв’яжемося з тобою! 💌\n\nЦе демонстраційна версія: оформлення ще не надсилає реальне замовлення.'
    );
  };
};

$('#account-open').onclick = () => {
  $('#account-backdrop').hidden = false;
};

document.querySelector('[data-close-product]').onclick = () =>
  $('#product-backdrop').hidden = true;

document.querySelector('[data-close-account]').onclick = () =>
  $('#account-backdrop').hidden = true;

document.querySelector('[data-close-checkout]').onclick = () =>
  $('#checkout-backdrop').hidden = true;

$('#buyer-choice').onclick = () => {
  $('#account-content').innerHTML = `
    <h2>Я покупець</h2>
    <p>Введи персональний код, який надішов магазин.</p>
    <label class="form-field">
      <span>Код доступу</span>
      <input placeholder="Твій код">
    </label>
    <p class="form-note">Особистий кабінет буде підключено після налаштування серверної частини.</p>
  `;
};

$('#admin-choice').onclick = () => {
  $('#account-content').innerHTML = `
    <h2>Вхід адміністратора</h2>
    <label class="form-field">
      <span>Пароль</span>
      <input type="password" placeholder="Пароль адміністратора">
    </label>
    <p class="form-note">Безпечний вхід і адмін-панель потребують серверної авторизації Cloudflare.</p>
    <p>У цій демоверсії вхід вимкнений.</p>
  `;
};

loadProducts();
