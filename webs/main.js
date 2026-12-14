import {
  filterStudentsByName,
  formatDate,
  getDaysLabel,
  getDaysRemaining,
  getDeliveryStatus,
  getLateTotal,
  getStatusLabel,
  getStudentSummary,
  getSubmissionPercentage,
  hasDelivery,
  isValidDelivery,
  isValidPractice,
  isValidStudent,
  parseDate,
  sortPracticesByDueDate,
  sortStudentsByName,
  toIsoDate,
} from './lliuraments.js';

const SAVE_ERROR = "No s'han pogut desar els canvis.";
const SUMMARY_COLUMNS = [
  { label: 'Lliurats', key: 'submitted' },
  { label: 'Tard', key: 'late' },
  { label: 'Pendents', key: 'pending' },
];

const messages = document.querySelector('#messages');
const tableContainer = document.querySelector('#table-container');
const tableHead = tableContainer.querySelector('thead');
const tableBody = tableContainer.querySelector('tbody');
const tableFoot = tableContainer.querySelector('tfoot');
const nameFilter = document.querySelector('#name-filter');
const lateTotal = document.querySelector('#late-total');
const deliveryForm = document.querySelector('#delivery-form');
const deliveryMessage = deliveryForm.querySelector('.form-message');
const studentList = deliveryForm.querySelector('#delivery-student');
const practiceList = deliveryForm.querySelector('#delivery-practice');

let currentData = null;

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function showMessages(texts) {
  messages.replaceChildren(...texts.map((text) => createElement('p', 'message', text)));
}

function renderLateTotal(data) {
  lateTotal.textContent = data ? `Lliuraments tard: ${getLateTotal(data)}` : '';
}

function createButton(text, className, onClick) {
  const button = createElement('button', className, text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

async function saveChange(method, path, body) {
  try {
    const response = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    render(await response.json());
    return true;
  } catch {
    return false;
  }
}

// A form at the end of the page that adds an item or, after "Edita", changes an existing one.
function createEditor({ form, path, texts, isValid, toFields = (values) => values }) {
  const section = form.closest('section');
  const heading = section.querySelector('h2');
  const submitButton = form.querySelector('[type="submit"]');
  const cancelButton = form.querySelector('[data-cancel]');
  const message = form.querySelector('.form-message');
  let editedId = null;

  function reset() {
    editedId = null;
    form.reset();
    heading.textContent = texts.addHeading;
    submitButton.textContent = texts.addButton;
    cancelButton.hidden = true;
    message.textContent = '';
  }

  function edit(id, values) {
    reset();
    editedId = id;
    for (const [name, value] of Object.entries(values)) {
      form.elements.namedItem(name).value = value;
    }
    heading.textContent = texts.editHeading;
    submitButton.textContent = 'Desa els canvis';
    cancelButton.hidden = false;
    form.querySelector('input').focus();
  }

  async function remove(id, question) {
    if (!window.confirm(question)) {
      return;
    }
    if (await saveChange('DELETE', path, { id })) {
      reset();
    } else {
      showMessages([SAVE_ERROR]);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const fields = toFields(Object.fromEntries(new FormData(form)));
    if (!isValid(fields)) {
      message.textContent = texts.invalid;
      return;
    }
    message.textContent = '';
    const saved = editedId === null
      ? await saveChange('POST', path, fields)
      : await saveChange('PUT', path, { id: editedId, ...fields });
    if (saved) {
      reset();
    } else {
      message.textContent = SAVE_ERROR;
    }
  });
  cancelButton.addEventListener('click', reset);

  return { edit, remove };
}

const studentEditor = createEditor({
  form: document.querySelector('#student-form'),
  path: '/api/students',
  texts: {
    addHeading: 'Afegeix un alumne',
    editHeading: "Edita l'alumne",
    addButton: "Afegeix l'alumne",
    invalid: 'Cal omplir el nom i el grup.',
  },
  isValid: isValidStudent,
});

const practiceEditor = createEditor({
  form: document.querySelector('#practice-form'),
  path: '/api/practices',
  texts: {
    addHeading: 'Afegeix una pràctica',
    editHeading: 'Edita la pràctica',
    addButton: 'Afegeix la pràctica',
    invalid: 'Cal indicar un títol i una data límit vàlida (DD/MM/AAAA).',
  },
  isValid: isValidPractice,
  toFields: (values) => ({ title: values.title, dueDate: parseDate(values.dueDate.trim()) }),
});

function resetDeliveryForm() {
  deliveryForm.reset();
  deliveryMessage.textContent = '';
}

async function undoDelivery(student, practice) {
  if (!window.confirm(`Vols desfer el lliurament de ${student.name} a la pràctica ${practice.title}?`)) {
    return;
  }
  if (await saveChange('DELETE', `/api/deliveries/${student.id}/${practice.id}`)) {
    resetDeliveryForm();
  } else {
    showMessages([SAVE_ERROR]);
  }
}

deliveryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(deliveryForm));
  const fields = {
    studentId: Number(values.studentId),
    practiceId: Number(values.practiceId),
    date: parseDate(values.date.trim()),
  };
  if (!isValidDelivery(fields)) {
    deliveryMessage.textContent = 'Cal triar un alumne i una pràctica i indicar una data vàlida (DD/MM/AAAA).';
  } else if (currentData && hasDelivery(currentData, fields.studentId, fields.practiceId)) {
    deliveryMessage.textContent = 'Aquest lliurament ja està registrat.';
  } else {
    deliveryMessage.textContent = '';
    if (await saveChange('POST', '/api/deliveries', fields)) {
      resetDeliveryForm();
    } else {
      deliveryMessage.textContent = SAVE_ERROR;
    }
  }
});

// Replaces the options after the placeholder, keeping the selected one if it still exists.
function fillList(list, items, getText) {
  const selected = list.value;
  list.replaceChildren(list.options[0], ...items.map((item) => new Option(getText(item), item.id)));
  list.value = items.some((item) => String(item.id) === selected) ? selected : '';
}

function createActions(onEdit, onDelete) {
  const actions = createElement('span', 'actions', '');
  actions.append(
    createButton('Edita', 'action-button', onEdit),
    createButton('Esborra', 'action-button delete-button', onDelete),
  );
  return actions;
}

function createColumnHeader(text) {
  const header = createElement('th', '', text);
  header.scope = 'col';
  return header;
}

function createGroupHeader() {
  const header = createColumnHeader('Grup');
  header.className = 'group-column';
  return header;
}

function createPracticeHeader(practice, today) {
  const header = createColumnHeader('');
  header.className = 'practice-header';
  const details = createElement('span', 'practice-details', '');
  details.append(
    createElement('span', 'practice-date', formatDate(practice.dueDate)),
    createElement('span', 'practice-days', getDaysLabel(getDaysRemaining(practice.dueDate, today))),
    createActions(
      () => practiceEditor.edit(practice.id, { title: practice.title, dueDate: formatDate(practice.dueDate) }),
      () => practiceEditor.remove(practice.id, `Vols esborrar la pràctica ${practice.title} i els seus lliuraments?`),
    ),
  );
  header.append(createElement('span', 'practice-title', practice.title), details);
  return header;
}

function createDataCell(label, ...content) {
  const cell = document.createElement('td');
  cell.dataset.label = label;
  const wrapper = createElement('span', 'cell-content', '');
  wrapper.append(...content);
  cell.append(wrapper);
  return cell;
}

function createStatusCell(data, student, practice) {
  const { status, date } = getDeliveryStatus(data, student.id, practice.id);
  const content = [createElement('span', `badge badge-${status}`, getStatusLabel(status))];
  if (date) {
    content.push(
      createElement('span', 'delivery-date', formatDate(date)),
      createButton('Desfés', 'action-button delete-button', () => undoDelivery(student, practice)),
    );
  }
  return createDataCell(practice.title, ...content);
}

function createStudentRow(data, student, practices) {
  const row = document.createElement('tr');
  const name = document.createElement('th');
  name.scope = 'row';
  const content = createElement('span', 'student-cell', '');
  content.append(
    createElement('span', 'student-name', student.name),
    createActions(
      () => studentEditor.edit(student.id, { name: student.name, group: student.group }),
      () => studentEditor.remove(student.id, `Vols esborrar l'alumne ${student.name} i els seus lliuraments?`),
    ),
  );
  name.append(content);
  const summary = getStudentSummary(data, student.id);
  row.append(
    name,
    createDataCell('Grup', student.group),
    ...practices.map((practice) => createStatusCell(data, student, practice)),
    ...SUMMARY_COLUMNS.map(({ label, key }) => createDataCell(label, String(summary[key]))),
  );
  return row;
}

function createEmptyCell(label) {
  const cell = document.createElement('td');
  cell.dataset.label = label;
  return cell;
}

function createPercentageRow(data, practices) {
  const row = document.createElement('tr');
  const header = createElement('th', '', 'Percentatge lliurat');
  header.scope = 'row';
  row.append(
    header,
    createEmptyCell('Grup'),
    ...practices.map((practice) => createDataCell(practice.title, `${getSubmissionPercentage(data, practice.id)} %`)),
    ...SUMMARY_COLUMNS.map(({ label }) => createEmptyCell(label)),
  );
  return row;
}

function render(data) {
  currentData = data;
  renderLateTotal(data);
  const practices = sortPracticesByDueDate(data.practices);
  const students = sortStudentsByName(data.students);
  const today = toIsoDate(new Date());
  fillList(studentList, students, (student) => student.name);
  fillList(practiceList, practices, (practice) => practice.title);
  const headerRow = document.createElement('tr');
  headerRow.append(
    createColumnHeader('Alumne'),
    createGroupHeader(),
    ...practices.map((practice) => createPracticeHeader(practice, today)),
    ...SUMMARY_COLUMNS.map(({ label }) => createColumnHeader(label)),
  );
  tableHead.replaceChildren(headerRow);
  const shownStudents = filterStudentsByName(students, nameFilter.value);
  tableBody.replaceChildren(
    ...shownStudents.map((student) => createStudentRow(data, student, practices)),
  );
  tableFoot.replaceChildren(...(practices.length > 0 ? [createPercentageRow(data, practices)] : []));
  tableContainer.hidden = shownStudents.length === 0;

  const emptyMessages = [];
  if (data.students.length === 0) {
    emptyMessages.push('Encara no hi ha cap alumne.');
  } else if (shownStudents.length === 0) {
    emptyMessages.push('Cap alumne coincideix amb la cerca.');
  }
  if (data.practices.length === 0) {
    emptyMessages.push('Encara no hi ha cap pràctica.');
  }
  showMessages(emptyMessages);
}

nameFilter.addEventListener('input', () => {
  if (currentData) {
    render(currentData);
  }
});

async function loadData() {
  try {
    const response = await fetch('/api/data', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    render(await response.json());
  } catch {
    renderLateTotal(null);
    tableContainer.hidden = true;
    showMessages(["No s'han pogut carregar les dades."]);
  }
}

loadData();
