import Vue from 'vue'
import App from './App.vue'
import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
import VueInterceptPlugin from 'vue-intercept-plugin'

const hasPermission = false // 模拟权限开关

Vue.use(ElementUI)
Vue.use(VueInterceptPlugin, {
  check: () => hasPermission,
  onDeny: (ctx) => {
    const msg = `[${new Date().toLocaleTimeString()}] 拦截 ❌`
    console.log(msg, ctx.el)
  },
})

new Vue({
  render: (h) => h(App),
}).$mount('#app')
