
document.addEventListener("DOMContentLoaded", async () => {
 const token=sessionStorage.getItem("tinori-admin-token");
 const msg=document.querySelector("#admin-state");
 if(!token){msg.textContent="Потрібно увійти через сторінку особистого кабінету.";return;}
 const api=window.TINORI_API_URL||"";
 if(!api){msg.textContent="Cloudflare API ще не налаштовано.";return;}
 try{
  const r=await fetch(api+"/api/admin/orders",{headers:{Authorization:"Bearer "+token}});
  const d=await r.json();if(!r.ok)throw new Error(d.error||"Немає доступу");
  msg.textContent="Вхід підтверджено. Замовлень: "+d.orders.length;
 }catch(e){msg.textContent=e.message;}
});
