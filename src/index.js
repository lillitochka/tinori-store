const ALLOWED_STATUSES = [
  "Нове",
  "Підтверджено",
  "Готується до відправлення",
  "Відправлено",
  "Завершено",
  "Скасовано"
];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Content-Type": "application/json; charset=utf-8"
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS
  });
}

function getBearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateAccessCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let code = "TN-";
  for (let i = 0; i < bytes.length; i++) {
    code += chars[bytes[i] % chars.length];
    if (i === 3) code += "-";
  }
  return code;
}

function generateSessionToken(prefix) {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${hex}`;
}

function parseImages(product) {
  try {
    const parsed = JSON.parse(product.images_json || "[]");
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch (_) {}
  return product.image ? [product.image] : [];
}

function calcCatsDiscount(itemsWithPrices) {
  const catQty = itemsWithPrices
    .filter((i) => i.product_id === "cats")
    .reduce((sum, i) => sum + i.quantity, 0);
  // 1 шт. = 50 грн, 2 шт. = 70 грн (скидка 30 грн за пару)
  return Math.floor(catQty / 2) * 30;
}

async function sendTelegramOrder(env, order, items, promoDiscount, freeShippingUsed) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;

  const lines = items.map(
    (it) =>
      `• ${it.product_name}${it.variant ? ` (${it.variant})` : ""} — ${it.quantity} × ${it.unit_price} грн`
  );

  const header = order.is_test
    ? "🧪 *ТЕСТОВЕ ЗАМОВЛЕННЯ TINORI* (без номера)"
    : `🛍️ *Нове замовлення TINORI №${order.order_number}*`;

  const text = [
    header,
    `Статус: ${order.status}`,
    order.buyer_name ? `Ім’я: ${order.buyer_name}` : null,
    `Зв’язок: ${order.contact_method} — ${order.contact_handle}`,
    "",
    ...lines,
    promoDiscount > 0 ? `Промокод (${order.promo_code}): −${promoDiscount} грн` : null,
    freeShippingUsed ? "Лояльність: безкоштовна доставка (списано 3 насінинки)" : null,
    `Разом: *${order.total} грн*`
  ]
    .filter((line) => line !== null)
    .join("\n");

  try {
    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        parse_mode: "Markdown"
      })
    });
  } catch (e) {
    console.error("Telegram send error:", e);
  }
}

async function requireAdmin(request, env) {
  const token = getBearerToken(request);
  if (!token) return false;
  const secret = env.TOKEN_SECRET || "";
  const tokenHash = await sha256Hex(`${secret}:admin:${token}`);
  const row = await env.DB.prepare(
    `SELECT token_hash FROM admin_sessions
     WHERE token_hash = ? AND datetime(expires_at) > datetime('now')`
  )
    .bind(tokenHash)
    .first();
  return Boolean(row);
}

async function requireCustomer(request, env) {
  const token = getBearerToken(request);
  if (!token) return null;
  const secret = env.TOKEN_SECRET || "";
  const tokenHash = await sha256Hex(`${secret}:customer:${token}`);
  const row = await env.DB.prepare(
    `SELECT cs.customer_id, c.id, c.name, c.contact_method, c.contact_handle, c.seeds
     FROM customer_sessions cs
     JOIN customers c ON c.id = cs.customer_id
     WHERE cs.token_hash = ? AND datetime(cs.expires_at) > datetime('now')`
  )
    .bind(tokenHash)
    .first();
  return row || null;
}

async function getProductsWithVariants(env, includeInactive = false) {
  const productsRes = await env.DB.prepare(
    includeInactive
      ? "SELECT * FROM products ORDER BY rowid ASC"
      : "SELECT * FROM products WHERE active = 1 ORDER BY rowid ASC"
  ).all();

  const variantsRes = await env.DB.prepare(
    "SELECT * FROM product_variants ORDER BY sort_order ASC, id ASC"
  ).all();

  const variantsByProduct = new Map();
  for (const v of variantsRes.results || []) {
    if (!variantsByProduct.has(v.product_id)) variantsByProduct.set(v.product_id, []);
    variantsByProduct.get(v.product_id).push(v);
  }

  return (productsRes.results || []).map((p) => {
    const vars = variantsByProduct.get(p.id) || [];
    const totalStock = vars.length
      ? vars.reduce((sum, v) => sum + Number(v.stock || 0), 0)
      : Number(p.stock || 0);

    return {
      id: p.id,
      name: p.name,
      category: p.category,
      price: Number(p.price),
      stock: totalStock,
      unit: p.unit || "",
      description: p.description || "",
      image: p.image || "",
      images: parseImages(p),
      active: Number(p.active),
      variants: vars.map((v) => ({
        id: v.id,
        name: v.name,
        stock: Number(v.stock),
        sort_order: Number(v.sort_order)
      }))
    };
  });
}

async function handleCreateOrder(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "Некоректний JSON у запиті." }, 400);
  }

  const buyerName = String(body.name || "").trim();
  const contactMethod = String(body.contact_method || "").trim();
  const contactHandle = String(body.contact_handle || "").trim();
  const promoCodeRaw = String(body.promo_code || "").trim().toUpperCase();
  const items = Array.isArray(body.items) ? body.items : [];

  if (!["Instagram", "Telegram"].includes(contactMethod) || !contactHandle) {
    return jsonResponse({ error: "Обери Instagram або Telegram та вкажи нік." }, 400);
  }
  if (!items.length) {
    return jsonResponse({ error: "Кошик порожній." }, 400);
  }

  // Опциональная авторизация покупателя для привязки заказа и списания 3 семечек
  const customer = await requireCustomer(request, env);
  const useFreeShipping = Boolean(body.use_free_shipping) && customer && customer.seeds >= 3;

  const products = await getProductsWithVariants(env, false);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const resolvedItems = [];
  for (const raw of items) {
    const prod = productMap.get(String(raw.product_id || ""));
    const qty = Number(raw.quantity || 0);
    if (!prod || !Number.isInteger(qty) || qty <= 0) {
      return jsonResponse({ error: "Некоректний товар у кошику." }, 400);
    }

    let chosenVariant = null;
    if (prod.variants.length) {
      if (raw.variant_id !== undefined && raw.variant_id !== null) {
        chosenVariant = prod.variants.find((v) => Number(v.id) === Number(raw.variant_id));
      } else if (typeof raw.variant === "number" && prod.variants[raw.variant]) {
        chosenVariant = prod.variants[raw.variant];
      } else if (typeof raw.variant === "string" && raw.variant.trim()) {
        chosenVariant = prod.variants.find((v) => v.name === raw.variant.trim());
      }
      if (!chosenVariant) {
        return jsonResponse({ error: `Обери варіант для товару «${prod.name}».` }, 400);
      }
      if (chosenVariant.stock < qty) {
        return jsonResponse(
          { error: `Недостатньо залишку для «${prod.name}» (${chosenVariant.name}).` },
          409
        );
      }
    } else if (prod.stock < qty) {
      return jsonResponse({ error: `Недостатньо залишку для «${prod.name}».` }, 409);
    }

    resolvedItems.push({
      product_id: prod.id,
      variant_id: chosenVariant ? chosenVariant.id : null,
      product_name: prod.name,
      variant: chosenVariant ? chosenVariant.name : "",
      quantity: qty,
      unit_price: prod.price
    });
  }

  const subtotal = resolvedItems.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  const catsDiscount = calcCatsDiscount(resolvedItems);

  let promoDiscount = 0;
  let validPromoCode = null;
  if (promoCodeRaw) {
    const promo = await env.DB.prepare(
      `SELECT * FROM promos
       WHERE code = ? AND active = 1
         AND (expires_at IS NULL OR expires_at = '' OR datetime(expires_at) > datetime('now'))
         AND (usage_limit IS NULL OR used_count < usage_limit)`
    )
      .bind(promoCodeRaw)
      .first();
    if (!promo) {
      return jsonResponse({ error: "Промокод недійсний або вичерпаний." }, 400);
    }
    validPromoCode = promo.code;
    const afterCats = Math.max(0, subtotal - catsDiscount);
    if (promo.discount_type === "percent") {
      promoDiscount = Math.floor((afterCats * Number(promo.discount_value)) / 100);
    } else {
      promoDiscount = Math.min(afterCats, Number(promo.discount_value));
    }
  }

  const totalDiscount = catsDiscount + promoDiscount;
  const total = Math.max(0, subtotal - totalDiscount);

  const isTest = buyerName.toLowerCase() === "тест" ? 1 : 0;
  let orderNumber = null;

  if (!isTest) {
    const counterRow = await env.DB.prepare(
      "SELECT value FROM settings WHERE key = 'order_counter'"
    ).first();
    const nextNum = Number(counterRow?.value || 0) + 1;
    orderNumber = String(nextNum).padStart(4, "0");

    await env.DB.prepare(
      "UPDATE settings SET value = ? WHERE key = 'order_counter'"
    )
      .bind(String(nextNum))
      .run();
  }

  // Списываем остатки вариантов и товаров
  for (const it of resolvedItems) {
    if (it.variant_id) {
      await env.DB.prepare(
        "UPDATE product_variants SET stock = MAX(0, stock - ?) WHERE id = ?"
      )
        .bind(it.quantity, it.variant_id)
        .run();

      const sumRow = await env.DB.prepare(
        "SELECT COALESCE(SUM(stock), 0) AS s FROM product_variants WHERE product_id = ?"
      )
        .bind(it.product_id)
        .first();
      await env.DB.prepare("UPDATE products SET stock = ? WHERE id = ?")
        .bind(Number(sumRow?.s || 0), it.product_id)
        .run();
    } else {
      await env.DB.prepare(
        "UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?"
      )
        .bind(it.quantity, it.product_id)
        .run();
    }
  }

  if (validPromoCode) {
    await env.DB.prepare(
      "UPDATE promos SET used_count = used_count + 1 WHERE code = ?"
    )
      .bind(validPromoCode)
      .run();
  }

  if (useFreeShipping && customer) {
    await env.DB.prepare(
      "UPDATE customers SET seeds = MAX(0, seeds - 3) WHERE id = ?"
    )
      .bind(customer.id)
      .run();
  }

  const orderInsert = await env.DB.prepare(
    `INSERT INTO orders (
      order_number, customer_id, buyer_name, contact_method, contact_handle,
      promo_code, discount, free_shipping_used, seed_rewarded, total, status, is_test
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'Нове', ?)`
  )
    .bind(
      orderNumber,
      customer ? customer.id : null,
      buyerName,
      contactMethod,
      contactHandle,
      validPromoCode,
      totalDiscount,
      useFreeShipping ? 1 : 0,
      total,
      isTest
    )
    .run();

  const orderId = orderInsert.meta.last_row_id;

  for (const it of resolvedItems) {
    await env.DB.prepare(
      `INSERT INTO order_items (
        order_id, product_id, variant_id, product_name, quantity, unit_price, variant
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        orderId,
        it.product_id,
        it.variant_id,
        it.product_name,
        it.quantity,
        it.unit_price,
        it.variant
      )
      .run();
  }

  const createdOrder = {
    id: orderId,
    order_number: orderNumber,
    buyer_name: buyerName,
    contact_method: contactMethod,
    contact_handle: contactHandle,
    promo_code: validPromoCode,
    discount: totalDiscount,
    free_shipping_used: useFreeShipping ? 1 : 0,
    total,
    status: "Нове",
    is_test: isTest
  };

  await sendTelegramOrder(env, createdOrder, resolvedItems, promoDiscount, useFreeShipping);

  return jsonResponse({ success: true, order: createdOrder }, 201);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // Публичный каталог
      if (request.method === "GET" && path === "/api/products") {
        const products = await getProductsWithVariants(env, false);
        return jsonResponse({ success: true, products });
      }

      // Оформление заказа
      if (request.method === "POST" && path === "/api/orders") {
        return await handleCreateOrder(request, env);
      }

      // Вход покупателя по персональному коду
      if (request.method === "POST" && path === "/api/account/login") {
        const body = await request.json().catch(() => ({}));
        const code = String(body.code || "").trim().toUpperCase();
        if (!code) return jsonResponse({ error: "Введи персональний код." }, 400);

        const secret = env.TOKEN_SECRET || "";
        const codeHash = await sha256Hex(`${secret}:code:${code}`);
        const customer = await env.DB.prepare(
          "SELECT id, name, contact_method, contact_handle, seeds FROM customers WHERE access_code_hash = ?"
        )
          .bind(codeHash)
          .first();

        if (!customer) {
          return jsonResponse({ error: "Невірний персональний код." }, 401);
        }

        const token = generateSessionToken("cust");
        const tokenHash = await sha256Hex(`${secret}:customer:${token}`);
        await env.DB.prepare(
          `INSERT INTO customer_sessions (token_hash, customer_id, expires_at)
           VALUES (?, ?, datetime('now', '+30 days'))`
        )
          .bind(tokenHash, customer.id)
          .run();

        return jsonResponse({ success: true, token, customer });
      }

      // Заказы и баланс семечек авторизованного покупателя
      if (request.method === "GET" && path === "/api/account/orders") {
        const customer = await requireCustomer(request, env);
        if (!customer) return jsonResponse({ error: "Потрібен вхід покупця." }, 401);

        const ordersRes = await env.DB.prepare(
          `SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC`
        )
          .bind(customer.id)
          .all();

        const orders = [];
        for (const o of ordersRes.results || []) {
          const itemsRes = await env.DB.prepare(
            "SELECT product_name, variant, quantity, unit_price FROM order_items WHERE order_id = ?"
          )
            .bind(o.id)
            .all();
          orders.push({ ...o, items: itemsRes.results || [] });
        }

        return jsonResponse({ success: true, customer, orders });
      }

      // Отмена заказа покупателем (только статус «Нове»)
      const cancelMatch = path.match(/^\/api\/account\/orders\/(\d+)\/cancel$/);
      if (request.method === "POST" && cancelMatch) {
        const customer = await requireCustomer(request, env);
        if (!customer) return jsonResponse({ error: "Потрібен вхід покупця." }, 401);

        const orderId = Number(cancelMatch[1]);
        const order = await env.DB.prepare(
          "SELECT * FROM orders WHERE id = ? AND customer_id = ?"
        )
          .bind(orderId, customer.id)
          .first();

        if (!order) return jsonResponse({ error: "Замовлення не знайдено." }, 404);
        if (order.status !== "Нове") {
          return jsonResponse(
            { error: "Скасувати можна лише замовлення зі статусом «Нове»." },
            400
          );
        }

        // Возвращаем остатки
        const itemsRes = await env.DB.prepare(
          "SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?"
        )
          .bind(orderId)
          .all();

        for (const it of itemsRes.results || []) {
          if (it.variant_id) {
            await env.DB.prepare(
              "UPDATE product_variants SET stock = stock + ? WHERE id = ?"
            )
              .bind(it.quantity, it.variant_id)
              .run();
            const sumRow = await env.DB.prepare(
              "SELECT COALESCE(SUM(stock), 0) AS s FROM product_variants WHERE product_id = ?"
            )
              .bind(it.product_id)
              .first();
            await env.DB.prepare("UPDATE products SET stock = ? WHERE id = ?")
              .bind(Number(sumRow?.s || 0), it.product_id)
              .run();
          } else {
            await env.DB.prepare(
              "UPDATE products SET stock = stock + ? WHERE id = ?"
            )
              .bind(it.quantity, it.product_id)
              .run();
          }
        }

        if (order.free_shipping_used) {
          await env.DB.prepare(
            "UPDATE customers SET seeds = seeds + 3 WHERE id = ?"
          )
            .bind(customer.id)
            .run();
        }

        await env.DB.prepare("UPDATE orders SET status = 'Скасовано' WHERE id = ?")
          .bind(orderId)
          .run();

        return jsonResponse({ success: true, status: "Скасовано" });
      }

      // Безопасный вход администратора
      if (request.method === "POST" && path === "/api/admin/login") {
        const body = await request.json().catch(() => ({}));
        const password = String(body.password || "");
        if (!env.ADMIN_PASSWORD || password !== env.ADMIN_PASSWORD) {
          return jsonResponse({ error: "Невірний пароль адміністратора." }, 401);
        }

        const secret = env.TOKEN_SECRET || "";
        const token = generateSessionToken("adm");
        const tokenHash = await sha256Hex(`${secret}:admin:${token}`);
        await env.DB.prepare(
          "INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, datetime('now', '+24 hours'))"
        )
          .bind(tokenHash)
          .run();

        return jsonResponse({ success: true, token });
      }

      // Админ: заказы
      if (request.method === "GET" && path === "/api/admin/orders") {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const ordersRes = await env.DB.prepare(
          "SELECT * FROM orders ORDER BY id DESC"
        ).all();
        const orders = [];
        for (const o of ordersRes.results || []) {
          const itemsRes = await env.DB.prepare(
            "SELECT product_name, variant, quantity, unit_price FROM order_items WHERE order_id = ?"
          )
            .bind(o.id)
            .all();
          orders.push({ ...o, items: itemsRes.results || [] });
        }
        return jsonResponse({ success: true, orders });
      }

      // Админ: смена статуса заказа + начисление 1 семечка за «Завершено»
      const statusMatch = path.match(/^\/api\/admin\/orders\/(\d+)\/status$/);
      if (request.method === "PATCH" && statusMatch) {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const orderId = Number(statusMatch[1]);
        const body = await request.json().catch(() => ({}));
        const status = String(body.status || "").trim();
        if (!ALLOWED_STATUSES.includes(status)) {
          return jsonResponse({ error: "Недопустимий статус замовлення." }, 400);
        }

        const order = await env.DB.prepare("SELECT * FROM orders WHERE id = ?")
          .bind(orderId)
          .first();
        if (!order) return jsonResponse({ error: "Замовлення не знайдено." }, 404);

        await env.DB.prepare("UPDATE orders SET status = ? WHERE id = ?")
          .bind(status, orderId)
          .run();

        if (status === "Завершено" && !order.seed_rewarded && order.customer_id && !order.is_test) {
          await env.DB.prepare("UPDATE customers SET seeds = seeds + 1 WHERE id = ?")
            .bind(order.customer_id)
            .run();
          await env.DB.prepare("UPDATE orders SET seed_rewarded = 1 WHERE id = ?")
            .bind(orderId)
            .run();
        }

        return jsonResponse({ success: true, status });
      }

      // Админ: товары и варианты
      if (request.method === "GET" && path === "/api/admin/products") {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const products = await getProductsWithVariants(env, true);
        return jsonResponse({ success: true, products });
      }

      if (request.method === "POST" && path === "/api/admin/products") {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const body = await request.json().catch(() => ({}));
        const id = String(body.id || "").trim();
        const name = String(body.name || "").trim();
        const category = String(body.category || "").trim();
        const price = Number(body.price);
        const stock = Number(body.stock ?? 0);
        const image = String(body.image || "").trim();
        const description = String(body.description || "").trim();
        if (!id || !name || !category || Number.isNaN(price)) {
          return jsonResponse({ error: "Заповни id, назву, категорію та ціну." }, 400);
        }

        const imagesJson = JSON.stringify(image ? [image] : []);
        await env.DB.prepare(
          `INSERT INTO products (id, name, category, price, stock, description, image, images_json, active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
          .bind(id, name, category, price, stock, description, image, imagesJson)
          .run();

        return jsonResponse({ success: true }, 201);
      }

      const prodMatch = path.match(/^\/api\/admin\/products\/([^/]+)$/);
      if (request.method === "PATCH" && prodMatch) {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const productId = decodeURIComponent(prodMatch[1]);
        const body = await request.json().catch(() => ({}));
        const price = Number(body.price);
        const stock = Number(body.stock);
        const active = body.active !== undefined ? (body.active ? 1 : 0) : 1;
        const name = String(body.name || "").trim();

        await env.DB.prepare(
          `UPDATE products
           SET name = COALESCE(NULLIF(?, ''), name),
               price = ?,
               stock = ?,
               active = ?
           WHERE id = ?`
        )
          .bind(name, price, stock, active, productId)
          .run();

        return jsonResponse({ success: true });
      }

      const varMatch = path.match(/^\/api\/admin\/variants\/(\d+)$/);
      if (request.method === "PATCH" && varMatch) {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const variantId = Number(varMatch[1]);
        const body = await request.json().catch(() => ({}));
        const stock = Math.max(0, Number(body.stock ?? 0));

        const variant = await env.DB.prepare(
          "SELECT product_id FROM product_variants WHERE id = ?"
        )
          .bind(variantId)
          .first();
        if (!variant) return jsonResponse({ error: "Варіант не знайдено." }, 404);

        await env.DB.prepare("UPDATE product_variants SET stock = ? WHERE id = ?")
          .bind(stock, variantId)
          .run();

        const sumRow = await env.DB.prepare(
          "SELECT COALESCE(SUM(stock), 0) AS s FROM product_variants WHERE product_id = ?"
        )
          .bind(variant.product_id)
          .first();
        await env.DB.prepare("UPDATE products SET stock = ? WHERE id = ?")
          .bind(Number(sumRow?.s || 0), variant.product_id)
          .run();

        return jsonResponse({ success: true });
      }

      // Админ: покупатели и генерация персональных кодов
      if (request.method === "GET" && path === "/api/admin/customers") {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const res = await env.DB.prepare(
          `SELECT id, name, contact_method, contact_handle, seeds, created_at,
                  (access_code_hash IS NOT NULL) AS has_code
           FROM customers ORDER BY id DESC`
        ).all();
        return jsonResponse({ success: true, customers: res.results || [] });
      }

      if (request.method === "POST" && path === "/api/admin/customers") {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const body = await request.json().catch(() => ({}));
        const name = String(body.name || "").trim();
        const contactMethod = String(body.contact_method || "Instagram").trim();
        const contactHandle = String(body.contact_handle || "").trim();
        if (!contactHandle) {
          return jsonResponse({ error: "Вкажи нік покупця." }, 400);
        }

        const plainCode = generateAccessCode();
        const secret = env.TOKEN_SECRET || "";
        const codeHash = await sha256Hex(`${secret}:code:${plainCode}`);

        const ins = await env.DB.prepare(
          `INSERT INTO customers (name, contact_method, contact_handle, access_code_hash, seeds)
           VALUES (?, ?, ?, ?, 0)`
        )
          .bind(name, contactMethod, contactHandle, codeHash)
          .run();

        return jsonResponse(
          { success: true, id: ins.meta.last_row_id, access_code: plainCode },
          201
        );
      }

      const regenMatch = path.match(/^\/api\/admin\/customers\/(\d+)\/code$/);
      if (request.method === "POST" && regenMatch) {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const customerId = Number(regenMatch[1]);
        const plainCode = generateAccessCode();
        const secret = env.TOKEN_SECRET || "";
        const codeHash = await sha256Hex(`${secret}:code:${plainCode}`);

        await env.DB.prepare(
          "UPDATE customers SET access_code_hash = ? WHERE id = ?"
        )
          .bind(codeHash, customerId)
          .run();

        return jsonResponse({ success: true, access_code: plainCode });
      }

      // Админ: промокоды
      if (request.method === "GET" && path === "/api/admin/promos") {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const res = await env.DB.prepare("SELECT * FROM promos ORDER BY code ASC").all();
        return jsonResponse({ success: true, promos: res.results || [] });
      }

      if (request.method === "POST" && path === "/api/admin/promos") {
        if (!(await requireAdmin(request, env))) {
          return jsonResponse({ error: "Немає доступу." }, 401);
        }
        const body = await request.json().catch(() => ({}));
        const code = String(body.code || "").trim().toUpperCase();
        const discountType = body.discount_type === "percent" ? "percent" : "fixed";
        const discountValue = Number(body.discount_value || 0);
        const usageLimit = body.usage_limit ? Number(body.usage_limit) : null;
        if (!code || discountValue <= 0) {
          return jsonResponse({ error: "Вкажи код та розмір знижки." }, 400);
        }

        await env.DB.prepare(
          `INSERT INTO promos (code, discount_type, discount_value, usage_limit, used_count, active)
           VALUES (?, ?, ?, ?, 0, 1)`
        )
          .bind(code, discountType, discountValue, usageLimit)
          .run();

        return jsonResponse({ success: true }, 201);
      }

      return jsonResponse({ error: "Маршрут не знайдено." }, 404);
    } catch (error) {
      console.error("Worker error:", error);
      return jsonResponse({ error: "Внутрішня помилка сервера." }, 500);
    }
  }
};
