/* =========================================================
   NHẠC NỀN
========================================================= */
const bgm = document.getElementById("bgm");

async function tryPlayBgm(){
  if (!bgm) return;
  try{
    bgm.volume = 0.35; // chỉnh âm lượng tại đây
    await bgm.play();
  }catch(e){
    // autoplay có thể bị chặn
  }
}

window.addEventListener("load", tryPlayBgm);
window.addEventListener("pointerdown", () => {
  if (bgm && bgm.paused) tryPlayBgm();
}, { once:true });


/* =========================================================
   TUYẾT RƠI: XA - GẦN (PARALLAX) + TAN KHI CHẠM SÁCH
========================================================= */
const snowCanvas = document.getElementById("snow");
const ctx = snowCanvas ? snowCanvas.getContext("2d") : null;

let flakes = [];
let W = 0, H = 0, DPR = 1;

function rand(min, max){ return Math.random() * (max - min) + min; }

// 3 lớp: 0 (xa), 1 (trung), 2 (gần)
function layerProps(layer){
  if (layer === 0) return { size:[8,14],  vy:[0.20,0.55], vx:[-0.15,0.15], alpha:[0.20,0.45], drift:0.18 };
  if (layer === 1) return { size:[12,20], vy:[0.35,0.90], vx:[-0.22,0.22], alpha:[0.40,0.70], drift:0.28 };
  return               { size:[16,28], vy:[0.55,1.30], vx:[-0.30,0.30], alpha:[0.60,0.95], drift:0.40 };
}

function resizeSnow(){
  if (!snowCanvas || !ctx) return;

  DPR = Math.max(1, window.devicePixelRatio || 1);
  W = window.innerWidth;
  H = window.innerHeight;

  snowCanvas.width  = Math.floor(W * DPR);
  snowCanvas.height = Math.floor(H * DPR);
  snowCanvas.style.width  = W + "px";
  snowCanvas.style.height = H + "px";

  // vẽ theo đơn vị CSS px
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

function spawnFlake(f, fromTop=true){
  const layer = f?.layer ?? (Math.random() < 0.35 ? 0 : (Math.random() < 0.65 ? 1 : 2));
  const p = layerProps(layer);

  const glyph = Math.random() < 0.5 ? "❄" : "✻";
  const size = rand(p.size[0], p.size[1]);
  const vy   = rand(p.vy[0], p.vy[1]);
  const vx   = rand(p.vx[0], p.vx[1]);
  const o    = rand(p.alpha[0], p.alpha[1]);

  return {
    layer,
    x: rand(0, W),
    y: fromTop ? rand(-H, 0) : rand(0, H),
    size,
    baseSize: size,
    vy,
    vx,
    driftAmp: p.drift,
    drift: rand(0, Math.PI * 2),
    rot: rand(0, Math.PI * 2),
    vr: rand(-0.012, 0.012),
    o,
    baseO: o,
    glyph,
    melt: 0 // 0..1
  };
}

function createFlakes(){
  flakes = [];
  // tổng số bông tuyết vừa phải, có chiều sâu
  const total = Math.max(110, Math.floor((W * H) / 14000));

  for (let i=0; i<total; i++){
    flakes.push(spawnFlake(null, false));
  }
}

// lấy rect sách khi overlay đang mở để “tan khi chạm”
function getBookRect(){
  const overlay = document.getElementById("overlay");
  const bw = document.querySelector(".book-wrap");
  if (!overlay || !bw) return null;
  if (!overlay.classList.contains("show")) return null;

  const r = bw.getBoundingClientRect();
  // trả về theo hệ tọa độ canvas (CSS px)
  return { left:r.left, top:r.top, right:r.right, bottom:r.bottom };
}

function insideRect(x,y,rect){
  return rect && x>=rect.left && x<=rect.right && y>=rect.top && y<=rect.bottom;
}

function drawSnow(){
  if (!ctx) return;

  const bookRect = getBookRect();

  ctx.clearRect(0, 0, W, H);

  for (const f of flakes){
    // drift + move
    f.drift += 0.010 + (f.layer * 0.002);
    f.rot   += f.vr;

    f.x += f.vx + Math.sin(f.drift) * f.driftAmp;
    f.y += f.vy;

    // TAN KHI CHẠM SÁCH
    if (insideRect(f.x, f.y, bookRect)){
      // tăng melt nhanh hơn ở lớp gần để rõ hiệu ứng
      f.melt = Math.min(1, f.melt + 0.06 + f.layer * 0.02);
    } else {
      // nếu ra khỏi vùng sách, “hồi” rất nhẹ
      f.melt = Math.max(0, f.melt - 0.01);
    }

    // scale & alpha theo melt
    const scale = 1 - f.melt;             // 1 -> 0
    const sizeNow = Math.max(0.5, f.baseSize * scale);
    const alphaNow = Math.max(0, f.baseO * (1 - f.melt));

    // nếu tan hết -> spawn lại từ trên
    if (f.melt >= 1){
      const nf = spawnFlake(f, true);
      Object.assign(f, nf);
      continue;
    }

    // wrap
    if (f.y > H + 40) Object.assign(f, spawnFlake(f, true));
    if (f.x < -40) f.x = W + 40;
    if (f.x > W + 40) f.x = -40;

    // draw glyph
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);

    ctx.font = `${sizeNow}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = `rgba(255,255,255,${alphaNow})`;
    ctx.fillText(f.glyph, 0, 0);

    ctx.restore();
  }

  requestAnimationFrame(drawSnow);
}

function initSnow(){
  if (!snowCanvas || !ctx) return;
  resizeSnow();
  createFlakes();
  drawSnow();
}

window.addEventListener("resize", () => {
  resizeSnow();
  createFlakes();
});

initSnow();


/* =========================================================
   FLIP BOOK
========================================================= */
const openBookBtn = document.getElementById("openBookBtn"); // ông già Noel
const overlay = document.getElementById("overlay");
const closeBtn = document.getElementById("closeBtn");
const bookWrap = document.querySelector(".book-wrap");
const book = document.getElementById("book");
const pages = [...document.querySelectorAll(".page.flippable")];

let currentIndex = 0;
let isDragging = false;
let dragPage = null;

function updateCentering(){
  const w = bookWrap.getBoundingClientRect().width;
  const shift = (currentIndex > 0) ? (w / 2) : 0;
  bookWrap.style.setProperty("--openShift", `${shift}px`);
}

function updateBackCover(){
  if (currentIndex >= pages.length) book.classList.add("show-back");
  else book.classList.remove("show-back");
}

function refreshStack(){
  pages.forEach((p, idx) => {
    const turned = p.classList.contains("turned");
    p.style.zIndex = turned ? (10 + idx) : (1000 - idx);
  });
}

function syncUI(){
  updateCentering();
  updateBackCover();
  refreshStack();
}

function showOverlay(){
  overlay.classList.add("show");
  syncUI();
}

function hideOverlay(){
  overlay.classList.remove("show");
  currentIndex = 0;

  pages.forEach(p => {
    p.classList.remove("turned","dragging");
    p.style.transform = "";
    p.style.filter = "";
  });

  isDragging = false;
  dragPage = null;
  syncUI();
}

function goNext(){
  if (currentIndex >= pages.length) return;
  pages[currentIndex].classList.add("turned");
  currentIndex++;
  syncUI();
}

function goPrev(){
  if (currentIndex <= 0) return;
  currentIndex--;
  pages[currentIndex].classList.remove("turned");
  syncUI();
}

/* Click ông già Noel -> mở sách + bật nhạc */
openBookBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (bgm && bgm.paused) tryPlayBgm();
  showOverlay();
});

closeBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  hideOverlay();
});

overlay.addEventListener("click", (e) => {
  if (e.target === overlay) hideOverlay();
});

/* Click nửa phải / trái để lật */
bookWrap.addEventListener("click", (e) => {
  if (isDragging) return;
  if (e.target.closest(".close")) return;

  const rect = bookWrap.getBoundingClientRect();
  const x = e.clientX - rect.left;
  if (x > rect.width / 2) goNext();
  else goPrev();
});

/* Drag lật trang */
function setDrag(page, clientX, mode){
  const rect = page.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
  const progress = x / rect.width;
  const angle = -180 * (1 - progress);

  const curl = (Math.abs(angle) / 180) * 10;
  const skew = (mode === "back" ? curl : -curl) * 0.35;

  page.style.transform = `rotateY(${angle}deg) skewY(${skew}deg)`;
  page.style.filter = `brightness(${1 - (Math.abs(angle) / 180) * 0.12})`;
}

pages.forEach((page, i) => {
  page.addEventListener("mousedown", (e) => {
    const canForward = (i === currentIndex);
    const canBack = (i === currentIndex - 1);
    if (!canForward && !canBack) return;

    isDragging = true;
    dragPage = page;
    page.classList.add("dragging");

    if (canBack){
      page.style.transform = "rotateY(-180deg)";
      page.style.filter = "";
    }
    e.preventDefault();
  });
});

window.addEventListener("mousemove", (e) => {
  if (!isDragging || !dragPage) return;

  const index = pages.indexOf(dragPage);
  const forward = (index === currentIndex);
  const back = (index === currentIndex - 1);

  if (forward) setDrag(dragPage, e.clientX, "forward");
  if (back){
    const rect = dragPage.getBoundingClientRect();
    const mirroredX = rect.left + (rect.width - (e.clientX - rect.left));
    setDrag(dragPage, mirroredX, "back");
  }
});

window.addEventListener("mouseup", (e) => {
  if (!isDragging || !dragPage) return;

  const rect = dragPage.getBoundingClientRect();
  const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
  const progress = x / rect.width;

  const index = pages.indexOf(dragPage);
  const forward = (index === currentIndex);
  const back = (index === currentIndex - 1);

  if (forward){
    if (progress < 0.5){
      dragPage.classList.add("turned");
      currentIndex++;
    }
  } else if (back){
    if (progress > 0.5){
      dragPage.classList.remove("turned");
      currentIndex--;
    }
  }

  dragPage.style.transform = "";
  dragPage.style.filter = "";
  dragPage.classList.remove("dragging");
  dragPage = null;
  isDragging = false;

  syncUI();
});

/* INIT */
syncUI();
window.addEventListener("resize", syncUI);
