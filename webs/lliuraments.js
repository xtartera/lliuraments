const STATUS_LABELS = {
  'on-time': 'Lliurat',
  late: 'Tard',
  pending: 'Pendent',
};

export function getDeliveryStatus(data, studentId, practiceId) {
  const delivery = data.deliveries.find((item) => isSameDelivery(item, studentId, practiceId));
  if (!delivery) {
    return { status: 'pending', date: null };
  }
  const practice = data.practices.find((item) => item.id === practiceId);
  // YYYY-MM-DD strings sort in date order.
  const status = delivery.date <= practice.dueDate ? 'on-time' : 'late';
  return { status, date: delivery.date };
}

export function getStudentSummary(data, studentId) {
  const statuses = data.practices.map((practice) => getDeliveryStatus(data, studentId, practice.id).status);
  const pending = statuses.filter((status) => status === 'pending').length;
  const late = statuses.filter((status) => status === 'late').length;
  return { submitted: statuses.length - pending, late, pending };
}

export function getLateTotal(data) {
  return data.deliveries.filter(
    (delivery) => getDeliveryStatus(data, delivery.studentId, delivery.practiceId).status === 'late',
  ).length;
}

export function getSubmissionPercentage(data, practiceId) {
  if (data.students.length === 0) {
    return 0;
  }
  const submitted = data.students.filter((student) => hasDelivery(data, student.id, practiceId)).length;
  return Math.round((submitted / data.students.length) * 100);
}

export function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getDaysRemaining(dueDate, today) {
  // Both days are read as UTC midnight, so daylight saving time does not affect the difference.
  return (Date.parse(dueDate) - Date.parse(today)) / 86_400_000;
}

export function getDaysLabel(days) {
  if (days > 1) {
    return `Queden ${days} dies`;
  }
  if (days === 1) {
    return 'Queda 1 dia';
  }
  return days === 0 ? 'Venç avui' : 'Termini vençut';
}

export function getStatusLabel(status) {
  return STATUS_LABELS[status];
}

export function sortStudentsByName(students) {
  return students.toSorted((first, second) => first.name.localeCompare(second.name, 'ca'));
}

// Lower case and without accents, so that "julia" matches "Júlia".
function toSearchText(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('ca');
}

export function filterStudentsByName(students, text) {
  const wanted = toSearchText(text.trim());
  return students.filter((student) => toSearchText(student.name).includes(wanted));
}

export function sortPracticesByDueDate(practices) {
  return practices.toSorted((first, second) => first.dueDate.localeCompare(second.dueDate));
}

export function isValidId(id) {
  return Number.isInteger(id) && id > 0;
}

function isFilledText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function nextId(items) {
  return Math.max(0, ...items.map((item) => item.id)) + 1;
}

export function isValidStudent(fields) {
  return isFilledText(fields.name) && isFilledText(fields.group);
}

function toStudent(id, fields) {
  return { id, name: fields.name.trim(), group: fields.group.trim() };
}

export function addStudent(data, fields) {
  return { ...data, students: [...data.students, toStudent(nextId(data.students), fields)] };
}

export function updateStudent(data, student) {
  if (!data.students.some((item) => item.id === student.id)) {
    return null;
  }
  const students = data.students.map((item) => (item.id === student.id ? toStudent(item.id, student) : item));
  return { ...data, students };
}

export function removeStudent(data, id) {
  if (!data.students.some((item) => item.id === id)) {
    return null;
  }
  return {
    ...data,
    students: data.students.filter((item) => item.id !== id),
    deliveries: data.deliveries.filter((item) => item.studentId !== id),
  };
}

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  // A day that does not exist is either invalid or rolls over to another one.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function parseDate(text) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) {
    return null;
  }
  const [, day, month, year] = match;
  const isoDate = `${year}-${month}-${day}`;
  return isValidDate(isoDate) ? isoDate : null;
}

export function isValidPractice(fields) {
  return isFilledText(fields.title) && isValidDate(fields.dueDate);
}

function toPractice(id, fields) {
  return { id, title: fields.title.trim(), dueDate: fields.dueDate };
}

export function addPractice(data, fields) {
  return { ...data, practices: [...data.practices, toPractice(nextId(data.practices), fields)] };
}

export function updatePractice(data, practice) {
  if (!data.practices.some((item) => item.id === practice.id)) {
    return null;
  }
  const practices = data.practices.map((item) => (item.id === practice.id ? toPractice(item.id, practice) : item));
  return { ...data, practices };
}

export function removePractice(data, id) {
  if (!data.practices.some((item) => item.id === id)) {
    return null;
  }
  return {
    ...data,
    practices: data.practices.filter((item) => item.id !== id),
    deliveries: data.deliveries.filter((item) => item.practiceId !== id),
  };
}

export function isValidDelivery(fields) {
  return isValidId(fields.studentId) && isValidId(fields.practiceId) && isValidDate(fields.date);
}

function isSameDelivery(delivery, studentId, practiceId) {
  return delivery.studentId === studentId && delivery.practiceId === practiceId;
}

export function hasDelivery(data, studentId, practiceId) {
  return data.deliveries.some((delivery) => isSameDelivery(delivery, studentId, practiceId));
}

export function addDelivery(data, fields) {
  const { studentId, practiceId, date } = fields;
  const exists = data.students.some((student) => student.id === studentId)
    && data.practices.some((practice) => practice.id === practiceId);
  if (!exists) {
    return null;
  }
  return { ...data, deliveries: [...data.deliveries, { studentId, practiceId, date }] };
}

export function removeDelivery(data, studentId, practiceId) {
  if (!hasDelivery(data, studentId, practiceId)) {
    return null;
  }
  const deliveries = data.deliveries.filter((delivery) => !isSameDelivery(delivery, studentId, practiceId));
  return { ...data, deliveries };
}

export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}
