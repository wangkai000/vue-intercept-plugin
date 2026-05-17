import Vue from 'vue'
import App from './App.vue'
import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
import VueInterceptPlugin from 'vue-intercept-plugin'

Vue.use(ElementUI)
Vue.use(VueInterceptPlugin)

new Vue({
  render: (h) => h(App),
}).$mount('#app')