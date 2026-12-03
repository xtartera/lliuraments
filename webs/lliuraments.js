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

export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}
