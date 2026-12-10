/**
 * MediTurno - Lógica de reserva de citas médicas accesible
 */

// Base de datos inicial de médicos y protocolos de preparación médica
const DOCTORS_DATA = [
  {
    id: 'doc-1',
    name: 'Dr. Carlos Mendoza Ríos',
    initials: 'CM',
    specialty: 'Cardiología',
    cmp: 'CMP 41892',
    office: 'Consultorio 204 - Piso 2',
    slots: ['08:30', '09:30', '11:00', '15:30'],
    preparation: [
      'Acudir en ayunas de 8 horas (solo puede beber agua pura).',
      'Traer lista de medicamentos actuales o recetas previas.',
      'Evitar café o bebidas energéticas 12 horas antes.'
    ]
  },
  {
    id: 'doc-2',
    name: 'Dra. Elena Vargas Paredes',
    initials: 'EV',
    specialty: 'Dermatología',
    cmp: 'CMP 53210',
    office: 'Consultorio 108 - Piso 1',
    slots: ['09:00', '10:30', '14:00', '16:30'],
    preparation: [
      'Acudir con el rostro o zona a evaluar limpia, sin cremas ni maquillaje.',
      'Traer DNI original vigente 20 minutos antes de la cita.'
    ]
  },
  {
    id: 'doc-3',
    name: 'Dr. Jorge Salazar Luna',
    initials: 'JS',
    specialty: 'Medicina General',
    cmp: 'CMP 38914',
    office: 'Consultorio 102 - Piso 1 (Acceso Preferencial)',
    slots: ['08:00', '09:00', '10:00', '11:30', '15:00'],
    preparation: [
      'Acudir en ayunas si requiere control de glucosa o colesterol.',
      'Presentar DNI original y resultados de análisis anteriores.'
    ]
  },
  {
    id: 'doc-4',
    name: 'Dra. Patricia Navarro Soto',
    initials: 'PN',
    specialty: 'Cardiología',
    cmp: 'CMP 49011',
    office: 'Consultorio 206 - Piso 2',
    slots: ['10:00', '12:00', '16:00'],
    preparation: [
      'Acudir en ayunas de 8 horas para perfil lipídico.',
      'Usar ropa cómoda y holgada para toma de electrocardiograma.'
    ]
  }
];

// Estado global de la aplicación
const state = {
  selectedSpecialty: 'todas',
  selectedDate: '',
  appointments: JSON.parse(localStorage.getItem('mediturno_appointments')) || [],
  pendingSlot: null,       // { doctorId, time }
  reschedulingId: null     // ID de cita si está en modo reprogramación
};

// Referencias al DOM
const dom = {
  menuToggle: document.getElementById('menuToggle'),
  mainNav: document.getElementById('mainNav'),
  searchForm: document.getElementById('searchForm'),
  filterSpecialty: document.getElementById('filterSpecialty'),
  filterDate: document.getElementById('filterDate'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  resultsSummary: document.getElementById('resultsSummary'),
  doctorsGrid: document.getElementById('doctorsGrid'),
  appointmentsContainer: document.getElementById('appointmentsContainer'),
  navCitasCount: document.getElementById('navCitasCount'),

  // Modal
  bookingModal: document.getElementById('bookingModal'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelModalBtn: document.getElementById('cancelModalBtn'),
  bookingFormStep: document.getElementById('bookingFormStep'),
  selectedSlotSummary: document.getElementById('selectedSlotSummary'),
  confirmBookingForm: document.getElementById('confirmBookingForm'),
  patientName: document.getElementById('patientName'),
  patientDni: document.getElementById('patientDni'),
  nameError: document.getElementById('nameError'),
  dniError: document.getElementById('dniError'),

  // Comprobante
  receiptStep: document.getElementById('receiptStep'),
  receiptCode: document.getElementById('receiptCode'),
  receiptDetails: document.getElementById('receiptDetails'),
  prepChecklist: document.getElementById('prepChecklist'),
  goToMyAppointmentsBtn: document.getElementById('goToMyAppointmentsBtn')
};

// Inicialización
function init() {
  const todayISO = getTodayISO();
  dom.filterDate.min = todayISO;
  dom.filterDate.value = todayISO;
  state.selectedDate = todayISO;

  bindEvents();
  renderDoctors();
  renderAppointments();
}

function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
}

function formatReadableDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-');
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  return `${parseInt(day, 10)} de ${months[parseInt(month, 10) - 1]} de ${year}`;
}

// Eventos de interfaz
function bindEvents() {
  // Menú móvil
  dom.menuToggle.addEventListener('click', () => {
    const isOpen = dom.mainNav.classList.toggle('is-open');
    dom.menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  // Cerrar menú móvil al hacer clic en un enlace
  dom.mainNav.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      dom.mainNav.classList.remove('is-open');
      dom.menuToggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Buscador Hero
  dom.searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.selectedSpecialty = dom.filterSpecialty.value;
    state.selectedDate = dom.filterDate.value || getTodayISO();
    renderDoctors();
    document.getElementById('especialidades').scrollIntoView({ behavior: 'smooth' });
  });

  // Restablecer filtros
  dom.resetFiltersBtn.addEventListener('click', () => {
    dom.filterSpecialty.value = 'todas';
    const today = getTodayISO();
    dom.filterDate.value = today;
    state.selectedSpecialty = 'todas';
    state.selectedDate = today;
    renderDoctors();
  });

  // Cerrar modal
  dom.closeModalBtn.addEventListener('click', closeModal);
  dom.cancelModalBtn.addEventListener('click', closeModal);
  dom.bookingModal.addEventListener('click', (e) => {
    if (e.target === dom.bookingModal) closeModal();
  });

  // Solo números en DNI
  dom.patientDni.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8);
  });

  // Confirmar reserva
  dom.confirmBookingForm.addEventListener('submit', handleBookingSubmit);

  // Ir a Mis Citas desde comprobante
  dom.goToMyAppointmentsBtn.addEventListener('click', () => {
    closeModal();
    document.getElementById('mis-citas').scrollIntoView({ behavior: 'smooth' });
  });
}

// Renderizado del catálogo de médicos y horarios en tiempo real
function renderDoctors() {
  const filtered = DOCTORS_DATA.filter(doc => {
    return state.selectedSpecialty === 'todas' || doc.specialty === state.selectedSpecialty;
  });

  const readableDate = formatReadableDate(state.selectedDate);
  const specText = state.selectedSpecialty === 'todas'
    ? 'todas las especialidades'
    : state.selectedSpecialty;

  dom.resultsSummary.textContent = `Mostrando ${filtered.length} médico(s) en ${specText} para el ${readableDate}.`;

  // Banner informativo si el usuario está reprogramando una cita
  let bannerHTML = '';
  if (state.reschedulingId) {
    const oldApp = state.appointments.find(a => a.id === state.reschedulingId);
    if (oldApp) {
      bannerHTML = `
        <div class="reschedule-banner" role="status">
          <div>
            <strong>Modo Reprogramación:</strong> Selecciona un nuevo horario para <strong>${oldApp.patientName}</strong> (${oldApp.specialty}).
          </div>
          <button type="button" class="btn btn-outline btn-sm" onclick="cancelReschedule()">Cancelar cambio</button>
        </div>
      `;
    }
  }

  const cardsHTML = filtered.map(doctor => {
    const slotsHTML = doctor.slots.map(time => {
      const isOccupied = isSlotBooked(doctor.id, state.selectedDate, time);
      return `
        <button 
          type="button" 
          class="slot-btn" 
          ${isOccupied ? 'disabled aria-label="Horario ocupado ' + time + '"' : 'aria-label="Reservar a las ' + time + ' con ' + doctor.name + '"'}
          onclick="openBookingModal('${doctor.id}', '${time}')">
          ${time}
        </button>
      `;
    }).join('');

    return `
      <article class="doctor-card" role="listitem">
        <div class="doctor-top">
          <div class="doctor-avatar" aria-hidden="true">${doctor.initials}</div>
          <div>
            <span class="specialty-pill">${doctor.specialty}</span>
            <h3 class="doctor-name">${doctor.name}</h3>
            <p class="doctor-meta">${doctor.cmp} &bull; ${doctor.office}</p>
          </div>
        </div>
        <div>
          <span class="slots-label">Horarios disponibles (${readableDate}):</span>
          <div class="slots-list">
            ${slotsHTML}
          </div>
        </div>
      </article>
    `;
  }).join('');

  dom.doctorsGrid.innerHTML = bannerHTML + cardsHTML;
}

function isSlotBooked(doctorId, date, time) {
  return state.appointments.some(app =>
    app.doctorId === doctorId &&
    app.date === date &&
    app.time === time &&
    app.id !== state.reschedulingId
  );
}

// Flujo de reserva (Modal)
window.openBookingModal = function(doctorId, time) {
  const doctor = DOCTORS_DATA.find(d => d.id === doctorId);
  if (!doctor) return;

  state.pendingSlot = { doctorId, time };

  // Resetear estados visuales del modal
  dom.bookingFormStep.hidden = false;
  dom.receiptStep.hidden = true;
  dom.nameError.textContent = '';
  dom.dniError.textContent = '';

  // Si viene de reprogramación, precargar datos del paciente
  if (state.reschedulingId) {
    const existing = state.appointments.find(a => a.id === state.reschedulingId);
    dom.modalTitle.textContent = 'Confirmar Reprogramación';
    if (existing) {
      dom.patientName.value = existing.patientName;
      dom.patientDni.value = existing.patientDni;
    }
  } else {
    dom.modalTitle.textContent = 'Confirmar Reserva de Cita';
    dom.confirmBookingForm.reset();
  }

  dom.selectedSlotSummary.innerHTML = `
    <p><strong>Especialidad:</strong> ${doctor.specialty}</p>
    <p><strong>Médico:</strong> ${doctor.name}</p>
    <p><strong>Fecha y Hora:</strong> ${formatReadableDate(state.selectedDate)} a las <strong>${time} hrs</strong></p>
    <p><strong>Ubicación:</strong> ${doctor.office}</p>
  `;

  dom.bookingModal.hidden = false;
  dom.patientName.focus();
};

function closeModal() {
  dom.bookingModal.hidden = true;
  state.pendingSlot = null;
}

function handleBookingSubmit(e) {
  e.preventDefault();

  const name = dom.patientName.value.trim();
  const dni = dom.patientDni.value.trim();
  let isValid = true;

  dom.nameError.textContent = '';
  dom.dniError.textContent = '';

  if (name.length < 3) {
    dom.nameError.textContent = 'Por favor, ingresa tu nombre y apellido completo.';
    isValid = false;
  }

  if (!/^\d{8}$/.test(dni)) {
    dom.dniError.textContent = 'Ingresa un número de DNI válido de 8 dígitos.';
    isValid = false;
  }

  if (!isValid || !state.pendingSlot) return;

  const doctor = DOCTORS_DATA.find(d => d.id === state.pendingSlot.doctorId);

  // Si es reprogramación, eliminar la cita anterior
  if (state.reschedulingId) {
    state.appointments = state.appointments.filter(a => a.id !== state.reschedulingId);
    state.reschedulingId = null;
  }

  const newAppointment = {
    id: 'MT-' + Math.floor(1000 + Math.random() * 9000),
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    office: doctor.office,
    date: state.selectedDate,
    time: state.pendingSlot.time,
    patientName: name,
    patientDni: dni,
    preparation: doctor.preparation
  };

  state.appointments.unshift(newAppointment);
  saveAppointments();

  // Actualizar vistas y mostrar comprobante digital
  renderDoctors();
  renderAppointments();
  showReceipt(newAppointment);
}

function showReceipt(appointment) {
  dom.modalTitle.textContent = 'Comprobante Digital de Cita';
  dom.bookingFormStep.hidden = true;
  dom.receiptStep.hidden = false;

  dom.receiptCode.textContent = appointment.id;
  dom.receiptDetails.innerHTML = `
    <p><strong>Paciente:</strong> ${appointment.patientName} (DNI: ${appointment.patientDni})</p>
    <p><strong>Especialidad:</strong> ${appointment.specialty}</p>
    <p><strong>Médico:</strong> ${appointment.doctorName}</p>
    <p><strong>Fecha y Hora:</strong> ${formatReadableDate(appointment.date)} — <strong>${appointment.time} hrs</strong></p>
    <p><strong>Consultorio:</strong> ${appointment.office}</p>
  `;

  dom.prepChecklist.innerHTML = appointment.preparation.map((item, idx) => `
    <li>
      <label for="prep-${idx}">
        <input type="checkbox" id="prep-${idx}" />
        <span>${item}</span>
      </label>
    </li>
  `).join('');
}

// Gestión de "Mis Citas" (Reprogramar y Cancelar)
function renderAppointments() {
  dom.navCitasCount.textContent = state.appointments.length;

  if (state.appointments.length === 0) {
    dom.appointmentsContainer.innerHTML = `
      <div class="empty-state">
        <h3>Aún no tienes citas programadas</h3>
        <p>Selecciona una especialidad y un horario disponible en el catálogo superior para reservar tu turno.</p>
      </div>
    `;
    return;
  }

  dom.appointmentsContainer.innerHTML = state.appointments.map(app => `
    <article class="appointment-card">
      <div class="appointment-header">
        <strong>Código: ${app.id}</strong>
        <span class="status-badge">Confirmada</span>
      </div>
      <div class="appointment-details">
        <p><strong>Paciente:</strong> ${app.patientName} (DNI: ${app.patientDni})</p>
        <p><strong>Especialidad:</strong> ${app.specialty} &bull; ${app.doctorName}</p>
        <p><strong>Fecha y Hora:</strong> ${formatReadableDate(app.date)} a las <strong>${app.time} hrs</strong></p>
        <p><strong>Lugar:</strong> ${app.office}</p>
      </div>
      <div class="appointment-prep">
        <strong>Indicaciones de preparación:</strong>
        <ul>
          ${app.preparation.map(req => `<li>${req}</li>`).join('')}
        </ul>
      </div>
      <div class="appointment-actions">
        <button type="button" class="btn btn-outline btn-sm" onclick="startReschedule('${app.id}')">
          Reprogramar Cita
        </button>
        <button type="button" class="btn btn-danger btn-sm" onclick="cancelAppointment('${app.id}')">
          Cancelar Cita
        </button>
      </div>
    </article>
  `).join('');
}

window.startReschedule = function(appointmentId) {
  const app = state.appointments.find(a => a.id === appointmentId);
  if (!app) return;

  state.reschedulingId = appointmentId;
  state.selectedSpecialty = app.specialty;
  state.selectedDate = app.date;

  dom.filterSpecialty.value = app.specialty;
  dom.filterDate.value = app.date;

  renderDoctors();
  document.getElementById('especialidades').scrollIntoView({ behavior: 'smooth' });
};

window.cancelReschedule = function() {
  state.reschedulingId = null;
  renderDoctors();
};

window.cancelAppointment = function(appointmentId) {
  const confirmed = window.confirm('¿Estás seguro de que deseas cancelar esta cita médica?');
  if (!confirmed) return;

  state.appointments = state.appointments.filter(a => a.id !== appointmentId);
  if (state.reschedulingId === appointmentId) {
    state.reschedulingId = null;
  }

  saveAppointments();
  renderDoctors();
  renderAppointments();
};

function saveAppointments() {
  localStorage.setItem('mediturno_appointments', JSON.stringify(state.appointments));
}

// Arrancar aplicación
document.addEventListener('DOMContentLoaded', init);