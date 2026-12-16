// 光迹 · 无限画布摄影展示
// 作品数据：[文件名, 标题, 地点, 年份, 宽比, 高比]
const WORKS = [
  ["mountain-dawn", "云海之上", "四川 · 贡嘎山", "2024", 3, 2],
  ["city-rain", "雨夜独行", "日本 · 大阪", "2023", 3, 2],
  ["sea-rocks", "潮汐", "冰岛 · 维克", "2022", 3, 2],
  ["portrait-window", "窗边", "浙江 · 杭州", "2025", 2, 3],
  ["desert-dunes", "沙脊", "内蒙古 · 巴丹吉林", "2023", 3, 2],
  ["old-alley", "弄堂早晨", "上海 · 虹口", "2022", 3, 2],
  ["forest-light", "林间光束", "云南 · 普洱", "2024", 2, 3],
  ["portrait-fisherman", "老渔人", "福建 · 霞浦", "2021", 2, 3],
  ["metro-geometry", "螺旋", "深圳 · 南山", "2024", 3, 2],
  ["tea-hands", "新茶", "浙江 · 龙井村", "2025", 3, 2],
  ["lake-boat", "无声", "新疆 · 喀纳斯", "2023", 3, 2],
  ["hero", "晨雾 · 皖南群山", "N 30°08′ E 118°10′", "", 3, 2],
];

const CELL = 560, GAP = 340, COLS = 4;
const stage = document.getElementById("stage");
const world = document.getElementById("world");
const caption = document.getElementById("caption");
const hint = document.getElementById("hint");
const nav = document.getElementById("nav");

// 排布作品
let cells = WORKS.map((w, i) => {
  const col = i % COLS, row = Math.floor(i / COLS);
  const wide = w[4] > w[5];
  const pw = wide ? CELL : CELL * 0.62;
  const ph = pw * w[5] / w[4];
  const x = col * (CELL + GAP) + (CELL - pw) / 2;
  const y = row * (CELL + GAP) + (CELL - ph) / 2;
  const fig = document.createElement("figure");
  fig.className = "work";
  fig.style.cssText = `left:${x}px;top:${y}px;width:${pw}px;height:${ph}px`;
  fig.setAttribute("role", "img");
  fig.setAttribute("aria-label", `${w[1]}，${w[2]}`);
  const img = document.createElement("img");
  img.src = `photos/${w[0]}.webp`;
  img.alt = w[1];
  img.draggable = false;
  fig.appendChild(img);
  world.appendChild(fig);
  return { name: w[0], title: w[1], place: w[2], year: w[3], bigSrc: `photos/${w[0]}-large.webp`, x, y, w: pw, h: ph, img, big: false };
});
const WORLD_W = COLS * (CELL + GAP) - GAP;
let WORLD_H = Math.ceil(WORKS.length / COLS) * (CELL + GAP) - GAP;

// 视图状态
let scale = 1, tx = 0, ty = 0;
let target = null; // 动画目标 {scale, tx, ty}
let focusIdx = -1;

function apply() {
  world.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
}
function homeView() {
  const s = Math.min(innerWidth / (WORLD_W + 240), innerHeight / (WORLD_H + 240), 0.62);
  return { scale: s, tx: (innerWidth - WORLD_W * s) / 2, ty: (innerHeight - WORLD_H * s) / 2 };
}
function flyTo(t) { target = t; }
function tick() {
  if (target) {
    const k = 0.09;
    scale += (target.scale - scale) * k;
    tx += (target.tx - tx) * k;
    ty += (target.ty - ty) * k;
    if (Math.abs(target.scale - scale) < 0.0005 &&
        Math.abs(target.tx - tx) < 0.5 && Math.abs(target.ty - ty) < 0.5) {
      ({ scale, tx, ty } = target); target = null;
    }
    apply();
  }
  requestAnimationFrame(tick);
}

function focusOn(i) {
  focusIdx = i;
  const c = cells[i];
  if (!c.big) {
    c.big = true;
    const bi = new Image();
    bi.onload = () => { c.img.src = bi.src; };
    bi.src = c.bigSrc;
  }
  const s = Math.min(innerWidth * 0.82 / c.w, innerHeight * 0.68 / c.h);
  flyTo({ scale: s, tx: innerWidth / 2 - (c.x + c.w / 2) * s, ty: innerHeight * 0.46 - (c.y + c.h / 2) * s });
  caption.querySelector(".cap-year").textContent = c.year;
  caption.querySelector(".cap-title").textContent = c.title;
  caption.querySelector(".cap-place").textContent = c.place;
  caption.hidden = false;
  requestAnimationFrame(() => caption.classList.add("show"));
  nav.classList.add("faded");
  hint.classList.add("gone");
}
function unfocus() {
  focusIdx = -1;
  caption.classList.remove("show");
  nav.classList.remove("faded");
  flyTo(homeView());
}

// 拖动 + 点击判定
let drag = null, moved = 0;
const pointers = new Map();
let pinchDist = 0;

stage.addEventListener("pointerdown", e => {
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) { drag = { x: e.clientX, y: e.clientY }; moved = 0; }
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
  }
  target = null;
  stage.classList.add("dragging");
});
stage.addEventListener("pointermove", e => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDist > 0) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinchDist);
    pinchDist = d; moved = 99;
    return;
  }
  if (!drag) return;
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
  moved += Math.abs(dx) + Math.abs(dy);
  tx += dx; ty += dy;
  apply();
});
function endPointer(e) {
  const wasClick = pointers.size === 1 && moved < 6;
  pointers.delete(e.pointerId);
  if (pointers.size === 0) { drag = null; stage.classList.remove("dragging"); }
  if (wasClick) handleClick(e.clientX, e.clientY);
}
stage.addEventListener("pointerup", endPointer);
stage.addEventListener("pointercancel", endPointer);

function handleClick(cx, cy) {
  const wx = (cx - tx) / scale, wy = (cy - ty) / scale;
  const i = cells.findIndex(c => wx >= c.x && wx <= c.x + c.w && wy >= c.y && wy <= c.y + c.h);
  if (i >= 0 && i !== focusIdx) focusOn(i);
  else if (focusIdx >= 0) unfocus();
  hint.classList.add("gone");
}

function zoomAt(cx, cy, factor) {
  const ns = Math.min(3, Math.max(0.12, scale * factor));
  const k = ns / scale;
  tx = cx - (cx - tx) * k;
  ty = cy - (cy - ty) * k;
  scale = ns;
  apply();
}
stage.addEventListener("wheel", e => {
  e.preventDefault();
  target = null;
  zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016));
  hint.classList.add("gone");
}, { passive: false });

addEventListener("keydown", e => {
  if (e.key === "Escape" && focusIdx >= 0) unfocus();
  if (focusIdx >= 0 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    const n = (focusIdx + (e.key === "ArrowRight" ? 1 : -1) + cells.length) % cells.length;
    focusOn(n);
  }
});
document.getElementById("nav-home").addEventListener("click", e => {
  e.preventDefault(); unfocus();
});
addEventListener("resize", () => { if (focusIdx < 0) flyTo(homeView()); });

// 初始视图
({ scale, tx, ty } = homeView());
apply();
tick();
setTimeout(() => hint.classList.add("gone"), 6000);


// R2 上传的作品：拉取后追加到画布
fetch("/api/works").then(r => r.json()).then(({ works }) => {
  if (!works || !works.length) return;
  works.forEach(w => {
    const i = cells.length;
    const [rw, rh] = String(w.ratio || "3:2").split(":").map(Number);
    const wide = rw > rh;
    const pw = wide ? CELL : CELL * 0.62;
    const ph = pw * rh / rw;
    const col = i % COLS, row = Math.floor(i / COLS);
    const x = col * (CELL + GAP) + (CELL - pw) / 2;
    const y = row * (CELL + GAP) + (CELL - ph) / 2;
    const fig = document.createElement("figure");
    fig.className = "work";
    fig.style.cssText = `left:${x}px;top:${y}px;width:${pw}px;height:${ph}px`;
    const img = document.createElement("img");
    img.src = `/img/works/${w.id}/small.webp`;
    img.alt = w.title; img.draggable = false;
    fig.appendChild(img); world.appendChild(fig);
    cells.push({ name: w.id, title: w.title, place: w.place, year: w.year,
      bigSrc: `/img/works/${w.id}/big.webp`, x, y, w: pw, h: ph, img, big: false });
  });
  WORLD_H = Math.ceil(cells.length / COLS) * (CELL + GAP) - GAP;
  if (focusIdx < 0) flyTo(homeView());
}).catch(() => {});
