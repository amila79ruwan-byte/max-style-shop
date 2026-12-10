// "Follow us" icons: shown at the bottom of the page and at the bottom of the side menu.
// The links are set in the admin (Settings > Home banners > Social media links). An icon with no link is not shown.
// WhatsApp uses the shop number from shop.js unless the admin gives another link.
(function () {
  const ICONS = {
    facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c0 2.5 2 4.5 4.5 4.5"/>',
    youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5l5 2.5-5 2.5z"/>',
    whatsapp: '<path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z"/>'
  };
  const NAMES = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", whatsapp: "WhatsApp" };
  const ORDER = ["facebook", "instagram", "tiktok", "youtube", "whatsapp"];
  const wa = "https://wa.me/" + (typeof WHATSAPP !== "undefined" ? WHATSAPP : "");

  function show(links) {
    const items = ORDER.filter(k => links && k in links).map(k => [k, k === "whatsapp" && !links[k] ? wa : links[k]])
      .filter(([k, u]) => /^https:\/\//i.test(u) && (k !== "whatsapp" || /\d/.test(u)));
    if (!items.length) return;
    const html = '<div class="follow">Follow us<div class="fo">' + items.map(([k, u]) =>
      '<a href="' + String(u).replace(/"/g, "&quot;") + '" target="_blank" rel="noopener" aria-label="' + NAMES[k] + '"><svg viewBox="0 0 24 24">' + ICONS[k] + "</svg></a>").join("") + "</div></div>";
    document.querySelectorAll("#contact .follow, #menu .follow").forEach(n => n.remove());
    const foot = document.getElementById("contact"), menu = document.getElementById("menu");
    if (foot) foot.insertAdjacentHTML("afterbegin", html);
    if (menu) menu.insertAdjacentHTML("beforeend", html);
  }

  fetch("/api/sociallinks", { cache: "no-store" })
    .then(r => r.ok ? r.json() : { whatsapp: "" })
    .catch(() => ({ whatsapp: "" }))
    .then(show);
})();
