import { createApp } from 'vue'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import VueInterceptPlugin from 'vue-intercept-plugin'

const hasPermission = false // 模拟权限开关

const app = createApp(App)
app.use(ElementPlus)
app.use(VueInterceptPlugin, {
  check: () => hasPermission,
  onDeny: (ctx) => {
    const msg = `[${new Date().toLocaleTimeString()}] 拦截 ❌`
    console.log(msg, ctx.el)
  },
})
app.mount('#app')
