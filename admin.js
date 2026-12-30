const ORDER_STATUSES = [
  "Нове",
  "Підтверджено",
  "Готується до відправлення",
  "Відправлено",
  "Завершено",
  "Скасовано"
];

const ADMIN_WORKER_URL = "https://tinori-api.villie803.workers.dev";

document.addEventListener("DOMContentLoaded", async () => {
  const token = sessionStorage.getItem("tinori-admin-token");
  const msg = document.querySelector("#admin-state");
  const card = document.querySelector(".auth-card");
  if (!token || !msg || !card) {
    if (msg) msg.textContent = "Потрібно увійти через сторінку особистого кабінету.";
    return;
  }

  const api = (window.TINORI_API_URL || ADMIN_WORKER_URL).replace(/\/+$/, "");

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  const panel = document.createElement("div");
  panel.id = "admin-panel";
  card.appendChild(panel);

  async function apiReq(path, options = {}) {
    const r = await fetch(`${api}${path}`, {
      ...options,
      headers: { ...headers, ...(options.headers || {}) }
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Помилка запиту");
    return d;
  }

  async function loadAll() {
    try {
      const [ordersData, productsData, customersData, promosData] = await Promise.all([
        apiReq("/api/admin/orders"),
        apiReq("/api/admin/products"),
        apiReq("/api/admin/customers"),
        apiReq("/api/admin/promos")
      ]);

      msg.textContent = `Вхід підтверджено. Замовлень: ${ordersData.orders.length}`;

      panel.innerHTML = `
        <hr>
        <h2>Замовлення</h2>
        <div id="admin-orders">
          ${ordersData.orders
            .map(
              (o) => `<div class="cart-row">
                <div>
                  <strong>${o.is_test ? "ТЕСТ (без номера)" : `№${o.order_number || "—"}`}</strong>
                  <small>${o.contact_method}: ${o.contact_handle}${o.buyer_name ? ` · ${o.buyer_name}` : ""} · ${o.total} грн</small>
                  <small>${(o.items || []).map((i) => `${i.product_name}${i.variant ? ` (${i.variant})` : ""} ×${i.quantity}`).join(", ")}</small>
                  <select data-order-status="${o.id}">
                    ${ORDER_STATUSES.map((st) => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
                  </select>
                </div>
              </div>`
            )
            .join("")}
        </div>

        <hr>
        <h2>Товари та залишки</h2>
        <div id="admin-products">
          ${productsData.products
            .map(
              (p) => `<div class="cart-row">
                <div>
                  <strong>${p.name}</strong>
                  <small>Ціна: <input type="number" data-prod-price="${p.id}" value="${p.price}" style="width:80px"> · Залишок: <input type="number" data-prod-stock="${p.id}" value="${p.stock}" style="width:70px"> <button class="secondary-button" data-save-prod="${p.id}">Зберегти</button></small>
                  ${
                    p.variants?.length
                      ? p.variants
                          .map(
                            (v) => `<small>${v.name}: <input type="number" data-var-stock="${v.id}" value="${v.stock}" style="width:60px"> <button class="secondary-button" data-save-var="${v.id}">OK</button></small>`
                          )
                          .join("")
                      : ""
                  }
                </div>
              </div>`
            )
            .join("")}
        </div>

        <hr>
        <h2>Покупці та персональні коди</h2>
        <div class="form-field">
          <input id="new-cust-name" placeholder="Ім’я (необов’язково)">
          <select id="new-cust-method"><option value="Instagram">Instagram</option><option value="Telegram">Telegram</option></select>
          <input id="new-cust-handle" placeholder="@username">
          <button class="primary-button" id="create-cust">Згенерувати код</button>
          <div id="cust-code-result" class="form-note"></div>
        </div>
        <div id="admin-customers">
          ${customersData.customers
            .map(
              (c) => `<div class="cart-row">
                <div>
                  <strong>${c.contact_method}: ${c.contact_handle}</strong>
                  <small>Насінинки: ${c.seeds} · <button class="secondary-button" data-regen-code="${c.id}">Новий код</button></small>
                </div>
              </div>`
            )
            .join("")}
        </div>

        <hr>
        <h2>Промокоди</h2>
        <div class="form-field">
          <input id="promo-code" placeholder="КОД">
          <select id="promo-type"><option value="fixed">Фіксована (грн)</option><option value="percent">Відсоток (%)</option></select>
          <input id="promo-value" type="number" placeholder="Знижка">
          <button class="primary-button" id="create-promo">Додати промокод</button>
        </div>
        <div id="admin-promos">
          ${promosData.promos
            .map((pr) => `<small>${pr.code} — ${pr.discount_value}${pr.discount_type === "percent" ? "%" : " грн"} (використано: ${pr.used_count})</small><br>`)
            .join("")}
        </div>
      `;

      panel.querySelectorAll("[data-order-status]").forEach((sel) => {
        sel.onchange = async () => {
          await apiReq(`/api/admin/orders/${sel.dataset.orderStatus}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: sel.value })
          });
          await loadAll();
        };
      });

      panel.querySelectorAll("[data-save-prod]").forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.dataset.saveProd;
          const price = Number(panel.querySelector(`[data-prod-price="${id}"]`).value);
          const stock = Number(panel.querySelector(`[data-prod-stock="${id}"]`).value);
          await apiReq(`/api/admin/products/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify({ price, stock, active: 1 })
          });
          await loadAll();
        };
      });

      panel.querySelectorAll("[data-save-var]").forEach((btn) => {
        btn.onclick = async () => {
          const varId = btn.dataset.saveVar;
          const stock = Number(panel.querySelector(`[data-var-stock="${varId}"]`).value);
          await apiReq(`/api/admin/variants/${varId}`, {
            method: "PATCH",
            body: JSON.stringify({ stock })
          });
          await loadAll();
        };
      });

      panel.querySelector("#create-cust").onclick = async () => {
        const name = panel.querySelector("#new-cust-name").value.trim();
        const contact_method = panel.querySelector("#new-cust-method").value;
        const contact_handle = panel.querySelector("#new-cust-handle").value.trim();
        const res = await apiReq("/api/admin/customers", {
          method: "POST",
          body: JSON.stringify({ name, contact_method, contact_handle })
        });
        panel.querySelector("#cust-code-result").textContent = `Виданий код: ${res.access_code}`;
        await loadAll();
      };

      panel.querySelectorAll("[data-regen-code]").forEach((btn) => {
        btn.onclick = async () => {
          const res = await apiReq(`/api/admin/customers/${btn.dataset.regenCode}/code`, {
            method: "POST"
          });
          alert(`Новий код покупця: ${res.access_code}`);
        };
      });

      panel.querySelector("#create-promo").onclick = async () => {
        const code = panel.querySelector("#promo-code").value.trim();
        const discount_type = panel.querySelector("#promo-type").value;
        const discount_value = Number(panel.querySelector("#promo-value").value);
        await apiReq("/api/admin/promos", {
          method: "POST",
          body: JSON.stringify({ code, discount_type, discount_value })
        });
        await loadAll();
      };
    } catch (e) {
      msg.textContent = e.message;
    }
  }

  await loadAll();
});
