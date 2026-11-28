import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiRequest } from './http.js';

function useDirectory(path, sortKey) {
  const records = ref([]);
  let revision = 0;

  async function load() {
    const requestedRevision = revision;
    const latest = await apiRequest(path);
    // A response that started before a local write may contain older data.
    if (requestedRevision !== revision) return load();
    records.value = latest;
  }

  async function add(body) {
    const record = await apiRequest(path, { method: 'POST', body });
    revision++;
    const updated = records.value.filter(({ id }) => id !== record.id);
    records.value = [...updated, record].sort((a, b) => a[sortKey].localeCompare(b[sortKey]));
    return record;
  }

  async function remove(id) {
    await apiRequest(path + '/' + encodeURIComponent(id), { method: 'DELETE' });
    revision++;
    records.value = records.value.filter((record) => record.id !== id);
  }

  return { records, load, add, remove };
}

export const useRecordsStore = defineStore('records', () => {
  const students = useDirectory('/students', 'name');
  const courses = useDirectory('/courses', 'id');

  return {
    students: students.records,
    courses: courses.records,
    loadStudents: students.load,
    loadCourses: courses.load,
    addStudent: students.add,
    addCourse: courses.add,
    deleteStudent: students.remove,
    deleteCourse: courses.remove,
  };
});
