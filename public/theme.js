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
  if(typeof renderFlash==="function"){const rf=renderFlash;renderFlash=function(){rf();renderNew();renderTicker();cloneFlash();};}
  if(typeof toggleWish==="function"){const tw=toggleWish;toggleWish=function(id){tw(id);renderNew();};}
  // the same Flash Deals belt a second time, in the lower spot (ids stripped so there are no duplicates)
  function cloneFlash(){
    const a=document.getElementById("flashBox"),b=document.getElementById("flashBox2");if(!a||!b)return;
    b.className=a.className;b.hidden=a.hidden;
    b.innerHTML=a.innerHTML.replace(/ id="[^"]*"/g,"");
    b.querySelectorAll("[data-va]").forEach(x=>x.addEventListener("click",()=>setCat(x.dataset.va)));
  }

  // running belt at the top: the newest products as small cards, moving left to right
  function renderTicker(){
    const t=document.querySelector(".ticker"),tr=t&&t.querySelector(".tk-track");
    if(!tr||typeof PRODUCTS==="undefined")return;
    let list=PRODUCTS.slice().sort((a,b)=>b.id-a.id).slice(0,10);
    if(!list.length)return;                       // no products yet: keep the text belt
    let base=list.slice();while(base.length<8)base=base.concat(list);
    const one=p=>{
      const o=Number(p.old_price)||0;
      return '<div class="tk-card" onclick="openDetail('+p.id+')"><div class="tk-img">'
        +(p.image?'<img src="'+p.image+'" alt="" loading="lazy">':esc(p.name.charAt(0)))+'<b>NEW</b></div>'
        +'<div class="tk-info"><div class="tk-n">'+esc(p.name)+'</div><div class="tk-p">Rs. '+fmt(p.price)+(o>p.price?'<s>'+fmt(o)+'</s>':'')+'</div></div></div>';
    };
    const html=base.map(one).join("");
    tr.innerHTML=html+html;                       // doubled so the loop has no gap
    tr.style.animationDuration=Math.max(18,base.length*3.5)+"s";
    t.classList.add("prod");
  }

  // Category cards with no photo yet: New Arrivals takes the newest product photo, the rest show an icon
  const ICON={dresses:"👗",phone:"📱",toys:"🧸",electric:"💡",umbrella:"☂️",bags:"👜",school:"📚",new:"✨",men:"👔",women:"👚"};
  function fillCats(){
    document.querySelectorAll(".circs button[data-circ]").forEach(b=>{
      const c=b.dataset.circ,cp=b.querySelector(".cp");if(!cp||c==="flash")return;
      if(!cp.style.backgroundImage&&c==="new"&&typeof PRODUCTS!=="undefined"){
        const p=PRODUCTS.slice().sort((x,y)=>y.id-x.id).find(x=>x.image);
        if(p)cp.style.backgroundImage='url("'+p.image+'")';
      }
      const empty=!cp.style.backgroundImage;
      cp.classList.toggle("noimg",empty);
      if(empty)cp.dataset.ic=ICON[c]||"🛍️";
    });
  }
  if(typeof renderCircs==="function"){const rc=renderCircs;renderCircs=function(){rc();fillCats();setTimeout(fillCats,1500);setTimeout(fillCats,4000);};}
  fillCats();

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

// 10% offer strip: only for visitors who are not signed in (index.html hides it on load; this also covers signing in without a reload)
(function(){
  const p=document.getElementById("promo2");if(!p)return;
  const check=()=>{let t="";try{t=localStorage.getItem("maxstyle_token")||"";}catch(e){}p.style.display=t?"none":"";};
  check();
  window.addEventListener("focus",check);
  window.addEventListener("storage",check);
  document.addEventListener("visibilitychange",check);
})();
