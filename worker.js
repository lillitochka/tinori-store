// Cloudflare Worker template. Configure secrets TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID,
// bind a D1 database as DB, and set ALLOWED_ORIGIN to your GitHub Pages URL.
export default { async fetch(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = env.ALLOWED_ORIGIN || 'https://lillitochka.github.io';
  const headers = {'Access-Control-Allow-Origin': origin === allowed ? origin : allowed,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'};
  if (request.method === 'OPTIONS') return new Response(null,{headers});
  if (request.method !== 'POST') return Response.json({error:'Method not allowed'},{status:405,headers});
  if (origin && origin !== allowed) return Response.json({error:'Origin not allowed'},{status:403,headers});
  try {
    const data = await request.json();
    if (!data || !['catalog','keychain'].includes(data.type) || !data.name || !data.contact) return Response.json({error:'Перевірте обов’язкові поля.'},{status:400,headers});
    let orderId='';
    for(let i=0;i<80;i++){
      const candidate=String(1+Math.floor(Math.random()*9999)).padStart(4,'0');
      try { await env.DB.prepare('INSERT INTO orders (id, created_at, payload) VALUES (?, ?, ?)').bind(candidate,new Date().toISOString(),JSON.stringify(data)).run(); orderId=candidate; break; }
      catch(e){ if(!String(e).toLowerCase().includes('unique')) throw e; }
    }
    if(!orderId) throw new Error('Не вдалося створити номер замовлення. Спробуйте ще раз.');
    const details=[`Замовлення TINORI #${orderId}`,`Тип: ${data.type==='keychain'?'Брелок':'Каталог'}`,`Ім’я: ${data.name}`,`Контакт: ${data.contact}`,`Пакування: ${data.packing||'—'}`,`Промокод: ${data.promo||'—'}`,`Коментар: ${data.comment||'—'}`];
    if(data.hardware) details.push(`Кріплення: ${{carabiner:'Карабін',ring:'Кільце',chain:'Ланцюжок',base:'Основа для брелока'}[data.hardware] || data.hardware}`);
    if(data.beads?.length) details.push('Намистинки: '+data.beads.map(x=>x.name).join(', '));
    if(data.items?.length) details.push('Товари: '+data.items.map(x=>`${x.name} × ${x.quantity}`).join('; '));
    const caption=details.join('\n').slice(0,1000);
    const api=`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}`;
    if(data.preview){
      const bytes=Uint8Array.from(atob(data.preview),c=>c.charCodeAt(0));const fd=new FormData();fd.append('chat_id',env.TELEGRAM_CHAT_ID);fd.append('photo',new Blob([bytes],{type:'image/png'}),'tinori-keychain.png');fd.append('caption',caption);
      const sent=await fetch(api+'/sendPhoto',{method:'POST',body:fd});if(!sent.ok)throw new Error('Telegram не прийняв фото замовлення.');
    } else {const sent=await fetch(api+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text:caption})});if(!sent.ok)throw new Error('Telegram не прийняв замовлення.');}
    return Response.json({ok:true,orderId},{headers});
  } catch(e){ return Response.json({error:e.message||'Помилка сервера.'},{status:500,headers}); }
}};
