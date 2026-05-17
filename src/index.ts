import type { App } from 'vue'

/**
 * 用 WeakMap 存储元素 → 事件类型 → 监听函数的映射
 * 避免在 DOM 元素上挂载自定义属性（el._intcpt_xxx）
 */
const handlerMap = new WeakMap<HTMLElement, Map<string, EventListener>>()

/**
 * 获取元素上指定事件类型的监听函数
 */
function getHandler(el: HTMLElement, eventType: string): EventListener | undefined {
  return handlerMap.get(el)?.get(eventType)
}

/**
 * 设置元素上指定事件类型的监听函数
 */
function setHandler(el: HTMLElement, eventType: string, handler: EventListener) {
  let typeMap = handlerMap.get(el)
  if (!typeMap) {
    typeMap = new Map()
    handlerMap.set(el, typeMap)
  }
  typeMap.set(eventType, handler)
}

/**
 * 删除元素上指定事件类型的监听函数
 */
function deleteHandler(el: HTMLElement, eventType: string) {
  handlerMap.get(el)?.delete(eventType)
  // 如果该元素没有其他事件监听了，清理整个 Map
  if (handlerMap.get(el)?.size === 0) {
    handlerMap.delete(el)
  }
}

/**
 * 解析指令值，生成实际的事件处理函数
 * 支持两种格式：
 *   1. 函数：v-intercept="handleDelete"
 *   2. 数组：v-intercept="[handleDelete, 1001]"
 */
function resolveHandler(value: unknown): EventListener | null {
  if (typeof value === 'function') {
    return value as EventListener
  }

  if (Array.isArray(value)) {
    const [fn, ...args] = value
    if (typeof fn !== 'function') {
      console.warn('[vue-intercept-plugin] 数组第一项必须是一个函数')
      return null
    }
    return (event: Event) => { (fn as Function)(...args, event) }
  }

  console.warn(
    '[vue-intercept-plugin] v-intercept 的值必须是函数或 [函数, ...参数] 数组'
  )
  return null
}

/**
 * 在元素上绑定事件
 */
function bindHandler(el: HTMLElement, eventType: string, handler: EventListener) {
  // 清除旧监听
  const oldHandler = getHandler(el, eventType)
  if (oldHandler) {
    el.removeEventListener(eventType, oldHandler)
  }

  el.addEventListener(eventType, handler)
  setHandler(el, eventType, handler)
}

/**
 * 移除元素上的事件监听
 */
function unbindHandler(el: HTMLElement, eventType: string) {
  const handler = getHandler(el, eventType)
  if (handler) {
    el.removeEventListener(eventType, handler)
    deleteHandler(el, eventType)
  }
}

interface DirectiveBinding {
  value: unknown
  arg?: string
}

/**
 * Vue 事件拦截插件
 *
 * 提供 v-intercept 自定义指令，用于拦截事件。
 * 默认拦截 click 事件，可通过指令参数指定其他事件类型。
 * 开发者在使用时，在函数内部自行判断权限并决定是否放行。
 */
const VueInterceptPlugin = {
  install(app: App | any) {
    // SSR 安全：非浏览器环境直接跳过
    if (typeof window === 'undefined') {
      return
    }

    const isVue3 = typeof app.version === 'string'

    function bind(el: HTMLElement, binding: DirectiveBinding) {
      const handler = resolveHandler(binding.value)
      if (!handler) return
      const eventType = binding.arg || 'click'
      bindHandler(el, eventType, handler)
    }

    function unbind(el: HTMLElement, binding: DirectiveBinding) {
      const eventType = binding.arg || 'click'
      unbindHandler(el, eventType)
    }

    const directive = isVue3
      ? { mounted: bind, updated: bind, unmounted: unbind }
      : { bind, update: bind, unbind }

    app.directive('intercept', directive)
  },
}

export default VueInterceptPlugin
// 导出内部函数供测试
export { resolveHandler, bindHandler, unbindHandler }