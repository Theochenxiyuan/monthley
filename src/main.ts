import './assets/main.css';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';
import App from './App.vue';
import router from './router';
import i18n from './i18n';

createApp(App)
  .use(createPinia())
  .use(PrimeVue, { unstyled: true })
  .use(ConfirmationService)
  .use(ToastService)
  .use(router)
  .use(i18n)
  .mount('#app');
