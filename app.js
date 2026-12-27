const API_URL = 'https://tinori-api.villie803.workers.dev';

let products = [];
let categories = ['Усі товари'];
let activeCategory = 'Усі товари';
let cart = JSON.parse(localStorage.getItem('tinori-cart') || '[]');

const $ = selector => document.querySelector(selector);
const money = value => `${value} грн`;
const saveCart = () => localStorage.setItem('tinori-cart', JSON.stringify(cart));

function getProduct(id) {
  return products.find(p => String(p.id) === String(id));
}

async function loadProducts() {
  try {
    const response = await fetch(`${API_URL}/api/products`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || 'Не вдалося завантажити товари.');
    }

    products = data.products.map(p => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: Number(p.price_uah),
      stock: Number(p.stock),
      images: p.images || [],
      description: p.description || '',
      variants: (p.variants || []).map(v => ({
        name: v.name,
        stock: Number(v.stock)
      }))
    }));

    categories = [
      'Усі товари',
      ...new Set(products.map(p => p.category).filter(Boolean))
    ];

    cart = cart.filter(item => getProduct(item.id));
    saveCart();

    renderCatalog();
    renderCart();

  } catch (error) {
    console.error('TINORI:', error);
    if ($('#products')) {
      $('#products').innerHTML =
        '<p>Не вдалося завантажити товари. Спробуй оновити сторінку.</p>';
    }
  }
}

function photo(src, alt, cls = 'product-photo') {
  if (!src) {
    return '<div class="product-photo placeholder">Фото товару</div>';
  }

  return `<img class="${cls}" src="./${src}" alt="${alt}"
    onerror="this.style.display='none'">`;
}

function renderCatalog() {
  const categoryBox = $('#categories');
  const grid = $('#products');

  if (!categoryBox || !grid) return;

  categoryBox.innerHTML = categories.map(category => `
    <button class="category-chip ${category === activeCategory ? 'active' : ''}"
      data-category="${category}">
      ${category}
    </button>
  `).join('');

  categoryBox.querySelectorAll('[data-category]').forEach(button => {
    button.onclick = () => {
      activeCategory = button.dataset.category;
      renderCatalog();
    };
  });

  const visible = products.filter(p =>
    p.stock > 0 &&
    (activeCategory === 'Усі товари' || p.category === activeCategory)
  );

  grid.innerHTML = visible.map(p => `
    <article class="product-card">
      ${photo(p.images[0], p.name)}
      <div class="product-info">
        <h3>${p.name}</h3>
        <p class="price">${money(p.price)}</p>
        <button data-product="${p.id}">Переглянути товар</button>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('[data-product]').forEach(button => {
    button.onclick = () => openProduct(button.dataset.product);
  });
}

function openProduct(id) {
  const p = getProduct(id);
  if (!p) return;

  $('#product-content').innerHTML = `
    <div class="product-gallery">
      ${p.images.map(src => photo(src, p.name, '')).join('')}
    </div>

    <h2>${p.name}</h2>
    <p>${p.description}</p>

    ${p.variants.length ? `
      <label class="form-field">
        <span>Варіант</span>
        <select id="product-variant">
          ${p.variants.map((v, i) => `
            <option value="${i}" ${v.stock <= 0 ? 'disabled' : ''}>
              ${v.name} — ${v.stock} шт.
            </option>
          `).join('')}
        </select>
      </label>
    ` : ''}

    <p class="price">${money(p.price)}</p>
    <button class="primary-button full" id="product-add">
      Додати в кошик
    </button>
  `;

  $('#product-backdrop').hidden = false;

  $('#product-add').onclick = () => {
    const variant = $('#product-variant')
      ? Number($('#product-variant').value)
      : null;

    addToCart(id, variant);
    $('#product-backdrop').hidden = true;
  };
}

function addToCart(id, variant = null) {
  const p = getProduct(id);
  if (!p) return;

  const key = `${id}:${variant}`;
  const found = cart.find(item => item.key === key);

  const available = variant === null
    ? p.stock
    : p.variants[variant]?.stock;

  if (!available || (found?.qty || 0) >= available) {
    alert('Наразі більше немає доступної кількості.');
    return;
  }

  if (found) {
    found.qty++;
  } else {
    cart.push({ key, id, variant, qty: 1 });
  }

  saveCart();
  renderCart();
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);

  const total = cart.reduce((sum, item) => {
    const p = getProduct(item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  if ($('#cart-count')) $('#cart-count').textContent = count;
  if ($('#cart-total')) $('#cart-total').textContent = money(total);

  const host = $('#cart-items');
  if (!host) return;

  host.innerHTML = cart.length ? cart.map(item => {
    const p = getProduct(item.id);
    if (!p) return '';

    const variantName = item.variant !== null
      ? p.variants[item.variant]?.name + ' · '
      : '';

    return `
      <div class="cart-row">
        <div class="cart-thumb">
          ${photo(p.images[0], p.name, 'cart-photo')}
        </div>
        <div>
          <strong>${p.name}</strong>
          <small>${variantName}${money(p.price)}</small>
          <div class="qty-controls">
            <button data-dec="${item.key}">−</button>
            ${item.qty}
            <button data-inc="${item.key}">+</button>
          </div>
        </div>
        <button data-remove="${item.key}" aria-label="Видалити">×</button>
      </div>
    `;
  }).join('') : '<div class="empty-state">Твій кошик поки порожній ♡</div>';

  host.querySelectorAll('[data-dec]').forEach(button => {
    button.onclick = () => changeQty(button.dataset.dec, -1);
  });

  host.querySelectorAll('[data-inc]').forEach(button => {
    button.onclick = () => changeQty(button.dataset.inc, 1);
  });

  host.querySelectorAll('[data-remove]').forEach(button => {
    button.onclick = () => {
      cart = cart.filter(item => item.key !== button.dataset.remove);
      saveCart();
      renderCart();
    };
  });
}

function changeQty(key, difference) {
  const item = cart.find(x => x.key === key);
  if (!item) return;

  const p = getProduct(item.id);
  if (!p) return;

  const available = item.variant === null
    ? p.stock
    : p.variants[item.variant]?.stock;

  if (difference > 0 && item.qty >= available) {
    alert('Більше немає в наявності.');
    return;
  }

  item.qty += difference;

  if (item.qty <= 0) {
    cart = cart.filter(x => x.key !== key);
  }

  saveCart();
  renderCart();
}

function openCart() {
  $('#cart-drawer')?.classList.add('open');
  $('#cart-drawer')?.setAttribute('aria-hidden', 'false');
  if ($('#drawer-shade')) $('#drawer-shade').hidden = false;
}

function closeCart() {
  $('#cart-drawer')?.classList.remove('open');
  $('#cart-drawer')?.setAttribute('aria-hidden', 'true');
  if ($('#drawer-shade')) $('#drawer-shade').hidden = true;
}

function openInfo(key) {
  const info = {
    delivery: `
      <h2>🚚 ДОСТАВКА</h2>
      <p>Відправлення замовлень здійснюється по Україні Новою поштою.</p>
      <p>Після підтвердження ми узгодимо деталі доставки.</p>
    `,
    payment: `
      <h2>💳 ОПЛАТА</h2>
      <p>Спосіб оплати узгоджується з магазином після підтвердження замовлення.</p>
    `,
    about: `
      <h2>🐹 ПРО НАС</h2>
      <p>Привіт! Ми — TINORI ♡</p>
      <p>Магазин цікавих знахідок, милих дрібничок та різних речей.</p>
    `,
    contacts: `
      <h2>💌 КОНТАКТИ</h2>
      <p>Instagram: @tinori_store</p>
      <p>Telegram: @tinori_store</p>
    `
  };

  $('#info-content').innerHTML = info[key] || '';
  $('#info-backdrop').hidden = false;
}

function openCheckout() {
  if (!cart.length) return;

  closeCart();

  const total = cart.reduce((sum, item) => {
    const p = getProduct(item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  $('#checkout-content').innerHTML = `
    <h2>Оформлення замовлення</h2>

    <div class="checkout-items">
      ${cart.map(item => {
        const p = getProduct(item.id);
        if (!p) return '';

        const variant = item.variant !== null
          ? ' — ' + p.variants[item.variant].name
          : '';

        return `
          <div class="checkout-item">
            ${p.name}${variant}<br>
            ${item.qty} × ${money(p.price)}
          </div>
        `;
      }).join('')}
    </div>

    <p class="price">Разом: ${money(total)}</p>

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
      <span>Спосіб зв’язку</span>
      <select id="contact-method">
        <option value="Instagram">Instagram</option>
        <option value="Telegram">Telegram</option>
      </select>
    </label>

    <label class="form-field">
      <span>Нік у вибраному месенджері</span>
      <input id="buyer-handle" placeholder="@username" required>
    </label>

    <label class="form-field">
      <span>Коментар до замовлення</span>
      <textarea id="buyer-comment" placeholder="Побажання до замовлення"></textarea>
    </label>

    <p class="form-note">
      Після оформлення ми зв’яжемося з тобою для уточнення деталей.
    </p>

    <button class="primary-button full" id="place-order">
      Підтвердити замовлення
    </button>

    <div id="checkout-message" class="form-note"></div>
  `;

  $('#checkout-backdrop').hidden = false;

  $('#place-order').onclick = async () => {
    const button = $('#place-order');
    const message = $('#checkout-message');

    const name = $('#buyer-name').value.trim();
    const phone = $('#buyer-phone').value.trim();
    const handle = $('#buyer-handle').value.trim();

    if (!name || !phone || !handle) {
      message.textContent = 'Заповни ім’я, телефон та нік для зв’язку.';
      return;
    }

    if (!/^\+?[0-9\s()-]{9,20}$/.test(phone)) {
      message.textContent = 'Перевір номер телефону.';
      return;
    }

    const items = cart.map(item => {
      const p = getProduct(item.id);

      return {
        product_id: Number(p.id),
        quantity: item.qty,
        variant_name: item.variant !== null
          ? p.variants[item.variant].name
          : ''
      };
    });

    if (items.some(item => !Number.isInteger(item.product_id))) {
      message.textContent = 'Помилка ID товару. Онови сторінку та спробуй ще раз.';
      return;
    }

    const contactMethod = $('#contact-method').value;

    const comment = [
      $('#buyer-comment').value.trim(),
      `Зв’язок: ${contactMethod}`,
      `Нік: ${handle}`
    ].filter(Boolean).join('\n');

    const payload = {
      customer_name: name,
      customer_phone: phone,
      delivery_method: 'Нова пошта',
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
        throw new Error(result.error || 'Не вдалося оформити замовлення.');
      }

      const orderNumber =
        result.order?.order_number ?? result.order_number;

      cart = [];
      saveCart();
      renderCart();

      $('#checkout-content').innerHTML = `
        <h2>Дякуємо за замовлення! ♡</h2>
        <p>Ми скоро зв’яжемося з тобою! 💌</p>
        ${orderNumber ? `<p>Замовлення №${orderNumber}</p>` : ''}
      `;

      await loadProducts();

    } catch (error) {
      message.textContent = error.message;
      button.disabled = false;
      button.textContent = 'Підтвердити замовлення';
    }
  };
}

document.addEventListener('DOMContentLoaded', () => {
  renderCart();

  $('#cart-open')?.addEventListener('click', openCart);
  $('#cart-close')?.addEventListener('click', closeCart);
  $('#drawer-shade')?.addEventListener('click', closeCart);

  $('#checkout-open')?.addEventListener('click', openCheckout);

  document.querySelectorAll('[data-info]').forEach(button => {
    button.addEventListener('click', () => openInfo(button.dataset.info));
  });

  document.querySelector('[data-close-checkout]')?.addEventListener('click', () => {
    $('#checkout-backdrop').hidden = true;
  });

  document.querySelector('[data-close-info]')?.addEventListener('click', () => {
    $('#info-backdrop').hidden = true;
  });

  document.querySelector('[data-close-product]')?.addEventListener('click', () => {
    $('#product-backdrop').hidden = true;
  });

  loadProducts();
});
