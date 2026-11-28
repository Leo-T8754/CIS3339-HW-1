<script setup>
defineProps({
  id: { type: String, required: true },
  courses: { type: Array, required: true },
});
const selected = defineModel({ type: String, required: true });
</script>

<template>
  <label :for="id">Course</label>
  <select :id="id" v-model="selected" required>
    <option value="" disabled>Select a course</option>
    <option v-for="course in courses" :key="course.id" :value="course.id">
      {{ course.id }} — {{ course.name }}
    </option>
  </select>
</template>
