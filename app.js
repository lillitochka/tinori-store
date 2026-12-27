
const PRODUCTS=[{"id": "lamp", "name": "Лампа Hello Kitty", "category": "Нічники 💡", "price": 450, "stock": 1, "images": ["IMG_20261227_150125_585.jpg"], "description": "Мила лампа у вигляді Hello Kitty, яка світиться різними кольорами: червоним, зеленим, синім, жовтим, бірюзовим, фіолетовим та білим. Вмикається за допомогою кнопки. Розмір: 11,5 × 19 см."}, {"id": "hk-case", "name": "Пенал Hello Kitty", "category": "Пенали 👝", "price": 180, "stock": 1, "images": ["IMG_20261227_150125_189.jpg"], "description": "Милий білий пенал із зображенням Hello Kitty та красивим червоним бантиком. Розмір: 18 × 11 × 4 см."}, {"id": "ties", "name": "Рожева гумка для волосся", "category": "Інше 🛍️", "price": 15, "stock": 8, "images": ["IMG_20261227_150125_281.jpg", "IMG_20261227_150125_667.jpg", "IMG_20261227_150125_709.jpg"], "description": "Красива та еластична гумка для волосся, яка добре розтягується та зручно фіксує волосся.", "unit": "шт."}, {"id": "pusheen", "name": "Пенал Pusheen", "category": "Пенали 👝", "price": 180, "stock": 1, "images": ["IMG_20261227_150125_382.jpg"], "description": "Милий сіренький пенал із зображенням котика Pusheen."}, {"id": "leaper", "name": "Силіконовий ліпер для телефону", "category": "Для телефону 📱", "price": 30, "stock": 16, "images": ["IMG_20261227_150125_088.jpg"], "description": "Компактний аксесуар для телефону з маленькими присосками. Розмір: 8,2 × 5,6 см. Кольори: рожевий та білий.", "variants": ["Рожевий", "Білий"], "variantStock": [8, 8]}, {"id": "cats", "name": "Брелок-котик", "category": "Брелки 🐱", "price": 50, "stock": 6, "images": ["IMG_20261227_150125_317.jpg"], "description": "Милий брелок у вигляді котика з кулькою. Розмір: 8 см. Акція: 2 шт. — 70 грн замість 100 грн.", "variants": ["Рожевий", "Сірий", "Сіамський", "Рудий", "Чорно-білий", "Біло-рудо-коричневий"], "variantStock": [1, 1, 1, 1, 1, 1]}, {"id": "perfume", "name": "Мініфлакон для парфумів", "category": "Міні баночки 🧴", "price": 35, "stock": 5, "images": ["IMG_20261227_150125_356.jpg"], "description": "Компактний флакончик, який зручно брати із собою. Об’єм: 5 мл. Розмір: 8 × 1,65 см.", "variants": ["Фіолетовий", "Рожевий", "Чорний", "Білий", "Світло-рожевий"], "variantStock": [1, 1, 1, 1, 1]}, {"id": "patches", "name": "Патчі для обличчя ⭐", "category": "Інше 🛍️", "price": 20, "stock": 10, "images": ["IMG_20261227_150711_199.jpg", "IMG_20261227_150129_051.jpg", "IMG_20261227_150128_471.jpg"], "description": "Милі патчі у формі зірочок, які не лише прикрашають, а й допомагають доглядати за шкірою. Доступні в 10 різних кольорах. 2 шт. в одному наборі.", "variants": ["Зелений", "Прозорий", "Жовтий", "Різнокольоровий", "Рожевий", "Фіолетовий", "Бірюзовий", "Темно-рожевий", "Чорний", "Бежевий"], "variantStock": [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]}];
const CATEGORIES=["Усі товари", "Нічники 💡", "Пенали 👝", "Для телефону 📱", "Брелки 🐱", "Міні баночки 🧴", "Інше 🛍️"];
const API_BASE=window.TINORI_API_URL||""; // Add the deployed Cloudflare Worker URL here after deployment.
const $=s=>document.querySelector(s);
const money=n=>`${n} грн`;
let cart=JSON.parse(localStorage.getItem("tinori-cart")||"[]");
let activeCategory="Усі товари";
const saveCart=()=>localStorage.setItem("tinori-cart",JSON.stringify(cart));
function getProduct(id){return PRODUCTS.find(p=>p.id===id)}
function getCartTotals(){
 const subtotal=cart.reduce((sum,x)=>sum+getProduct(x.id).price*x.qty,0);
 const catQty=cart.filter(x=>x.id==="cats").reduce((sum,x)=>sum+x.qty,0);
 const discount=Math.floor(catQty/2)*30;
 return {subtotal,discount,total:subtotal-discount};
}
function photo(src,alt,cls="product-photo"){return `<img class="${cls}" src="${src}" alt="${alt}" onerror="this.outerHTML='<div class=\'product-photo placeholder\'>Фото товару</div>'">`}
function renderCatalog(){
 const cats=$("#categories"),grid=$("#products"); if(!cats||!grid)return;
 cats.innerHTML=CATEGORIES.map(c=>`<button class="category-chip ${c===activeCategory?'active':''}" data-category="${c}">${c}</button>`).join("");
 cats.querySelectorAll("[data-category]").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;renderCatalog()});
 const visible=PRODUCTS.filter(p=>p.stock>0&&(activeCategory==="Усі товари"||p.category===activeCategory));
 grid.innerHTML=visible.map(p=>`<article class="product-card">${photo(p.images[0],p.name)}<div class="product-info"><h3>${p.name}</h3><p class="price">${money(p.price)}${p.unit?' / '+p.unit:''}</p><button data-product="${p.id}">Переглянути товар</button></div></article>`).join("");
 grid.querySelectorAll("[data-product]").forEach(b=>b.onclick=()=>openProduct(b.dataset.product));
}
function openProduct(id){
 const p=getProduct(id);if(!p)return;
 $("#product-content").innerHTML=`<div class="product-gallery">${p.images.map(src=>photo(src,p.name,"")).join("")}</div><h2>${p.name}</h2><p>${p.description}</p>${p.variants?`<label class="form-field"><span>Варіант</span><select id="product-variant">${p.variants.map((v,i)=>`<option value="${i}" ${p.variantStock?.[i]===0?"disabled":""}>${v}${p.variantStock?` — ${p.variantStock[i]>0?"у наявності":"немає"}`:""}</option>`).join("")}</select></label>`:""}<p class="price">${money(p.price)}${id==="patches"?" / набір (2 шт.)":""}</p><button class="primary-button full" id="product-add">Додати в кошик</button>`;
 $("#product-backdrop").hidden=false;
 $("#product-add").onclick=()=>{const v=$("#product-variant")?Number($("#product-variant").value):null;addToCart(id,v);$("#product-backdrop").hidden=true};
}
function addToCart(id,variant=null){
 const p=getProduct(id),key=id+":"+variant,found=cart.find(x=>x.key===key),available=variant===null?p.stock:p.variantStock[variant];
 if((found?.qty||0)>=available){alert("Наразі більше немає доступної кількості.");return}
 if(found)found.qty++;else cart.push({key,id,variant,qty:1});
 saveCart();renderCart();
}
function renderCart(){
 const count=cart.reduce((a,x)=>a+x.qty,0),{subtotal,discount,total}=getCartTotals();
 if($("#cart-count"))$("#cart-count").textContent=count;
 if($("#cart-total"))$("#cart-total").textContent=money(total);
 const host=$("#cart-items");if(!host)return;
 host.innerHTML=cart.length?cart.map(x=>{const p=getProduct(x.id);return `<div class="cart-row">${photo(p.images[0],p.name,"cart-thumb")}<div><strong>${p.name}</strong><small>${x.variant!==null?p.variants[x.variant]+" · ":""}${money(p.price)}${x.id==="patches"?" / набір":""}</small><div class="qty-controls"><button data-dec="${x.key}">−</button>${x.qty}<button data-inc="${x.key}">+</button></div></div><button data-remove="${x.key}" aria-label="Видалити">×</button></div>`}).join(""):'<div class="empty-state">Твій кошик поки порожній ♡</div>';
 host.querySelectorAll("[data-dec]").forEach(b=>b.onclick=()=>changeQty(b.dataset.dec,-1));
 host.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>changeQty(b.dataset.inc,1));
 host.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>x.key!==b.dataset.remove);saveCart();renderCart()});
}
function changeQty(key,d){const x=cart.find(a=>a.key===key),p=getProduct(x.id);if(d>0){const max=x.variant===null?p.stock:p.variantStock[x.variant];if(x.qty>=max)return alert("Більше немає в наявності.")}x.qty+=d;if(x.qty<=0)cart=cart.filter(a=>a.key!==key);saveCart();renderCart()}
function openCart(){$("#cart-drawer")?.classList.add("open");$("#cart-drawer")?.setAttribute("aria-hidden","false");if($("#drawer-shade"))$("#drawer-shade").hidden=false}
function closeCart(){$("#cart-drawer")?.classList.remove("open");$("#cart-drawer")?.setAttribute("aria-hidden","true");if($("#drawer-shade"))$("#drawer-shade").hidden=true}
function openInfo(key){
 const info={
 delivery:`<h2>🚚 ДОСТАВКА</h2><p>Ми дбаємо, щоб твоє замовлення якомога швидше потрапило до тебе! 🩷</p><p>📦 Відправлення замовлень здійснюється по Україні — Новою поштою у відділення або поштомат.</p><p>🤎 Після підтвердження ми узгодимо з тобою деталі доставки та повідомимо її вартість.</p><p>🎀 Кожне замовлення ми дбайливо пакуємо та додаємо маленький подарунок — наліпку!</p>`,
 payment:`<h2>💳 ОПЛАТА</h2><p>Оплата замовлення здійснюється за реквізитами ФОП. 🩷</p><p>🤎 Після підтвердження ми надішлемо тобі необхідні платіжні реквізити.</p>`,
 about:`<h2>🐹 ПРО НАС</h2><p>Привіт! Ми — tinori ♡</p><p>Tinori — це магазин цікавих знахідок, милих дрібничок та різних речей 🎀</p>`,
 contacts:`<h2>💌 КОНТАКТИ</h2><p>Instagram: @tinori_store</p><p>Telegram: @tinori_store</p>`};
 $("#info-content").innerHTML=info[key]||"";$("#info-backdrop").hidden=false;
}
function openCheckout(){
 if(!cart.length)return;
 closeCart();
 const {subtotal,discount,total}=getCartTotals();
 $("#checkout-content").innerHTML=`<h2>Оформлення замовлення</h2><div class="checkout-items">${cart.map(x=>{const p=getProduct(x.id);return `<div class="checkout-item">${photo(p.images[0],p.name,"")}${p.name}<br>${x.qty} × ${money(p.price)}${x.id==="patches"?" / набір":""}</div>`}).join("")}</div><p>Сума: ${money(subtotal)}</p>${discount?`<p>Знижка на брелоки: −${money(discount)}</p>`:""}<p class="price">Разом: ${money(total)}</p><label class="form-field"><span>Ім’я (необов’язково)</span><input id="buyer-name" placeholder="Твоє ім’я"></label><p>Як з тобою зв’язатися?</p><div class="button-row"><button class="secondary-button contact-choice" data-contact="Instagram">Instagram</button><button class="secondary-button contact-choice" data-contact="Telegram">Telegram</button></div><label class="form-field"><span>Твій нік</span><input id="buyer-handle" placeholder="@username"></label><label class="form-field"><span>Промокод (за наявності)</span><input id="promo" placeholder="Введи промокод"></label><p class="form-note">Після оформлення ми зв’яжемося з тобою для уточнення деталей доставки.</p><button class="primary-button full" id="place-order">Підтвердити замовлення</button><div id="checkout-message" class="form-note"></div>`;
 $("#checkout-backdrop").hidden=false;let method="";
 document.querySelectorAll("[data-contact]").forEach(b=>b.onclick=()=>{method=b.dataset.contact;document.querySelectorAll("[data-contact]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected")});
 $("#place-order").onclick=async()=>{
  const handle=$("#buyer-handle").value.trim(),name=$("#buyer-name").value.trim();
  if(!method||!handle){$("#checkout-message").textContent="Обери спосіб зв’язку та введи свій нік.";return}
  if(!API_BASE){$("#checkout-message").textContent="Форма готова, але реальне надсилання замовлень запрацює після підключення Cloudflare.";return}
  const payload={name,contact_method:method,contact_handle:handle,items:cart.map(x=>({product_id:x.id,variant:x.variant,quantity:x.qty})),promo_code:$("#promo").value.trim()};
  try{const r=await fetch(API_BASE+"/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Не вдалося оформити замовлення");$("#checkout-content").innerHTML=`<h2>Дякуємо за замовлення! ♡</h2><p>Ми скоро зв’яжемося з тобою! 💌</p>${d.order_number?`<p>Замовлення №${d.order_number}</p>`:""}`;cart=[];saveCart();renderCart()}catch(e){$("#checkout-message").textContent=e.message}
 };
}
function showAccountStep(step){
 const host=$("#account-screen");if(!host)return;
 if(step==="home"){host.innerHTML=`<h1>Хто ти?</h1><p>Обери, до якого кабінету хочеш увійти.</p><div class="button-row"><button class="primary-button" id="buyer-choice">Я покупець</button><button class="secondary-button" id="admin-choice">Я адміністратор</button></div>`;bindAccount();return}
 if(step==="buyer"){host.innerHTML=`<button class="back-link" id="account-back"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h12"/></svg>Назад</button><h1>Вхід покупця</h1><label class="form-field"><span>Особистий код</span><input id="buyer-code" autocomplete="one-time-code"></label><button class="primary-button full" id="buyer-login">Увійти</button><div id="account-message" class="form-note">Особистий код видає магазин після оформлення замовлення.</div>`;$("#account-back").onclick=()=>showAccountStep("home");$("#buyer-login").onclick=()=>$("#account-message").textContent=API_BASE?"Після підключення API тут буде перевірка особистого коду.":"Спочатку потрібно підключити Cloudflare.";return}
 if(step==="admin"){host.innerHTML=`<button class="back-link" id="account-back"><svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6M9 12h12"/></svg>Назад</button><h1>Вхід адміністратора</h1><label class="form-field"><span>Пароль адміністратора</span><input type="password" id="admin-password"></label><button class="primary-button full" id="admin-login">Увійти</button><div id="account-message" class="form-note">Захищений вхід буде доступний після налаштування Cloudflare.</div>`;$("#account-back").onclick=()=>showAccountStep("home");$("#admin-login").onclick=async()=>{if(!API_BASE){$("#account-message").textContent="Cloudflare ще не підключено.";return}try{const r=await fetch(API_BASE+"/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("#admin-password").value})});const d=await r.json();if(!r.ok)throw new Error(d.error);sessionStorage.setItem("tinori-admin-token",d.token);location.href="admin.html"}catch(e){$("#account-message").textContent=e.message||"Помилка входу."}};return}
}
function bindAccount(){$("#buyer-choice")?.addEventListener("click",()=>showAccountStep("buyer"));$("#admin-choice")?.addEventListener("click",()=>showAccountStep("admin"))}
document.addEventListener("DOMContentLoaded",()=>{
 renderCatalog();renderCart();bindAccount();
 $("#cart-open")?.addEventListener("click",openCart);$("#cart-close")?.addEventListener("click",closeCart);$("#drawer-shade")?.addEventListener("click",closeCart);
 $("#checkout-open")?.addEventListener("click",openCheckout);
 document.querySelectorAll("[data-info]").forEach(b=>b.addEventListener("click",()=>openInfo(b.dataset.info)));
 $("[data-close-checkout]")?.addEventListener("click",()=>$("#checkout-backdrop").hidden=true);
 $("[data-close-info]")?.addEventListener("click",()=>$("#info-backdrop").hidden=true);
 $("[data-close-product]")?.addEventListener("click",()=>$("#product-backdrop").hidden=true);
 $("#buyer-choice")?.addEventListener("click",()=>showAccountStep("buyer"));$("#admin-choice")?.addEventListener("click",()=>showAccountStep("admin"));
});
