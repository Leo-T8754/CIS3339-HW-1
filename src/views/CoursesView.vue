<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { storeToRefs } from 'pinia';
import StatusMessage from '../components/StatusMessage.vue';
import { useRecordsStore } from '../records.js';

const records = useRecordsStore();
const { courses } = storeToRefs(records);
const form = reactive({ id: '', name: '' });
const loading = ref(true);
const saving = ref(false);
const deletingId = ref('');
const loadError = ref('');
const addError = ref('');
const addMessage = ref('');
const deleteError = ref('');
const deleteMessage = ref('');

const listMessage = computed(() => {
  if (loading.value) return 'Loading courses…';
  if (loadError.value) return '';
  const count = courses.value.length;
  if (!count) return 'No courses yet. Add a course to get started.';
  return count === 1 ? '1 course' : count + ' courses';
});

async function listCourses() {
  loading.value = true;
  loadError.value = '';
  try {
    await records.loadCourses();
  } catch (error) {
    loadError.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function addCourse() {
  saving.value = true;
  addMessage.value = '';
  addError.value = '';
  try {
    const course = await records.addCourse(form);
    Object.assign(form, { id: '', name: '' });
    addMessage.value = 'Added ' + course.id + ' — ' + course.name + '.';
  } catch (error) {
    addError.value = error.message;
  } finally {
    saving.value = false;
  }
}

async function deleteCourse(course) {
  if (!window.confirm('Delete ' + course.id + ' (' + course.name + ')? Its enrollments will also be removed.')) return;

  deletingId.value = course.id;
  deleteMessage.value = '';
  deleteError.value = '';
  try {
    await records.deleteCourse(course.id);
    deleteMessage.value = 'Deleted ' + course.id + '.';
  } catch (error) {
    deleteError.value = error.message;
  } finally {
    deletingId.value = '';
  }
}

onMounted(listCourses);
</script>

<template>
  <h1>Courses</h1>
  <div class="view-grid">
    <section class="panel" aria-labelledby="add-course-heading">
      <h2 id="add-course-heading">Add a Course</h2>
      <form @submit.prevent="addCourse">
        <fieldset :disabled="saving">
          <div class="field-stack">
            <div>
              <label for="course-id">Course ID</label>
              <input id="course-id" v-model.trim="form.id" required maxlength="32">
            </div>
            <div>
              <label for="course-name">Course name</label>
              <input id="course-name" v-model.trim="form.name" required maxlength="160">
            </div>
          </div>
          <button type="submit">{{ saving ? 'Adding…' : 'Add Course' }}</button>
        </fieldset>
      </form>
      <StatusMessage :message="addMessage" :error="addError" success />
    </section>

    <section class="panel" aria-labelledby="course-list-heading">
      <div class="panel-heading">
        <h2 id="course-list-heading">Course List</h2>
        <button class="secondary" type="button" :disabled="loading || !!deletingId" @click="listCourses">
          List Courses
        </button>
      </div>
      <StatusMessage :message="listMessage" :error="loadError" />
      <StatusMessage :message="deleteMessage" :error="deleteError" success />
      <div v-if="courses.length" class="table-wrap" tabindex="0" role="region" aria-label="Course records">
        <table>
          <thead>
            <tr>
              <th scope="col">Course ID</th>
              <th scope="col">Course name</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="course in courses" :key="course.id">
              <th scope="row">{{ course.id }}</th>
              <td>{{ course.name }}</td>
              <td>
                <button
                  class="danger"
                  type="button"
                  :aria-label="'Delete ' + course.id"
                  :disabled="!!deletingId"
                  @click="deleteCourse(course)"
                >
                  {{ deletingId === course.id ? 'Deleting…' : 'Delete' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
