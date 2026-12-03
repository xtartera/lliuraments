import {
  formatDate,
  getDeliveryStatus,
  getStatusLabel,
  sortPracticesByDueDate,
  sortStudentsByName,
} from './lliuraments.js';

const messages = document.querySelector('#messages');
const tableContainer = document.querySelector('#table-container');
const tableHead = tableContainer.querySelector('thead');
const tableBody = tableContainer.querySelector('tbody');

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function showMessages(texts) {
  messages.replaceChildren(...texts.map((text) => createElement('p', 'message', text)));
}

function createColumnHeader(text) {
  const header = createElement('th', '', text);
  header.scope = 'col';
  return header;
}

function createPracticeHeader(practice) {
  const header = createColumnHeader('');
  header.className = 'practice-header';
  header.append(
    createElement('span', 'practice-title', practice.title),
    createElement('span', 'practice-date', formatDate(practice.dueDate)),
  );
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
    content.push(createElement('span', 'delivery-date', formatDate(date)));
  }
  return createDataCell(practice.title, ...content);
}

function createStudentRow(data, student, practices) {
  const row = document.createElement('tr');
  const name = document.createElement('th');
  name.scope = 'row';
  name.append(createElement('span', 'student-name', student.name));
  row.append(
    name,
    createDataCell('Grup', student.group),
    ...practices.map((practice) => createStatusCell(data, student, practice)),
  );
  return row;
}

function render(data) {
  const practices = sortPracticesByDueDate(data.practices);
  const headerRow = document.createElement('tr');
  headerRow.append(
    createColumnHeader('Alumne'),
    createColumnHeader('Grup'),
    ...practices.map(createPracticeHeader),
  );
  tableHead.replaceChildren(headerRow);
  tableBody.replaceChildren(
    ...sortStudentsByName(data.students).map((student) => createStudentRow(data, student, practices)),
  );
  tableContainer.hidden = data.students.length === 0;

  const emptyMessages = [];
  if (data.students.length === 0) {
    emptyMessages.push('Encara no hi ha cap alumne.');
  }
  if (data.practices.length === 0) {
    emptyMessages.push('Encara no hi ha cap pràctica.');
  }
  showMessages(emptyMessages);
}

async function loadData() {
  try {
    const response = await fetch('/api/data', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    render(await response.json());
  } catch {
    tableContainer.hidden = true;
    showMessages(["No s'han pogut carregar les dades."]);
  }
}

loadData();
