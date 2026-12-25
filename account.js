(()=>{
const API=(window.TINORI_ORDER_API||'').replace(/\/$/,'');
const $=s=>document.querySelector(s);
const statuses=['Новий','Підтверджений','Виконується','Відправлений','Завершений'];
let token=sessionStorage.getItem('tinori_admin_token')||'';
function note(el,msg){if(el)el.textContent=msg}
function date(v){try{return new Date(v).toLocaleString('uk-UA')}catch{return v||'—'}}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function showAdmin(){
  $('#adminLogin').hidden=true;
  $('#adminDashboard').hidden=false;
  $('#adminNote').textContent='';
  $('#adminPanel h2').textContent='Панель адміністратора';
}
function showLogin(){
  $('#adminLogin').hidden=false;
  $('#adminDashboard').hidden=true;
  $('#adminPanel h2').textContent='Вхід адміністратора';
}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));
  $('#customerPanel').hidden=b.dataset.tab!=='customer';
  $('#adminPanel').hidden=b.dataset.tab!=='admin';
}));
$('#customerLookup').addEventListener('submit',async e=>{
  e.preventDefault();const id=new FormData(e.target).get('orderId').trim();
  const n=$('#customerNote'),out=$('#customerResult');out.innerHTML='';
  if(!API){note(n,'Підключення сервера замовлень ще не налаштовано.');return}
  note(n,'Шукаємо замовлення…');
  try{const r=await fetch(`${API}/order?id=${encodeURIComponent(id)}`);const d=await r.json();if(!r.ok)throw Error(d.error||'Замовлення не знайдено');
    const o=d.order;const items=(o.items||[]).map(x=>`<li>${esc(x.name)} × ${Number(x.quantity)||1} — ${Number(x.price)||0} грн</li>`).join('');
    out.innerHTML=`<div class="order-result"><p class="eyebrow">ЗАМОВЛЕННЯ #${esc(d.orderId)}</p><h3>${esc(o.status||'Новий')}</h3><p>Дата: ${esc(date(d.createdAt))}</p><p>Пакування: ${esc(o.packing||'—')}</p>${o.comment?`<p>Коментар: ${esc(o.comment)}</p>`:''}<ul>${items}</ul></div>`;note(n,'');
  }catch(err){note(n,err.message)}
});
$('#adminLogin').addEventListener('submit',async e=>{
  e.preventDefault();const n=$('#adminNote');
  if(!API){note(n,'Підключення сервера замовлень ще не налаштовано.');return}
  note(n,'Перевіряємо пароль…');
  try{
    const password=new FormData(e.target).get('password');
    const r=await fetch(`${API}/admin/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})});
    const d=await r.json();if(!r.ok)throw Error(d.error||'Не вдалося увійти');
    token=d.token;sessionStorage.setItem('tinori_admin_token',token);e.target.reset();
    showAdmin();await loadOrders();
  }catch(err){note(n,err.message)}
});
async function loadOrders(){
  const box=$('#adminOrders');box.innerHTML='<p class="form-note">Завантажуємо замовлення…</p>';
  try{
    const r=await fetch(`${API}/admin/orders`,{headers:{Authorization:`Bearer ${token}`}});const d=await r.json();
    if(!r.ok)throw Error(d.error||'Сесія завершилась');
    if(!Array.isArray(d.orders)||!d.orders.length){box.innerHTML='<p class="empty-cart">Замовлень поки немає.</p>';return}
    box.innerHTML='<h3 class="orders-title">Усі замовлення</h3>'+d.orders.map(o=>{
      const payload=o.payload||{};const items=(payload.items||[]).map(x=>`${esc(x.name)} × ${Number(x.quantity)||1}`).join(', ');
      return `<article class="admin-order"><div><b>#${esc(o.id)}</b><span>${esc(date(o.created_at))}</span></div><p>${esc(payload.name||'')} · ${esc(payload.contact||'')}</p><p>${items||'—'}</p><label>Статус<select data-status-id="${esc(o.id)}">${statuses.map(s=>`<option ${s===(payload.status||'Новий')?'selected':''}>${s}</option>`).join('')}</select></label><button class="btn btn-light full" data-save-status="${esc(o.id)}">Зберегти статус</button></article>`
    }).join('');
    box.querySelectorAll('[data-save-status]').forEach(b=>b.addEventListener('click',()=>saveStatus(b.dataset.saveStatus,b)));
  }catch(err){
    box.innerHTML=`<p class="form-note">${esc(err.message)}</p>`;
    if(/увійти|сесія/i.test(err.message)){logout(false)}
  }
}
async function saveStatus(id,b){
  const sel=$(`[data-status-id="${CSS.escape(id)}"]`);if(!sel)return;b.disabled=true;
  try{const r=await fetch(`${API}/admin/orders/${encodeURIComponent(id)}`,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({status:sel.value})});const d=await r.json();if(!r.ok)throw Error(d.error||'Не вдалося зберегти');b.textContent='Збережено ✓';setTimeout(()=>{b.textContent='Зберегти статус'},1300)}
  catch(err){b.textContent=err.message}finally{b.disabled=false}
}
function logout(showMessage=true){token='';sessionStorage.removeItem('tinori_admin_token');$('#adminOrders').innerHTML='';showLogin();if(showMessage)note($('#adminNote'),'Ви вийшли з кабінету.')}
$('#adminLogout')?.addEventListener('click',()=>logout());
if(token){showAdmin();$('#adminPanel').hidden=false;$('#customerPanel').hidden=true;document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab==='admin'));loadOrders()}
})();
