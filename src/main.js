import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import StudentsView from './views/StudentsView.vue';
import CoursesView from './views/CoursesView.vue';
import EnrollmentView from './views/EnrollmentView.vue';
import './style.css';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: StudentsView },
    { path: '/courses', component: CoursesView },
    { path: '/enrollment', component: EnrollmentView },
  ],
  scrollBehavior: () => ({ top: 0 }),
});

createApp(App).use(createPinia()).use(router).mount('#app');
