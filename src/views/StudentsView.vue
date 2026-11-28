<script setup>
import { computed, reactive, ref } from 'vue';
import StatusMessage from '../components/StatusMessage.vue';
import StudentTable from '../components/StudentTable.vue';
import { apiRequest } from '../http.js';
import { useRecordsStore } from '../records.js';

const records = useRecordsStore();
const form = reactive({ name: '', id: '', phone: '', zip: '' });
const query = ref('');
const searchedName = ref('');
const results = ref([]);
const searching = ref(false);
const saving = ref(false);
const deletingId = ref('');
const searchError = ref('');
const addError = ref('');
const addMessage = ref('');
const deleteError = ref('');
const deleteMessage = ref('');

const resultsMessage = computed(() => {
  if (searching.value) return 'Searching…';
  if (searchError.value) return '';
  if (!searchedName.value) return 'Student search results will appear here.';
  const count = results.value.length;
  if (!count) return 'No students found for “' + searchedName.value + '”.';
  return count === 1 ? '1 student found.' : count + ' students found.';
});

async function searchStudents() {
  searchError.value = '';
  deleteMessage.value = '';
  deleteError.value = '';
  results.value = [];
  if (!query.value) {
    searchError.value = 'Enter a student name.';
    return;
  }

  searching.value = true;
  searchedName.value = query.value;
  try {
    results.value = await apiRequest('/students?' + new URLSearchParams({ name: searchedName.value }));
  } catch (error) {
    searchError.value = error.message;
  } finally {
    searching.value = false;
  }
}

async function addStudent() {
  saving.value = true;
  addMessage.value = '';
  addError.value = '';
  try {
    const student = await records.addStudent(form);
    Object.assign(form, { name: '', id: '', phone: '', zip: '' });
    addMessage.value = 'Added ' + student.name + ' (' + student.id + ').';
  } catch (error) {
    addError.value = error.message;
  } finally {
    saving.value = false;
  }
}

async function deleteStudent(student) {
  if (!window.confirm('Delete ' + student.name + ' (' + student.id + ')? Their enrollments will also be removed.')) return;

  deletingId.value = student.id;
  deleteMessage.value = '';
  deleteError.value = '';
  try {
    await records.deleteStudent(student.id);
    results.value = results.value.filter(({ id }) => id !== student.id);
    deleteMessage.value = 'Deleted ' + student.name + ' (' + student.id + ').';
  } catch (error) {
    deleteError.value = error.message;
  } finally {
    deletingId.value = '';
  }
}
</script>

<template>
  <h1>Students</h1>
  <div class="view-grid">
    <section class="panel" aria-labelledby="search-heading">
      <h2 id="search-heading">Search for a Student</h2>
      <form @submit.prevent="searchStudents">
        <label for="student-search">Student name</label>
        <input id="student-search" v-model.trim="query" type="search" required maxlength="120">
        <button type="submit" :disabled="searching || !!deletingId">Search</button>
      </form>
    </section>

    <section class="panel" aria-labelledby="add-student-heading">
      <h2 id="add-student-heading">Add a Student</h2>
      <form @submit.prevent="addStudent">
        <fieldset :disabled="saving">
          <div class="fields-grid">
            <div>
              <label for="student-name">Name</label>
              <input id="student-name" v-model.trim="form.name" autocomplete="name" required maxlength="120">
            </div>
            <div>
              <label for="student-id">Student ID</label>
              <input id="student-id" v-model.trim="form.id" required maxlength="24">
            </div>
            <div>
              <label for="student-phone">Phone number</label>
              <input id="student-phone" v-model.trim="form.phone" type="tel" autocomplete="tel" required maxlength="32">
            </div>
            <div>
              <label for="student-zip">ZIP code</label>
              <input id="student-zip" v-model.trim="form.zip" autocomplete="postal-code" required maxlength="12">
            </div>
          </div>
          <button type="submit">{{ saving ? 'Adding…' : 'Add Student' }}</button>
        </fieldset>
      </form>
      <StatusMessage :message="addMessage" :error="addError" success />
    </section>

    <section class="panel panel--full" aria-labelledby="search-results-heading">
      <h2 id="search-results-heading">Search Results</h2>
      <StatusMessage :message="resultsMessage" :error="searchError" />
      <StatusMessage :message="deleteMessage" :error="deleteError" success />
      <StudentTable
        v-if="results.length"
        :students="results"
        :deleting-id="deletingId"
        can-delete
        @delete="deleteStudent"
      />
    </section>
  </div>
</template>
