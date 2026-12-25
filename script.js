const LAMPS=[
{id:'melody',name:'My Melody',price:200,img:'IMG_8370.jpeg',category:'Світильники та нічники'},
{id:'kuromi',name:'Kuromi',price:200,img:'IMG_8369.jpeg',category:'Світильники та нічники'},
{id:'cinnamoroll',name:'Cinnamoroll',price:200,img:'IMG_8368.jpeg',category:'Світильники та нічники'}
];
const DESC="Це мила настільна міні-лампа (нічник) у стилі персонажів Sanrio. Фігурка героя сидить зверху на текстурованій кулі, що нагадує місяць і світиться м'яким теплим білим світлом. У продажу є кілька варіантів дизайну: Куромі, Мелоді та Сіннаморол. Лампа дуже компактна, її висота становить всього 10,5 см, тому вона краще підійде як декор на стіл або полицю, а не для читання. Корпус і сам плафон-куля зроблені з пластику. Працює нічник від неперезаряджуваної кнопкової батарейки діаметром до 20 мм, тож дроти й розетки не потрібні. Керується простим механічним перемикачем без пульта дистанційного керування і має один режим білого кольору.";
const categories=['Усі товари','Світильники та нічники','Брелоки','Прикраси','Аксесуари','Декор','Подарунки'];let currentCategory='Усі товари';let cart=JSON.parse(localStorage.getItem('tinoriCart')||'[]');let orderMode='catalog';let assembled=[];let selectedBase='Карабін';
function go(id){document.getElementById(id).scrollIntoView({behavior:'smooth'});}
function renderFilters(){filters.innerHTML=categories.map(c=>`<button class="${c===currentCategory?'active':''}" onclick="setCategory('${c}')">${c}</button>`).join('')}
function setCategory(c){currentCategory=c;renderFilters();renderProducts()}
function renderProducts(){const shown=currentCategory==='Усі товари'||currentCategory==='Світильники та нічники'?LAMPS:[];products.innerHTML=shown.map(p=>`<article class="product" onclick="openProduct('${p.id}')"><img src="${p.img}" alt="${p.name}"><h3>${p.name}</h3><div class="price">${p.price} грн</div><div class="small">Натисни, щоб переглянути</div></article>`).join('')||'<div class="empty" style="grid-column:1/-1">У цій категорії скоро з’являться товари 🩷</div>'}
function openProduct(id){let p=LAMPS.find(x=>x.id===id);modalImg.src=p.img;modalName.textContent=p.name;modalDesc.textContent=DESC;modalAdd.onclick=()=>{addToCart(p);closeProduct()};productOverlay.classList.add('show')}
function closeProduct(){productOverlay.classList.remove('show')}
function addToCart(p){let found=cart.find(x=>x.id===p.id);if(found){if(p.category==='Світильники та нічники')return alert('Можна додати лише одну лампу кожного персонажа в одне замовлення.');found.qty++}else cart.push({...p,qty:1});saveCart();}
function saveCart(){localStorage.setItem('tinoriCart',JSON.stringify(cart));renderCart()}
function renderCart(){cartCount.textContent=cart.reduce((n,x)=>n+x.qty,0);cartItems.innerHTML=cart.length?cart.map(p=>`<div class="cart-row"><img src="${p.img}" alt=""><div><strong>${p.name}</strong><div class="price">${p.price} грн</div><div class="qty"><button onclick="changeQty('${p.id}',-1)">−</button><span>${p.qty}</span><button onclick="changeQty('${p.id}',1)" ${p.category==='Світильники та нічники'?'disabled':''}>+</button></div></div><button class="remove" onclick="removeItem('${p.id}')">Видалити</button></div>`).join(''):'<div class="empty">Поки що тут порожньо 🩷</div>';cartCheckout.classList.toggle('hidden',!cart.length)}
function changeQty(id,d){let p=cart.find(x=>x.id===id);if(!p)return;if(p.category==='Світильники та нічники'&&d>0)return;p.qty+=d;if(p.qty<1)cart=cart.filter(x=>x.id!==id);saveCart()}
function removeItem(id){cart=cart.filter(x=>x.id!==id);saveCart()}
function toggleCart(v){cartDrawer.classList.toggle('open',v)}
const beads=[
['Котики','80B7CF72-00ED-4E0E-B8B4-A460C271E160.jpeg','65B5415F-5C64-48FC-889E-99EE63AB1F66.jpeg'],
['Акули','817C5F31-F189-4C47-B5B8-23200FD6A820.jpeg','E40B5BCC-241B-4B4C-9193-5468643E9AD3.png'],
['Диско-кулі','IMG_8382.jpeg','C19E236C-A0C2-4365-8153-2072EE0E0731.png'],
['Книжки','9EE33D12-6D73-4CF6-9CD2-CAD4C5E8ADBE.png','4EC4C12C-07D6-411F-B115-BF5CAD639C9E.png'],
['Hello Kitty','B05D9FA1-415A-4DBD-8595-35D0FF5DD20A.jpeg','50E84502-705D-418B-86C2-BED07A133BB3.png'],
['Кавові чашки','F924194C-8E09-44A3-B8B4-E558BECF50E3.jpeg','ABBAC5CB-AF30-4E27-A5C0-395A8185260B.png'],
['Кава з собою','', '65924B31-4803-4E4F-A18F-A12B3131C5DB.png'],
['Крипери','', '3BC4193A-4CC9-4954-8AA8-1AA2025C5C92.jpeg'],
['Голуби','', 'AEBF35DB-C44A-4566-8DE9-F1E7CB2EEC33.jpeg'],
['Лапки','IMG_8381.jpeg','462FDDDA-DDFB-47F2-BA06-D113590F407D.png'],
['Зірочки','IMG_8380.jpeg','A1795D94-C149-4A95-8C1B-596C2675BC5D.png']
];
function renderBeads(){beadList.innerHTML=beads.map((b,i)=>`<button class="bead-choice" onclick="addBead(${i})"><img src="${b[1]||b[2]}" alt="${b[0]}"><strong>${b[0]}</strong></button>`).join('')}
function addBead(i){let b=beads[i];assembled.push({name:b[0],img:b[2],uid:Date.now()+Math.random()});renderCanvas()}
function renderCanvas(){canvas.innerHTML=assembled.length?'':'<span class="hint">Тут з\'являтимуться твої намистинки ✨</span>';assembled.forEach((b,i)=>{let im=document.createElement('img');im.src=b.img;im.alt=b.name;im.className='placed';im.draggable=true;im.title=b.name;im.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',String(i)));im.addEventListener('click',()=>{assembled.splice(i,1);renderCanvas()});canvas.appendChild(im)});finishArea.classList.add('hidden')}
canvas.addEventListener('dragover',e=>e.preventDefault());canvas.addEventListener('drop',e=>{e.preventDefault();let i=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(i)&&assembled[i]){let b=assembled.splice(i,1)[0];assembled.push(b);renderCanvas()}});
function undoBead(){assembled.pop();renderCanvas()}function clearBeads(){assembled=[];renderCanvas()}
bases.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{selectedBase=b.dataset.base;bases.querySelectorAll('button').forEach(x=>x.style.outline=x===b?'2px solid #e99bb9':'none')}));
function finishKeychain(){if(!assembled.length)return alert('Спочатку додай хоча б одну намистинку 🩷');finishArea.classList.remove('hidden');finishArea.scrollIntoView({behavior:'smooth',block:'nearest'})}
function startKeyOrder(){openOrderForm('keychain')}
function openOrderForm(mode){orderMode=mode;toggleCart(false);orderTitle.textContent=mode==='keychain'?'Замовлення брелока':'Оформлення замовлення';promoField.classList.toggle('hidden',mode!=='keychain');orderOverlay.classList.add('show')}
function closeOrder(){orderOverlay.classList.remove('show')}
orderForm.addEventListener('submit',e=>{e.preventDefault();let f=new FormData(orderForm);let items=orderMode==='catalog'?cart.map(p=>`${p.name} × ${p.qty}`).join(', '):`Індивідуальний брелок; основа: ${selectedBase}; намистинки: ${assembled.map(x=>x.name).join(', ')}`;let lines=[`Вітаю! Хочу оформити замовлення TINORI.`,`Тип: ${orderMode==='keychain'?'брелок':'каталог'}`,`Ім'я: ${f.get('name')}`,`Контакт: ${f.get('contact')}`,`Товари: ${items}`,`Пакування: ${f.get('packing')}`,`Промокод: ${f.get('promo')||'—'}`,`Коментар: ${f.get('comment')||'—'}`];let url='https://t.me/tinori_store?text='+encodeURIComponent(lines.join('\n'));window.open(url,'_blank');closeOrder();alert('Відкриваємо Telegram. Надішли підготовлене повідомлення, щоб продовжити оформлення.');});
function openCabinet(){cabinetContent.innerHTML='<p class="notice">Оберіть тип кабінету.</p>';cabinetOverlay.classList.add('show')};function closeCabinet(){cabinetOverlay.classList.remove('show')}
function customerLookup(){cabinetContent.innerHTML='<div class="form-field"><label>Номер замовлення</label><input id="lookupNum" maxlength="4" inputmode="numeric" placeholder="0000"></div><p class="notice">Перегляд замовлень буде доступний після підключення серверної бази даних.</p><button class="primary" style="width:100%" onclick="alert(\'Потрібне підключення серверної частини.\')">Знайти замовлення</button>'}
function adminLogin(){cabinetContent.innerHTML='<div class="form-field"><label>Пароль адміністратора</label><input type="password" placeholder="Пароль"></div><p class="notice">Адмін-панель потребує захищеної серверної авторизації. Не зберігайте пароль у відкритому HTML-файлі.</p>'}
renderFilters();renderProducts();renderCart();renderBeads();
