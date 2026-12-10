// ---- MAX STYLE home page theme: bottom-nav helpers, category row, offer/new badges, 3-column offer row ----
(function(){
  const $=s=>document.querySelector(s);

  // ===== bottom nav: Cart opens the cart (the header cart button is hidden), badge mirrors it, gold pill follows the last tap =====
  const nc=$("#navCart"),cb=$("#cartBtn"),cnt=$("#cnt"),ncnt=$("#ncnt");
  if(nc&&cb)nc.addEventListener("click",()=>cb.click());
  if(cnt&&ncnt){const sync=()=>{ncnt.textContent=cnt.textContent;};sync();new MutationObserver(sync).observe(cnt,{childList:true,characterData:true,subtree:true});}
  const nav=document.querySelectorAll(".bn button");
  nav.forEach(b=>b.addEventListener("click",()=>nav.forEach(x=>x.classList.toggle("on",x===b))));


  // ===== Home button: scroll to the very top of the page =====
  const homeBtn=$('.bn [data-go="top"]');
  if(homeBtn)homeBtn.addEventListener("click",e=>{
    e.stopImmediatePropagation();
    nav.forEach(x=>x.classList.toggle("on",x===homeBtn));
    if(typeof hideDrawers==="function")hideDrawers();
    window.scrollTo({top:0,behavior:"smooth"});
  },true);

  // ===== category row: a category without a photo gets an icon =====
  const ICON={dresses:"👗",bags:"👜",shoes:"👟",phone:"🎧",men:"👔",toys:"🧸",electric:"🔌",umbrella:"☂️",school:"🎒",new:"✨",all:"🛍️"};
  function fillCats(){
    document.querySelectorAll(".circs button[data-circ]").forEach(b=>{
      const c=b.dataset.circ,cp=b.querySelector(".cp");if(!cp||c==="flash")return;
      const empty=!cp.style.backgroundImage;
      cp.classList.toggle("noimg",empty);
      if(empty)cp.dataset.ic=ICON[c]||"🛍️";
    });
  }
  if(typeof renderCircs==="function"){const rc=renderCircs;renderCircs=function(){rc();fillCats();setTimeout(fillCats,1500);setTimeout(fillCats,4000);};}
  fillCats();

  // "Shoes" is not a category in the shop data, so it searches the product names for "shoe".
  // The search is cleared again as soon as any other category is opened.
  let shoeSearch=false;
  const sc=setCat;
  setCat=function(c){
    if(shoeSearch){term="";const q=$("#q");if(q)q.value="";}
    shoeSearch=false;
    sc(c);
  };
  const q=$("#q");if(q)q.addEventListener("input",()=>{shoeSearch=false;});
  const row=$(".circs");
  if(row)row.addEventListener("click",e=>{
    if(!e.target.closest('[data-circ="shoes"]'))return;
    e.stopPropagation();
    setCat("all");term="shoe";if(q)q.value="shoe";shoeSearch=true;renderGrid();
  },true);

  // ===== product grid: OFFER badge on discounted products; on the home view the first 3 offers form a row of 3 =====
  const pid=c=>{const m=/openDetail\((\d+)\)/.exec(c.getAttribute("onclick")||"");return m?+m[1]:0;};
  const isOffer=p=>!!Number(p.offer)||Number(p.old_price)>Number(p.price);
  // put the offer cards back into the grid (used before the row is built again)
  function unwrapOffers(g){
    g.querySelectorAll(".offtrack .dup").forEach(n=>n.remove());
    const row=g.querySelector(".offrow");
    if(row){row.querySelectorAll(".card").forEach(c=>g.insertBefore(c,row));row.remove();}
  }
  function decorate(){
    const g=$("#grid");if(!g||typeof PRODUCTS==="undefined")return;
    unwrapOffers(g);
    const home=cat==="all"&&!term&&!onlyWish;
    document.body.classList.toggle("filtered",!home);
    g.classList.remove("home3");
    const byId=new Map(PRODUCTS.map(p=>[p.id,p]));
    // % off from the old price and the real price ("30% OFF"); "OFFER" when no old price was set
    const pctOf=p=>{const o=Number(p.old_price)||0,n=Number(p.price)||0;return o>n&&n>=0?Math.round((o-n)*100/o):0;};
    const offers=[],belt=[];
    g.querySelectorAll(".card").forEach(c=>{
      c.classList.remove("c3");
      const p=byId.get(pid(c));if(!p)return;
      if(isOffer(p)){
        let s=c.querySelector(".off");
        if(!s){s=document.createElement("span");s.className="off";c.insertBefore(s,c.firstChild);}
        s.textContent=pctOf(p)>0?pctOf(p)+"% OFF":"OFFER";
        offers.push(c);
      }
      if(Number(p.feat_order)>0)belt.push([Number(p.feat_order),c]);
    });
    // home view: the running belt = the products that got a "Belt position" (1-15) in the admin, in that order.
    // No product has a position yet: the offers run instead. The row is repeated so it loops without a gap.
    const chosen=belt.length?belt.sort((a,b)=>a[0]-b[0]).slice(0,15).map(e=>e[1]):offers.slice(0,15);
    if(home&&chosen.length>=1){
      const first=chosen;
      const row=document.createElement("div");row.className="offrow";
      const track=document.createElement("div");track.className="offtrack";
      const half=[];
      // no NEW label on the belt
      first.forEach(c=>{c.querySelectorAll(".new").forEach(n=>n.remove());c.classList.add("c3");track.appendChild(c);half.push(c);});
      const dup=c=>{const d=c.cloneNode(true);d.classList.add("dup");d.setAttribute("aria-hidden","true");return d;};
      // with only 1-2 products, repeat them until one set is at least 3 cards wide
      for(let k=0;half.length<3;k++){const d=dup(first[k%first.length]);track.appendChild(d);half.push(d);}
      half.slice().forEach(c=>track.appendChild(dup(c)));
      track.style.setProperty("--off-dur",(half.length*4)+"s");
      row.appendChild(track);
      g.insertBefore(row,g.firstChild);
      g.classList.add("home3");
    }
  }
  if(typeof renderGrid==="function"){const rg=renderGrid;renderGrid=function(){rg();decorate();};}
  decorate();
})();
