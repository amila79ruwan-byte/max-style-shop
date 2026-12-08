// ---- MAX STYLE theme: New Items strip, View All buttons, bottom-nav cart + active state ----
(function(){
  // New Items: the 6 newest products, with a NEW tab and a wishlist heart
  function renderNew(){
    const box=document.getElementById("newBox"),g=document.getElementById("newGrid");
    if(!box||!g||typeof PRODUCTS==="undefined")return;
    const list=PRODUCTS.slice().sort((a,b)=>b.id-a.id).slice(0,6);
    box.hidden=!list.length;
    g.innerHTML=list.map(p=>{
      const o=Number(p.old_price)||0,on=wish.has(p.id);
      return '<div class="ni" onclick="openDetail('+p.id+')"><span class="tag">NEW</span>'
        +'<button class="heart'+(on?" on":"")+'" onclick="event.stopPropagation();toggleWish('+p.id+')" aria-label="Wishlist"><svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg></button>'
        +'<div class="ip">'+(p.image?'<img src="'+p.image+'" alt="" loading="lazy">':esc(p.name.charAt(0)))+'</div>'
        +'<div class="nn">'+esc(p.name)+'</div><div class="nr">Rs. '+fmt(p.price)+(o>p.price?'<s>'+fmt(o)+'</s>':'')+'</div></div>';
    }).join("");
  }
  // run after the products load (shop3.js calls renderFlash then) and after every wishlist change
  if(typeof renderFlash==="function"){const rf=renderFlash;renderFlash=function(){rf();renderNew();};}
  if(typeof toggleWish==="function"){const tw=toggleWish;toggleWish=function(id){tw(id);renderNew();};}
  renderNew();

  // View All buttons
  document.querySelectorAll("[data-va]").forEach(b=>b.addEventListener("click",()=>{
    const v=b.dataset.va;
    if(v==="menu"){const m=document.getElementById("menuBtn");if(m)m.click();}
    else setCat(v);
  }));

  // bottom-nav Cart opens the cart; its badge mirrors the header badge
  const nc=document.getElementById("navCart"),cb=document.getElementById("cartBtn"),cnt=document.getElementById("cnt"),ncnt=document.getElementById("ncnt");
  if(nc&&cb)nc.addEventListener("click",()=>cb.click());
  if(cnt&&ncnt){const sync=()=>{ncnt.textContent=cnt.textContent;};sync();new MutationObserver(sync).observe(cnt,{childList:true,characterData:true,subtree:true});}

  // gold pill follows the last tapped nav button
  const nav=document.querySelectorAll(".bn button");
  nav.forEach(b=>b.addEventListener("click",()=>{nav.forEach(x=>x.classList.toggle("on",x===b));}));
})();
