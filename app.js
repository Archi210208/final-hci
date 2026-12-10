/* ==========================================================================
   LÓGICA INTERACTIVA: REHUSA HOGAR
   Gestión de 3 Segmentos, Catálogo Único, Chat IA, Voz WCAG y Reglas Fijas
   ========================================================================== */

const state = {
  activeSegment: "seg1",
  savedCount: 142,
  aiInterventionApproved: false,
  items: [
    {
      id: 1,
      nombre: "Sofá de 2 cuerpos tapiz gris",
      modalidad: "Donación",
      estadoFisico: "Buen estado, sin manchas. Medidas: 160x85 cm.",
      emoji: "🛋️",
      fotoAlt: "Fotografía referencial de sofá gris de dos cuerpos en sala iluminada",
      condicionFija: "Plazo fijo: 48h · Retiro en 1er piso a cargo del interesado.",
      operativo: true,
      reservado: false
    },
    {
      id: 2,
      nombre: "Escritorio de madera + Silla ergonómica",
      modalidad: "Trueque",
      estadoFisico: "Estructura firme de pino. Trueque por estantería o lámpara de pie.",
      emoji: "🪑",
      fotoAlt: "Fotografía referencial de escritorio de madera natural con silla negra",
      condicionFija: "Plazo fijo: 72h · Intercambio en punto seguro o domicilio.",
      operativo: true,
      reservado: false
    },
    {
      id: 3,
      nombre: "Lote ropa de abrigo invierno (Talla M)",
      modalidad: "Donación",
      estadoFisico: "4 casacas limpias y dobladas en caja sellada.",
      emoji: "🧥",
      fotoAlt: "Fotografía referencial de casacas de invierno dobladas y limpias",
      condicionFija: "Plazo fijo: 24h · Entrega en portería sin costo.",
      operativo: true,
      reservado: false
    },
    {
      id: 4,
      nombre: "Licuadora de vidrio 1.5L + Tostadora",
      modalidad: "Trueque",
      estadoFisico: "Funcionando al 100%. Busco ollas de acero o juego de platos.",
      emoji: " blender 🥤",
      fotoAlt: "Fotografía referencial de licuadora de vaso de vidrio y tostadora",
      condicionFija: "Plazo fijo: 48h · Prueba eléctrica obligatoria al entregar.",
      operativo: true,
      reservado: false
    }
  ]
};

// Elementos DOM principales
const viewSections = {
  seg1: document.getElementById("view-seg1"),
  seg2: document.getElementById("view-seg2"),
  seg3: document.getElementById("view-seg3")
};

const segmentSelect = document.getElementById("segment-select");
const tabButtons = document.querySelectorAll(".tab-btn");
const bottomNavButtons = document.querySelectorAll(".bottom-nav-btn");
const liveToast = document.getElementById("live-toast");

// Notificación accesible inmediata
function showFeedback(message, isAlert = false) {
  liveToast.textContent = message;
  liveToast.classList.remove("hidden", "alert-mode");
  if (isAlert) liveToast.classList.add("alert-mode");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    liveToast.classList.add("hidden");
  }, 5500);
}

// ==========================================================================
// 1. NAVEGACIÓN Y CAMBIO DINÁMICO ENTRE LOS 3 SEGMENTOS
// ==========================================================================
function switchSegment(targetSeg) {
  state.activeSegment = targetSeg;

  Object.keys(viewSections).forEach((key) => {
    viewSections[key].classList.toggle("hidden", key !== targetSeg);
    viewSections[key].classList.toggle("active", key === targetSeg);
  });

  segmentSelect.value = targetSeg;

  tabButtons.forEach((btn) => {
    const isSelected = btn.dataset.target === targetSeg;
    btn.classList.toggle("active", isSelected);
    btn.setAttribute("aria-selected", String(isSelected));
  });

  bottomNavButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.target === targetSeg);
  });

  // Cerrar menú hamburguesa en móvil al seleccionar
  const navMenu = document.getElementById("nav-menu");
  const hamburgerBtn = document.getElementById("hamburger-btn");
  navMenu.classList.remove("open");
  hamburgerBtn.setAttribute("aria-expanded", "false");

  renderAllViews();
}

segmentSelect.addEventListener("change", (e) => switchSegment(e.target.value));
tabButtons.forEach((btn) => btn.addEventListener("click", () => switchSegment(btn.dataset.target)));
bottomNavButtons.forEach((btn) => btn.addEventListener("click", () => switchSegment(btn.dataset.target)));

// Menú Hamburguesa Móvil
document.getElementById("hamburger-btn").addEventListener("click", function () {
  const navMenu = document.getElementById("nav-menu");
  const isOpen = navMenu.classList.toggle("open");
  this.setAttribute("aria-expanded", String(isOpen));
});

// ==========================================================================
// 2. RENDERIZADO DE VISTA 1: OFERENTES (Ficha única + Cancelación emergencia)
// ==========================================================================
function renderSegment1() {
  const grid = document.getElementById("seg1-catalog-grid");
  grid.innerHTML = "";

  state.items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "item-card";

    const statusBadge = item.operativo
      ? `<span class="badge badge-success">● Disponible en Catálogo</span>`
      : `<span class="badge badge-danger">● Cancelado / En Reasignación</span>`;

    card.innerHTML = `
      <div>
        <div class="item-card-top">
          <span class="badge badge-neutral">${item.modalidad}</span>
          ${statusBadge}
        </div>
        <h3>${item.emoji.replace("blender ", "")} ${item.nombre}</h3>
        <p>${item.estadoFisico}</p>
        <div class="fixed-rule-box">
          <strong>Condición fija:</strong> ${item.condicionFija}
        </div>
      </div>
      <div>
        ${
          item.operativo
            ? `<button type="button" class="btn btn-danger-outline btn-full" onclick="emergencyCancel(${item.id})">
                 🚨 Cancelación de Trato de Emergencia
               </button>`
            : `<button type="button" class="btn btn-outline btn-full" onclick="reactivateItem(${item.id})">
                 ↻ Reactivar Publicación
               </button>`
        }
      </div>
    `;
    grid.appendChild(card);
  });
}

// Registrar una única vez una descripción de elemento
document.getElementById("form-registro-unico").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = document.getElementById("reg-nombre").value.trim();
  const modalidad = document.getElementById("reg-modalidad").value;
  const estadoFisico = document.getElementById("reg-estado-fisico").value.trim();

  if (!nombre || !estadoFisico) return;

  const newItem = {
    id: Date.now(),
    nombre,
    modalidad,
    estadoFisico,
    emoji: modalidad === "Donación" ? "🎁" : "🤝",
    fotoAlt: `Imagen referencial verificada de ${nombre}`,
    condicionFija: "Plazo fijo: 48h · Condiciones estandarizadas por Rehusa Hogar.",
    operativo: true,
    reservado: false
  };

  state.items.unshift(newItem);
  e.target.reset();
  renderAllViews();
  showFeedback(`✅ "${nombre}" registrado una sola vez. El Chat IA ya responde dudas con esta ficha.`);
});

// Cancelación de trato de emergencia
window.emergencyCancel = function (id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  item.operativo = false;
  item.reservado = false;
  renderAllViews();
  showFeedback(
    `🚨 Cancelación de emergencia activada para "${item.nombre}". Se notificó al interesado y se pausó el recojo sin penalización.`,
    true
  );
};

window.reactivateItem = function (id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  item.operativo = true;
  renderAllViews();
  showFeedback(`✅ "${item.nombre}" vuelve a estar disponible en el catálogo.`);
};

// Simulador de Chat IA Automatizado para dudas frecuentes
document.getElementById("btn-test-chat").addEventListener("click", () => {
  const input = document.getElementById("ai-chat-input");
  const log = document.getElementById("ai-chat-log");
  const question = input.value.trim() || "¿Cuáles son las medidas y quién cubre el traslado?";
  const activeItem = state.items.find((i) => i.operativo) || state.items[0];

  const userMsg = document.createElement("p");
  userMsg.className = "chat-msg";
  userMsg.innerHTML = `<strong>Interesado:</strong> ${question}`;

  const botMsg = document.createElement("p");
  botMsg.className = "chat-msg bot";
  botMsg.innerHTML = `<strong>IA Rehusa (Auto):</strong> Según la ficha única de <em>${activeItem.nombre}</em>: "${activeItem.estadoFisico}". Regla fija: ${activeItem.condicionFija}`;

  log.appendChild(userMsg);
  log.appendChild(botMsg);
  log.scrollTop = log.scrollHeight;
  input.value = "";
});

// ==========================================================================
// 3. RENDERIZADO DE VISTA 2: ENFOQUE INCLUSIVO (Donación vs Trueque + Voz)
// ==========================================================================
function speakText(text) {
  const simpleBox = document.getElementById("voice-simple-output");
  simpleBox.textContent = text;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    utterance.rate = 0.95; // Ritmo pausado para mayor comprensión
    window.speechSynthesis.speak(utterance);
  } else {
    showFeedback("🔊 Lectura en pantalla activada: " + text);
  }
}

function renderSegment2() {
  const donacionList = document.getElementById("seg2-donacion-list");
  const truequeList = document.getElementById("seg2-trueque-list");
  donacionList.innerHTML = "";
  truequeList.innerHTML = "";

  const availableItems = state.items.filter((i) => i.operativo);

  availableItems.forEach((item) => {
    const card = document.createElement("article");
    card.className = "inclusive-card";

    const speechScript = `Objeto para ${item.modalidad}: ${item.nombre}. Características: ${item.estadoFisico}. Condición fija de entrega: ${item.condicionFija}.`;

    card.innerHTML = `
      <div class="inclusive-visual" role="img" aria-label="${item.fotoAlt}">
        <span class="inclusive-emoji" aria-hidden="true">${item.emoji.replace("blender ", "")}</span>
        <small>Imagen referencial verificada</small>
      </div>
      <div class="inclusive-content">
        <span class="badge ${item.modalidad === "Donación" ? "badge-success" : "badge-ai"}">
          ${item.modalidad.toUpperCase()}
        </span>
        <h3>${item.nombre}</h3>
        <ul class="inclusive-specs">
          <li><strong>Características:</strong> ${item.estadoFisico}</li>
          <li><strong>Regla Fija:</strong> ${item.condicionFija}</li>
        </ul>
      </div>
      <div class="inclusive-actions">
        <button type="button" class="btn btn-outline btn-full" onclick='speakText(${JSON.stringify(speechScript)})'>
          🔊 Escuchar Ficha
        </button>
        <button type="button" class="btn btn-primary btn-full" onclick="confirmInclusiveAction(${item.id})">
          ${item.reservado ? "✓ Acuerdo Solicitado" : item.modalidad === "Donación" ? "1-Paso: Solicitar Donación" : "1-Paso: Proponer Trueque"}
        </button>
      </div>
    `;

    if (item.modalidad === "Donación") {
      donacionList.appendChild(card);
    } else {
      truequeList.appendChild(card);
    }
  });
}

window.confirmInclusiveAction = function (id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  item.reservado = true;
  renderAllViews();
  const msg = `Acuerdo iniciado para ${item.nombre}. Condición fija bloqueada: ${item.condicionFija}`;
  speakText(msg);
  showFeedback(`✅ ${msg}`);
};

// Controles reales de accesibilidad
document.getElementById("btn-large-text").addEventListener("click", function () {
  const active = document.documentElement.classList.toggle("large-text");
  this.setAttribute("aria-pressed", String(active));
  showFeedback(active ? "🔍 Texto Grande (+25%) activado." : "Tamaño de texto estándar restaurado.");
});

document.getElementById("btn-high-contrast").addEventListener("click", function () {
  const active = document.body.classList.toggle("high-contrast");
  this.setAttribute("aria-pressed", String(active));
  showFeedback(active ? "🌓 Modo Alto Contraste activado." : "Paleta crema-azul-naranja restaurada.");
});

document.getElementById("btn-read-summary").addEventListener("click", () => {
  const disponibles = state.items.filter((i) => i.operativo);
  const donaciones = disponibles.filter((i) => i.modalidad === "Donación").length;
  const trueques = disponibles.filter((i) => i.modalidad === "Trueque").length;
  speakText(
    `Bienvenido a Rehusa Hogar. Hoy tenemos ${donaciones} objetos gratuitos en la sección de donación y ${trueques} objetos en la sección de trueque. Todos tienen plazos y reglas fijas para tu tranquilidad.`
  );
});

document.getElementById("btn-voice-stop").addEventListener("click", () => {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  showFeedback("⏹️ Lectura por voz detenida.");
});

// ==========================================================================
// 4. RENDERIZADO DE VISTA 3: ORGANIZACIÓN INTERMEDIARIA (Condiciones Fijas)
// ==========================================================================
function renderSegment3() {
  const list = document.getElementById("seg3-items-list");
  list.innerHTML = "";

  document.getElementById("kpi-agreements-count").textContent = state.items.filter((i) => i.operativo).length + 24;

  state.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "operator-row";

    row.innerHTML = `
      <div>
        <span class="status-pill ${item.operativo ? "operativo" : "mantenimiento"}">
          ${item.operativo ? "OPERATIVO / REGLA FIJA ACTIVA" : "MANTENIMIENTO / EN REVISIÓN"}
        </span>
        <h3 style="margin: 0.4rem 0 0.2rem; font-size: 1.05rem;">${item.nombre} (${item.modalidad})</h3>
        <p style="margin: 0; font-size: 0.9rem;">${item.condicionFija}</p>
      </div>
      <div>
        <button
          type="button"
          class="btn ${item.operativo ? "btn-outline" : "btn-secondary"}"
          aria-pressed="${item.operativo}"
          onclick="toggleOperatorStatus(${item.id})"
        >
          ${item.operativo ? "Pasar a Revisión" : "Activar Operativo"}
        </button>
      </div>
    `;
    list.appendChild(row);
  });
}

window.toggleOperatorStatus = function (id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  item.operativo = !item.operativo;
  renderAllViews();
  showFeedback(
    `Estado actualizado: "${item.nombre}" ahora está en ${item.operativo ? "OPERATIVO" : "MANTENIMIENTO / REVISIÓN"}.`,
    !item.operativo
  );
};

// Aprobar Alerta Predictiva IA
document.getElementById("btn-approve-ai").addEventListener("click", function () {
  if (state.aiInterventionApproved) return;
  state.aiInterventionApproved = true;
  state.savedCount += 1;
  document.getElementById("kpi-saved-count").textContent = state.savedCount;
  this.textContent = "✓ Protocolo Fijo Aplicado por Operador";
  this.disabled = true;
  showFeedback("✅ Intervención aprobada: se envió plazo fijo de 24h y opción de transporte solidario a ambas partes.");
});

// Formulario rápido para registrar nuevas condiciones fijas para ambas partes
document.getElementById("form-fixed-condition").addEventListener("submit", (e) => {
  e.preventDefault();
  const categoria = document.getElementById("cond-categoria").value;
  const tiempo = document.getElementById("cond-tiempo").value.trim();
  const responsabilidad = document.getElementById("cond-responsabilidad").value.trim();

  if (!tiempo || !responsabilidad) return;

  state.items.unshift({
    id: Date.now(),
    nombre: `Protocolo Estandarizado: ${categoria}`,
    modalidad: "Trueque",
    estadoFisico: `Regla oficial para categoría ${categoria}.`,
    emoji: "📋",
    fotoAlt: `Protocolo de condiciones fijas para ${categoria}`,
    condicionFija: `${tiempo} · ${responsabilidad}`,
    operativo: true,
    reservado: false
  });

  e.target.reset();
  renderAllViews();
  showFeedback(`✅ Nueva condición fija publicada para ambas partes en "${categoria}".`);
});

// Renderizado global sincronizado
function renderAllViews() {
  renderSegment1();
  renderSegment2();
  renderSegment3();
}

// Inicialización
renderAllViews();