<script setup>
defineProps({
  students: { type: Array, required: true },
  canDelete: Boolean,
  deletingId: { type: String, default: '' },
});

defineEmits(['delete']);
</script>

<template>
  <div class="table-wrap" tabindex="0" role="region" aria-label="Student records">
    <table class="student-table">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Student ID</th>
          <th scope="col">Phone</th>
          <th scope="col">ZIP code</th>
          <th v-if="canDelete" scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="student in students" :key="student.id">
          <th scope="row">{{ student.name }}</th>
          <td>{{ student.id }}</td>
          <td>{{ student.phone }}</td>
          <td>{{ student.zip }}</td>
          <td v-if="canDelete">
            <button
              class="danger"
              type="button"
              :aria-label="'Delete ' + student.name + ' (' + student.id + ')'"
              :disabled="!!deletingId"
              @click="$emit('delete', student)"
            >
              {{ deletingId === student.id ? 'Deleting…' : 'Delete' }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
