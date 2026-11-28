export const studentFields = {
  name: { label: 'Name', maxLength: 120 },
  id: { label: 'Student ID', maxLength: 24 },
  phone: { label: 'Phone number', maxLength: 32 },
  zip: { label: 'ZIP code', maxLength: 12 },
};

export const courseFields = {
  id: { label: 'Course ID', maxLength: 32 },
  name: { label: 'Course name', maxLength: 160 },
};

export const enrollmentFields = {
  studentId: studentFields.id,
  courseId: courseFields.id,
};

async function ensureCollection(db, name, fields) {
  const properties = Object.fromEntries(Object.entries(fields).map(([field, { maxLength }]) => [
    field,
    { bsonType: 'string', minLength: 1, maxLength },
  ]));
  const validator = {
    $jsonSchema: { bsonType: 'object', required: Object.keys(fields), properties },
  };

  try {
    return await db.createCollection(name, { validator });
  } catch (error) {
    if (error.code !== 48) throw error; // NamespaceExists with different options
    await db.command({ collMod: name, validator });
    return db.collection(name);
  }
}

export async function initializeDatabase(db) {
  const [students, courses, enrollments] = await Promise.all([
    ensureCollection(db, 'students', studentFields),
    ensureCollection(db, 'courses', courseFields),
    ensureCollection(db, 'enrollments', enrollmentFields),
  ]);

  await Promise.all([
    students.createIndex({ id: 1 }, { unique: true }),
    courses.createIndex({ id: 1 }, { unique: true }),
    enrollments.createIndexes([
      { key: { courseId: 1, studentId: 1 }, unique: true },
      { key: { studentId: 1 } },
    ]),
  ]);

  return { students, courses, enrollments };
}
