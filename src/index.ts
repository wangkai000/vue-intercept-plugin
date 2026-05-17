export interface InterceptContext {
  /** The element the directive is bound to */
  el: HTMLElement
  /** The handler function to call when check passes */
  handler: Function
  /** Raw directive value — function or [fn, ...args] */
  value: unknown
}

type CheckFn = (ctx: InterceptContext) => boolean
type OnDenyFn = (ctx: InterceptContext) => void

export interface InterceptOptions {
  /** Return true to allow the click, false to deny */
  check: CheckFn
  /** Called when the click is denied */
  onDeny?: OnDenyFn
}

interface DirectiveBinding {
  value: unknown
}

const handlerMap = new WeakMap<HTMLElement, EventListener>()

function bindHandler(el: HTMLElement, handler: EventListener) {
  const oldHandler = handlerMap.get(el)
  if (oldHandler) {
    el.removeEventListener('click', oldHandler)
  }
  el.addEventListener('click', handler)
  handlerMap.set(el, handler)
}

function unbindHandler(el: HTMLElement) {
  const handler = handlerMap.get(el)
  if (handler) {
    el.removeEventListener('click', handler)
    handlerMap.delete(el)
  }
}

/**
 * Resolves directive value into a callable handler.
 *
 * Two formats:
 *   1. Function:    v-intercept="handleDelete"
 *   2. [fn, ...args]: v-intercept="[handleDelete, 1001, 'abc']"
 */
function resolveHandler(value: unknown): Function | null {
  if (typeof value === 'function') {
    return value
  }

  if (Array.isArray(value) && value.length > 0) {
    const [fn, ...args] = value
    if (typeof fn !== 'function') {
      console.warn(
        '[vue-intercept-plugin] The first item in the array must be a function. Example: v-intercept="[handleDelete, 1001]"'
      )
      return null
    }
    return args.length > 0 ? () => fn(...args) : fn
  }

  console.warn(
    '[vue-intercept-plugin] Value must be a function or [function, ...args] array. Example: v-intercept="handleDelete" or v-intercept="[handleDelete, 1001]"'
  )
  return null
}

const VueInterceptPlugin = {
  install(app: any, options?: InterceptOptions) {
    if (typeof window === 'undefined') return

    const checkFn: CheckFn =
      options?.check ??
      (() => {
        console.warn('[vue-intercept-plugin] No check function provided. All clicks will be denied.')
        return false
      })
    const onDenyFn: OnDenyFn | undefined = options?.onDeny

    const isVue3 = typeof app.version === 'string'

    function bind(el: HTMLElement, binding: DirectiveBinding) {
      const handler = resolveHandler(binding.value)
      if (!handler) return

      const ctx: InterceptContext = {
        el,
        handler,
        value: binding.value,
      }

      const wrappedHandler: EventListener = () => {
        if (checkFn(ctx)) {
          handler()
        } else {
          onDenyFn?.(ctx)
        }
      }

      bindHandler(el, wrappedHandler)
    }

    function unbind(el: HTMLElement) {
      unbindHandler(el)
    }

    const directive = isVue3
      ? { mounted: bind, updated: bind, unmounted: unbind }
      : { bind, update: bind, unbind }

    app.directive('intercept', directive)
  },
}

export default VueInterceptPlugin
export { bindHandler, unbindHandler, resolveHandler }
