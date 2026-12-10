// Home page: the category bar (the boxes chosen in the admin + "All" at the end) and the scroll-to-top arrow.
(function () {
  const NAMES = { dresses: "Dresses", phone: "Accessories", toys: "Toys", electric: "Electrical", umbrella: "Umbrellas", bags: "Bags", school: "School", new: "New" };
  const ORDER = ["dresses", "phone", "toys", "electric", "umbrella", "bags", "school", "new"];
  const DEF = { dresses: 1, phone: 2, toys: 3, electric: 4, umbrella: 5 };   // until the admin saves an order
  const row = document.querySelector(".circs");

  if (row) {
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem("maxstyle_catbar") || "null"); } catch (e) {}
    if (!cfg || typeof cfg !== "object") cfg = DEF;

    const keysFrom = c => ORDER.filter(k => Number(c[k]) >= 1 && Number(c[k]) <= 5).sort((a, b) => Number(c[a]) - Number(c[b]));
    function render(c) {
      row.querySelectorAll("button:not(.fs)").forEach(b => b.remove());
      row.insertAdjacentHTML("beforeend", keysFrom(c).concat("all").map(k =>
        '<button type="button" data-circ="' + k + '"><i class="cp"></i><span>' + (k === "all" ? "All" : NAMES[k]) + "</span></button>").join(""));
      if (typeof renderCircs === "function") { try { renderCircs(); } catch (e) {} }   // puts the photos in
    }
    render(cfg);

    fetch("/api/catbar", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(d => {
      if (!d || typeof d !== "object") return;
      const s = JSON.stringify(d);
      try { localStorage.setItem("maxstyle_catbar", s); } catch (e) {}
      if (s !== JSON.stringify(cfg)) { cfg = d; render(cfg); }
    }).catch(() => {});

    row.addEventListener("click", e => {
      const b = e.target.closest("button[data-circ]");
      if (!b) return;
      const k = b.dataset.circ;
      if (k === "flash") return;   // handled in shop2.js
      if (k === "dresses" && typeof openDressSheet === "function") openDressSheet();
      else if (typeof setCat === "function") setCat(k);
    });
  }

  // scroll-to-top arrow: appears as soon as the page is scrolled a little
  const t = document.getElementById("toTop");
  if (t) {
    const upd = () => t.classList.toggle("on", (window.pageYOffset || document.documentElement.scrollTop || 0) > 100);
    window.addEventListener("scroll", upd, { passive: true });
    upd();
    t.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }
})();
