import { createApp } from 'vue'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import VueInterceptPlugin from 'vue-intercept-plugin'

const app = createApp(App)
app.use(ElementPlus)
app.use(VueInterceptPlugin)
app.mount('#app')