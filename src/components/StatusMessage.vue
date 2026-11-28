<script setup>
defineProps({
  message: String,
  error: String,
  success: Boolean,
});
</script>

<template>
  <p class="feedback" :class="{ 'feedback--success': success }" role="status">{{ message }}</p>
  <p class="feedback feedback--error" role="alert">{{ error }}</p>
</template>
