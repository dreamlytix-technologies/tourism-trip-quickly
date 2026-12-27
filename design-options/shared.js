// Light/dark for all three samples, and a small bar to move between them.
(()=>{const r=document.documentElement,q=new URLSearchParams(location.search).get("mode");
r.dataset.mode=q||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
addEventListener("DOMContentLoaded",()=>{
  document.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=()=>{r.dataset.mode=r.dataset.mode==="dark"?"light":"dark"});
  const here=location.pathname.split("/").pop(),n=document.createElement("nav");n.setAttribute("aria-label","Design samples");
  n.style.cssText="position:fixed;left:50%;bottom:14px;translate:-50% 0;z-index:99;display:flex;gap:4px;padding:5px;border-radius:12px;background:#000d;font:600 14px/1 system-ui;white-space:nowrap";
  n.innerHTML=[["1-window-seat.html","1 Window seat"],["2-big-picture.html","2 Big picture"],["3-himalaya-to-sea.html","3 To the sea"]].map(([h,t])=>`<a href="${h}" style="padding:10px 12px;border-radius:8px;text-decoration:none;color:${h===here?"#000":"#fff"};background:${h===here?"#fff":"none"}">${t}</a>`).join("");
  document.body.append(n)});})();
window.stay=matchMedia("(prefers-reduced-motion: reduce)").matches;
