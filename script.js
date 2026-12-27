
let products = [];

const API_URL = 'https://tinori-api.villie803.workers.dev';

let categories = ['Усі товари'];
let activeCategory = 'Усі товари';
let cart = JSON.parse(localStorage.getItem('tinori-cart') || '[]');

const $ = s => document.querySelector(s);
const money = n => `${n} грн`;
const save = () => localStorage.setItem('tinori-cart', JSON.stringify(cart));

async function loadProducts() {
  try {
    const response = await fetch(`${API_URL}/api/products`);
    if (!response.ok) throw new Error('Помилка API');

    const data = await response.json();
    if (!data.success) throw new Error('Не вдалося отримати товари');

    products = data.products.map(p => ({
      id: String(p.id),
      dbId: p.id,
      name: p.name,
      category: p.category,
      price: Number(p.price_uah),
      stock: Number(p.stock),
      images: p.images || [],
      description: p.description || '',
      variants: (p.variants || []).map(v => v.name),
      variantStock: (p.variants || []).map(v => Number(v.stock))
    }));

    categories = [
      'Усі товари',
      ...new Set(products.map(p => p.category).filter(Boolean))
    ];

    const availableIds = products.map(p => p.id);
    cart = cart.filter(item => availableIds.includes(String(item.id)));
    cart.forEach(item => item.id = String(item.id));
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
    ? `<img class="${cls}" src="./${src}" alt="${p.name}" onerror="this.style.display='none'">`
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
  const p = products.find(x => x.id === String(id));
  if (!p) return;

  $('#product-content').innerHTML = `
    <div class="gallery">
      ${p.images.map(src =>
        `<img src="./${src}" alt="${p.name}" onerror="this.style.display='none'">`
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
  const p = products.find(x => x.id === String(id));
  if (!p) return;

  const key = String(id) + ':' + variant;
  const found = cart.find(x => x.key === key);
  const available = variant === null ? p.stock : p.variantStock[variant];

  if (available <= 0 || (found?.qty || 0) >= available) {
    return alert('Наразі більше немає доступної кількості.');
  }

  if (found) found.qty++;
  else cart.push({ key, id: String(id), variant, qty: 1 });

  save();
  renderCart();
}

function renderCart() {
  const count = cart.reduce((a, x) => a + x.qty, 0);
  const total = cart.reduce((a, x) => {
    const p = products.find(p => p.id === String(x.id));
    return a + (p ? p.price * x.qty : 0);
  }, 0);

  $('#cart-count').textContent = count;
  $('#cart-total').textContent = money(total);

  $('#cart-items').innerHTML = cart.length
    ? cart.map(x => {
        const p = products.find(z => z.id === String(x.id));
        if (!p) return '';

        return `
          <div class="cart-row">
            <div class="cart-thumb">${photo(p, 'cart-photo')}</div>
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

  const p = products.find(a => a.id === String(x.id));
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
        const p = products.find(z => z.id === String(x.id));
        if (!p) return '';
        return `<div class="checkout-item">
          ${p.name}${x.variant !== null ? ' — ' + p.variants[x.variant] : ''}
          <br>${x.qty} × ${money(p.price)}
        </div>`;
      }).join('')}
    </div>

    <label class="form-field">
      <span>Ім’я</span>
      <input id="buyer-name" placeholder="Твоє ім’я" required>
    </label>

    <label class="form-field">
      <span>Номер телефону</span>
      <input id="buyer-phone" type="tel" placeholder="+380..." required>
    </label>

    <label class="form-field">
      <span>Місто</span>
      <input id="buyer-city" placeholder="Місто доставки">
    </label>

    <label class="form-field">
      <span>Відділення або поштомат Нової пошти</span>
      <input id="buyer-branch" placeholder="Номер відділення">
    </label>

    <label class="form-field">
      <span>Спосіб доставки</span>
      <select id="delivery-method">
        <option value="Нова пошта">Нова пошта</option>
      </select>
    </label>

    <label class="form-field">
      <span>Спосіб зв’язку</span>
      <select id="contact-method">
        <option value="Instagram">Instagram</option>
        <option value="Telegram">Telegram</option>
      </select>
    </label>

    <label class="form-field">
      <span>Нік у вибраному месенджері</span>
      <input id="buyer-handle" placeholder="@username">
    </label>

    <label class="form-field">
      <span>Коментар до замовлення</span>
      <textarea id="buyer-comment" placeholder="Побажання до замовлення"></textarea>
    </label>

    <p class="form-note">Після оформлення ми зв’яжемося з тобою для уточнення деталей.</p>
    <button class="primary-button full" id="place-order">Підтвердити замовлення</button>
  `;

  $('#checkout-backdrop').hidden = false;

  $('#place-order').onclick = async () => {
    const button = $('#place-order');
    const name = $('#buyer-name').value.trim();
    const phone = $('#buyer-phone').value.trim();
    const handle = $('#buyer-handle').value.trim();

    if (!name || !phone) {
      return alert('Вкажи ім’я та номер телефону.');
    }

    if (!/^\+?[0-9\s()-]{9,20}$/.test(phone)) {
      return alert('Перевір номер телефону.');
    }

    if (!handle) {
      return alert('Вкажи свій нік для зв’язку.');
    }

    const items = cart.map(x => {
      const p = products.find(z => z.id === String(x.id));

      return {
        product_id: p.dbId,
        quantity: x.qty,
        variant_name: x.variant !== null ? p.variants[x.variant] : ''
      };
    });

    const contactMethod = $('#contact-method').value;
    const comment = [
      $('#buyer-comment').value.trim(),
      `Зв’язок: ${contactMethod}`,
      `Нік: ${handle}`
    ].filter(Boolean).join('\n');

    const payload = {
      customer_name: name,
      customer_phone: phone,
      delivery_method: $('#delivery-method').value,
      delivery_city: $('#buyer-city').value.trim(),
      delivery_branch: $('#buyer-branch').value.trim(),
      payment_method: 'Узгоджується з магазином',
      comment,
      items
    };

    button.disabled = true;
    button.textContent = 'Надсилаємо...';

    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Не вдалося оформити замовлення');
      }

      const orderNumber = result.order?.order_number;

      cart = [];
      save();
      renderCart();

      $('#checkout-backdrop').hidden = true;

      alert(
        name.toLowerCase() === 'тест'
          ? 'Тестове замовлення успішно створено! Номер не присвоєно.'
          : `Дякуємо за замовлення! ♡\nНомер замовлення: ${orderNumber || 'уточнюється'}`
      );

      await loadProducts();

    } catch (error) {
      alert(error.message);
      button.disabled = false;
      button.textContent = 'Підтвердити замовлення';
    }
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
    <p class="form-note">Безпечний вхід і адмін-панель ще налаштовуються.</p>
  `;
};

loadProducts();
