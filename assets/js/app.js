// ===== CONFIG =====
const DEBUG = true;         // ponlo a false para feria
const RESET_TIME = 60000;   // 1 minuto
const FADE_MS = 650;        // igual que CSS

let baseDatos = window.PRODUCTOS || {};
let idiomaActual = localStorage.getItem("idiomaMesa") || "en";
let ultimoCodigoMostrado = null;

let buffer = "";
let tScan;
let resetTimer;

// ===== TEXTOS UI (solo ES/EN) =====
const i18n = {
  es: {
    langTitle: "IDIOMA",
    scanSub: "Acerca el código al escáner",
    kicker: "PRODUCTO",
    brand: "Marca",
    finish: "Acabado",
    usage: "Uso"
  },
  en: {
    langTitle: "LANGUAGE",
    scanSub: "Place the code near the scanner",
    kicker: "PRODUCT",
    brand: "Brand",
    finish: "Finish",
    usage: "Usage"
  }
};

function txt(value){
  if(value && typeof value === "object"){
    return value[idiomaActual] || value.en || value.es || Object.values(value)[0] || "";
  }
  return value ?? "";
}

// ===== FADE =====
function fadeOut(){
  const stage = document.getElementById("stage");
  stage.classList.remove("fade-in");
  stage.classList.add("fade-out");
}
function fadeIn(){
  const stage = document.getElementById("stage");
  stage.classList.remove("fade-out");
  stage.classList.add("fade-in");
}
function withFade(fn){
  fadeOut();
  setTimeout(() => { fn(); fadeIn(); }, FADE_MS);
}

// ===== UI HELPERS =====
function setActiveLangButtons(){
  document.querySelectorAll(".langbtn").forEach(btn=>{
    btn.classList.toggle("active", btn.dataset.lang === idiomaActual);
  });
}

function applyLanguage(){
  const t = i18n[idiomaActual] || i18n.en;
  document.getElementById("langTitle").textContent = t.langTitle;
  document.getElementById("scanSub").textContent = t.scanSub;

  // Si el panel está visible, también actualiza labels
  document.getElementById("kicker").textContent = t.kicker;
  document.getElementById("lblMarca").textContent = t.brand;
  document.getElementById("lblAcabado").textContent = t.finish;
  document.getElementById("lblUso").textContent = t.usage;

  setActiveLangButtons();

  // Si hay producto mostrado, re-render para idioma
  if(ultimoCodigoMostrado) renderProduct(ultimoCodigoMostrado);
}

function showIdle(){
  ultimoCodigoMostrado = null;
  document.getElementById("idle").classList.remove("hidden");
  document.getElementById("panel").classList.add("hidden");

  // reset image por si venías del panel
  const img = document.getElementById("bote");
  if(img) img.src = "assets/img/bote_default.png";
}

function showPanel(){
  document.getElementById("idle").classList.add("hidden");
  document.getElementById("panel").classList.remove("hidden");
}

function renderNotFound(code){
  showPanel();
  ultimoCodigoMostrado = null;

  document.getElementById("productoNombre").textContent =
    (idiomaActual === "es") ? "Producto no encontrado" : "Product not found";
  document.getElementById("productoMeta").textContent = code;

  document.getElementById("valMarca").textContent = "—";
  document.getElementById("valAcabado").textContent = "—";
  document.getElementById("valUso").textContent = "—";
}

function renderProduct(code){
  const p = baseDatos[code];
  if(!p){ renderNotFound(code); return; }

  showPanel();
  ultimoCodigoMostrado = code;

  document.getElementById("productoNombre").textContent = txt(p.nombre) || code;
  document.getElementById("productoMeta").textContent = txt(p.subtitulo) || "";

  document.getElementById("valMarca").textContent = txt(p.marca) || "—";
  document.getElementById("valAcabado").textContent = txt(p.acabado) || "—";
  document.getElementById("valUso").textContent = txt(p.uso) || "—";

  document.getElementById("bote").src = p.img || "assets/img/bote_default.png";
}

function scheduleReset(){
  clearTimeout(resetTimer);
  resetTimer = setTimeout(() => withFade(showIdle), RESET_TIME);
}

function processCode(code){
  code = (code || "").trim().toUpperCase();
  if(!code) return;
  scheduleReset();
  withFade(() => renderProduct(code));
}

// ===== LANGUAGE SWITCH =====
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".langbtn");
  if(!btn) return;

  const next = btn.dataset.lang;
  if(next === idiomaActual) return;

  idiomaActual = next;
  localStorage.setItem("idiomaMesa", idiomaActual);

  // Fade pero no afecta topbar
  withFade(applyLanguage);
});

// ===== SCANNER (keyboard) =====
document.addEventListener("keydown", (e) => {
  const active = document.activeElement;
  if(active && active.id === "debugCode") return;

  clearTimeout(tScan);

  if(e.key === "Enter"){
    const code = buffer.trim();
    buffer = "";
    if(code) processCode(code);
    return;
  }

  if(e.key.length !== 1) return; // ignora Shift, Ctrl...
  buffer += e.key;

  tScan = setTimeout(() => buffer = "", 300);
});

// ===== DEBUG =====
function initDebug(){
  const panel = document.getElementById("debugPanel");
  if(!panel) return;

  if(!DEBUG){
    panel.classList.add("hidden");
    return;
  }

  // Si estamos en idle, el panel está oculto (porque pertenece a "panel")
  // Por eso: lo activamos igual; se verá cuando se muestre "panel".
  const input = document.getElementById("debugCode");
  const go = document.getElementById("debugGo");

  function run(){
    const code = (input.value || "").trim();
    input.value = "";
    processCode(code);
  }

  go.addEventListener("click", run);
  input.addEventListener("keydown", (e) => { if(e.key === "Enter") run(); });
}

// ===== INIT =====
(function init(){
  if(!window.PRODUCTOS){
    console.warn("No se encontró window.PRODUCTOS. Revisa data/productos.js");
    baseDatos = {};
  }

  if(idiomaActual !== "es" && idiomaActual !== "en") idiomaActual = "en";

  applyLanguage();
  initDebug();
  showIdle();
})();