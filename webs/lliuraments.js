const STATUS_LABELS = {
  'on-time': 'Lliurat',
  late: 'Tard',
  pending: 'Pendent',
};

export function getDeliveryStatus(data, studentId, practiceId) {
  const delivery = data.deliveries.find(
    (item) => item.studentId === studentId && item.practiceId === practiceId,
  );
  if (!delivery) {
    return { status: 'pending', date: null };
  }
  const practice = data.practices.find((item) => item.id === practiceId);
  // YYYY-MM-DD strings sort in date order.
  const status = delivery.date <= practice.dueDate ? 'on-time' : 'late';
  return { status, date: delivery.date };
}

export function getStatusLabel(status) {
  return STATUS_LABELS[status];
}

export function sortStudentsByName(students) {
  return students.toSorted((first, second) => first.name.localeCompare(second.name, 'ca'));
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

export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}
