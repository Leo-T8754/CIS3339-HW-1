import { Router } from 'express';
import { courseFields, enrollmentFields, studentFields } from './database.js';

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function readText(value, { label, maxLength }) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new RequestError(400, label + ' is required.');
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new RequestError(400, label + ' must be ' + maxLength + ' characters or fewer.');
  }
  return trimmed;
}

function readFields(body, fields) {
  return Object.fromEntries(Object.entries(fields).map(([field, rule]) => [
    field,
    readText(body?.[field], rule),
  ]));
}

function normalizeId(value) {
  return value.replace(/\s+/g, ' ').toUpperCase();
}

function readId(value, rule) {
  const id = normalizeId(readText(value, rule));
  if (id.length > rule.maxLength || id === '.' || id === '..') {
    throw new RequestError(400, rule.label + ' is invalid.');
  }
  return id;
}

async function addRecord(collection, record, duplicateMessage) {
  try {
    await collection.insertOne({ ...record });
  } catch (error) {
    if (error.code === 11000) throw new RequestError(409, duplicateMessage);
    throw error;
  }
}

async function requireRecord(collection, id, message) {
  if (!(await collection.findOne({ id }, { projection: { _id: 1 } }))) {
    throw new RequestError(404, message);
  }
}

const publicFields = { projection: { _id: 0 } };

export function createApi({ students, courses, enrollments }) {
  const api = Router();

  // On standalone MongoDB, one app process serializes writes that affect relationships.
  let pendingWrite = Promise.resolve();
  function write(operation) {
    const result = pendingWrite.then(operation);
    pendingWrite = result.catch(() => {});
    return result;
  }

  async function deleteWithEnrollments(collection, id, related, missingMessage) {
    // Deleting child records first also keeps references valid if deletion is interrupted.
    await enrollments.deleteMany(related);
    const { deletedCount } = await collection.deleteOne({ id });
    if (!deletedCount) throw new RequestError(404, missingMessage);
  }

  api.get('/students', async (req, res) => {
    let filter = {};
    if (req.query.name !== undefined) {
      const name = readText(req.query.name, studentFields.name);
      const literal = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter = { name: { $regex: literal, $options: 'i' } };
    }
    const records = await students.find(filter, publicFields).sort({ name: 1, id: 1 }).toArray();
    res.json(records);
  });

  api.post('/students', async (req, res) => {
    const student = readFields(req.body, studentFields);
    student.id = readId(student.id, studentFields.id);
    await write(() => addRecord(students, student, 'That student ID already exists.'));
    res.status(201).json(student);
  });

  api.delete('/students/:id', async (req, res) => {
    const id = readId(req.params.id, studentFields.id);
    await write(() => deleteWithEnrollments(students, id, { studentId: id }, 'Student not found.'));
    res.sendStatus(204);
  });

  api.get('/courses', async (_req, res) => {
    res.json(await courses.find({}, publicFields).sort({ id: 1 }).toArray());
  });

  api.post('/courses', async (req, res) => {
    const course = readFields(req.body, courseFields);
    course.id = readId(course.id, courseFields.id);
    await write(() => addRecord(courses, course, 'That course ID already exists.'));
    res.status(201).json(course);
  });

  api.delete('/courses/:id', async (req, res) => {
    const id = readId(req.params.id, courseFields.id);
    await write(() => deleteWithEnrollments(courses, id, { courseId: id }, 'Course not found.'));
    res.sendStatus(204);
  });

  api.post('/enrollments', async (req, res) => {
    const fields = readFields(req.body, enrollmentFields);
    const studentId = readId(fields.studentId, studentFields.id);
    const courseId = readId(fields.courseId, courseFields.id);
    const enrollment = { studentId, courseId };

    await write(async () => {
      await requireRecord(students, studentId, 'Student not found.');
      await requireRecord(courses, courseId, 'Course not found.');
      await addRecord(enrollments, enrollment, 'This student is already enrolled in the course.');
    });
    res.status(201).json(enrollment);
  });

  api.get('/courses/:id/students', async (req, res) => {
    const courseId = readId(req.params.id, courseFields.id);
    await requireRecord(courses, courseId, 'Course not found.');
    const roster = await enrollments.aggregate([
      { $match: { courseId } },
      { $lookup: { from: 'students', localField: 'studentId', foreignField: 'id', as: 'student' } },
      { $unwind: '$student' },
      { $replaceWith: '$student' },
      { $project: { _id: 0 } },
      { $sort: { name: 1, id: 1 } },
    ]).toArray();
    res.json(roster);
  });

  api.use((_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
  return api;
}

export function handleRequestError(error, _req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof RequestError) return res.status(error.status).json({ error: error.message });
  if (error.type === 'entity.parse.failed' || error instanceof URIError) {
    return res.status(400).json({ error: 'The request is malformed.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request is too large.' });
  }
  if (error.code === 121) {
    return res.status(400).json({ error: 'The record did not pass database validation.' });
  }
  if (['MongoNetworkError', 'MongoNetworkTimeoutError', 'MongoServerSelectionError'].includes(error.name)) {
    return res.status(503).json({ error: 'MongoDB is unavailable. Try again after it starts.' });
  }

  console.error(error);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
}
