<script setup>
import { RouterLink, RouterView } from 'vue-router';
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="shell header-inner">
      <RouterLink class="brand" to="/">Student Management</RouterLink>
      <nav aria-label="Main navigation">
        <RouterLink to="/">Students</RouterLink>
        <RouterLink to="/courses">Courses</RouterLink>
        <RouterLink to="/enrollment">Enrollment</RouterLink>
      </nav>
    </div>
  </header>

  <main id="main" class="shell content" tabindex="-1">
    <RouterView />
  </main>
</template>
