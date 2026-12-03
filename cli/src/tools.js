import { readFileSync } from 'node:fs';

const DATA_FILE = new URL('../../data/lliuraments.json', import.meta.url);

// The file is read on every call, so the results always reflect its current content.
function readData() {
  return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
}

// A tool never throws: any unexpected error is returned as { error }.
function createTool(run) {
  return (args) => {
    try {
      return run(args ?? {});
    } catch (error) {
      return { error: error.message };
    }
  };
}

// Runs the given function with the data, once studentId is known to belong to a student.
function withStudent(studentId, run) {
  if (!Number.isInteger(studentId)) {
    return { error: 'studentId must be an integer' };
  }
  const data = readData();
  if (!data.students.some((student) => student.id === studentId)) {
    return { error: 'student not found' };
  }
  return run(data);
}

function findDelivery(data, studentId, practiceId) {
  return data.deliveries.find((delivery) => delivery.studentId === studentId && delivery.practiceId === practiceId);
}

function normalizeName(name) {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ca');
}

export const get_student_by_name = createTool(({ name }) => {
  if (typeof name !== 'string' || name.trim() === '') {
    return { error: 'name must be a non-empty string' };
  }
  const wanted = normalizeName(name);
  const { students } = readData();
  // A full name match takes precedence over a first name match.
  let matches = students.filter((student) => normalizeName(student.name) === wanted);
  if (matches.length === 0) {
    matches = students.filter((student) => normalizeName(student.name).split(' ')[0] === wanted);
  }
  if (matches.length > 1) {
    return { error: `several students match that name: ${matches.map((student) => student.name).join(', ')}` };
  }
  return matches[0] ?? { error: 'student not found' };
});

export const get_student_summary = createTool(({ studentId }) => withStudent(studentId, (data) => {
  const summary = { studentId, delivered: 0, late: 0, pending: 0 };
  for (const practice of data.practices) {
    const delivery = findDelivery(data, studentId, practice.id);
    if (!delivery) {
      summary.pending += 1;
    } else if (delivery.date > practice.dueDate) {
      summary.late += 1;
    } else {
      summary.delivered += 1;
    }
  }
  return summary;
}));

export const get_pending_practices = createTool(({ studentId }) => withStudent(studentId, (data) => {
  const practices = data.practices
    .filter((practice) => !findDelivery(data, studentId, practice.id))
    .map(({ id, title, dueDate }) => ({ id, title, dueDate }));
  return { studentId, practices };
}));

export const TOOLS = {
  get_student_by_name,
  get_student_summary,
  get_pending_practices,
};

function defineTool(name, description, properties) {
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: { type: 'object', additionalProperties: false, properties, required: Object.keys(properties) },
    },
  };
}

const STUDENT_ID = {
  type: 'integer',
  description: 'The id of the student, as returned by get_student_by_name.',
};

export const TOOL_DEFINITIONS = [
  defineTool(
    'get_student_by_name',
    'Finds a student by full name or first name, ignoring case, and returns their id, name and group. '
      + 'Use it first whenever the user refers to a student by name, to obtain the studentId that the other functions need.',
    { name: { type: 'string', description: 'The full name or the first name of the student.' } },
  ),
  defineTool(
    'get_student_summary',
    'Returns how many practices a student has delivered on time, delivered late and not delivered yet. '
      + 'Use it when the user asks about the overall progress of a student or about these counts. '
      + 'Obtain studentId with get_student_by_name.',
    { studentId: STUDENT_ID },
  ),
  defineTool(
    'get_pending_practices',
    'Returns the practices that a student has not delivered yet, with their id, title and due date (YYYY-MM-DD). '
      + 'Use it when the user asks which practices a student still has to deliver or when they are due. '
      + 'Obtain studentId with get_student_by_name.',
    { studentId: STUDENT_ID },
  ),
];
