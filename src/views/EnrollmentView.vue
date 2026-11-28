<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import CourseSelect from '../components/CourseSelect.vue';
import StatusMessage from '../components/StatusMessage.vue';
import StudentTable from '../components/StudentTable.vue';
import { apiRequest } from '../http.js';
import { useRecordsStore } from '../records.js';

const records = useRecordsStore();
const { students, courses } = storeToRefs(records);
const studentId = ref('');
const courseId = ref('');
const rosterCourseId = ref('');
const listedCourseId = ref('');
const roster = ref([]);
const loadingChoices = ref(true);
const choiceError = ref('');
const saving = ref(false);
const enrollmentMessage = ref('');
const enrollmentError = ref('');
const loadingRoster = ref(false);
const rosterError = ref('');

const choiceMessage = computed(() => {
  if (loadingChoices.value) return 'Loading students and courses…';
  if (choiceError.value) return '';
  if (!students.value.length) return 'Add a student on the Students page to enroll them.';
  if (!courses.value.length) return 'Add a course on the Courses page to start enrolling students.';
  return '';
});

const rosterMessage = computed(() => {
  if (loadingRoster.value) return 'Loading enrolled students…';
  if (rosterError.value) return '';
  if (!listedCourseId.value) return 'Select a course to view its roster.';
  const count = roster.value.length;
  if (!count) return 'No students are enrolled in ' + listedCourseId.value + '.';
  return count + (count === 1 ? ' student enrolled in ' : ' students enrolled in ') + listedCourseId.value + '.';
});

watch(rosterCourseId, () => {
  listedCourseId.value = '';
  roster.value = [];
  rosterError.value = '';
});

async function loadChoices() {
  loadingChoices.value = true;
  choiceError.value = '';
  try {
    await Promise.all([records.loadStudents(), records.loadCourses()]);
  } catch (error) {
    choiceError.value = error.message;
  } finally {
    loadingChoices.value = false;
  }
}

async function listStudents() {
  loadingRoster.value = true;
  rosterError.value = '';
  try {
    roster.value = await apiRequest('/courses/' + encodeURIComponent(rosterCourseId.value) + '/students');
    listedCourseId.value = rosterCourseId.value;
  } catch (error) {
    roster.value = [];
    listedCourseId.value = '';
    rosterError.value = error.message;
  } finally {
    loadingRoster.value = false;
  }
}

async function enrollStudent() {
  saving.value = true;
  enrollmentMessage.value = '';
  enrollmentError.value = '';
  const student = students.value.find(({ id }) => id === studentId.value);
  try {
    const enrollment = await apiRequest('/enrollments', {
      method: 'POST',
      body: { studentId: studentId.value, courseId: courseId.value },
    });
    enrollmentMessage.value = 'Enrolled ' + student.name + ' in ' + enrollment.courseId + '.';
    studentId.value = '';
    if (listedCourseId.value === enrollment.courseId) await listStudents();
  } catch (error) {
    enrollmentError.value = error.message;
  } finally {
    saving.value = false;
  }
}

onMounted(loadChoices);
</script>

<template>
  <h1>Enrollment</h1>
  <div class="view-grid">
    <section class="panel" aria-labelledby="enroll-heading">
      <h2 id="enroll-heading">Enroll a Student</h2>
      <StatusMessage :message="choiceMessage" :error="choiceError" />
      <button v-if="choiceError" class="secondary" type="button" @click="loadChoices">Retry</button>

      <form @submit.prevent="enrollStudent">
        <fieldset :disabled="loadingChoices || !!choiceError || !students.length || !courses.length || saving || loadingRoster">
          <div class="field-stack">
            <div>
              <label for="enrollment-student">Student</label>
              <select id="enrollment-student" v-model="studentId" required>
                <option value="" disabled>Select a student</option>
                <option v-for="student in students" :key="student.id" :value="student.id">
                  {{ student.name }} ({{ student.id }})
                </option>
              </select>
            </div>
            <div>
              <CourseSelect id="enrollment-course" v-model="courseId" :courses="courses" />
            </div>
          </div>
          <button type="submit">{{ saving ? 'Enrolling…' : 'Enroll Student' }}</button>
        </fieldset>
      </form>
      <StatusMessage :message="enrollmentMessage" :error="enrollmentError" success />
    </section>

    <section class="panel" aria-labelledby="roster-heading">
      <h2 id="roster-heading">Students in Course</h2>
      <form @submit.prevent="listStudents">
        <fieldset :disabled="loadingChoices || !!choiceError || !courses.length || loadingRoster || saving">
          <CourseSelect id="roster-course" v-model="rosterCourseId" :courses="courses" />
          <button type="submit">{{ loadingRoster ? 'Loading…' : 'List Students' }}</button>
        </fieldset>
      </form>
      <StatusMessage :message="rosterMessage" :error="rosterError" />
      <StudentTable v-if="roster.length" :students="roster" />
    </section>
  </div>
</template>
