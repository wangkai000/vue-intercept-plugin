import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { bindHandler, unbindHandler, resolveHandler } from '../index'
import VueInterceptPlugin from '../index'
import type { InterceptOptions, InterceptContext } from '../index'

// ============================================================
// resolveHandler tests
// ============================================================
describe('resolveHandler', () => {
  it('returns the function as-is when a function is passed', () => {
    const fn = () => {}
    expect(resolveHandler(fn)).toBe(fn)
  })

  it('returns the function from [fn] array', () => {
    const fn = () => {}
    expect(resolveHandler([fn])).toBe(fn)
  })

  it('returns a wrapper that calls fn with args from [fn, arg1, arg2]', () => {
    const fn = vi.fn()
    const wrapped = resolveHandler([fn, 1001, 'abc'])
    expect(wrapped).not.toBe(fn)
    wrapped()
    expect(fn).toHaveBeenCalledWith(1001, 'abc')
  })

  it('returns null and warns when value is not a function or array', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveHandler('not fn')).toBeNull()
    expect(resolveHandler(123)).toBeNull()
    expect(resolveHandler(null)).toBeNull()
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('returns null and warns when array first item is not a function', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveHandler(['delete', () => {}])).toBeNull()
    expect(resolveHandler([123])).toBeNull()
    warnSpy.mockRestore()
  })

  it('returns null and warns when array is empty', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveHandler([])).toBeNull()
    warnSpy.mockRestore()
  })
})

// ============================================================
// bindHandler / unbindHandler tests
// ============================================================
describe('bindHandler / unbindHandler', () => {
  let el: HTMLElement

  beforeEach(() => {
    el = document.createElement('div')
  })

  afterEach(() => {
    unbindHandler(el)
  })

  it('binds click event and triggers handler on click', () => {
    const fn = vi.fn()
    bindHandler(el, fn)
    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('replaces old listener on re-bind without duplicate triggers', () => {
    const fn1 = vi.fn()
    const fn2 = vi.fn()
    bindHandler(el, fn1)
    bindHandler(el, fn2)
    el.click()
    expect(fn1).not.toHaveBeenCalled()
    expect(fn2).toHaveBeenCalledTimes(1)
  })

  it('does not trigger handler after unbindHandler', () => {
    const fn = vi.fn()
    bindHandler(el, fn)
    unbindHandler(el)
    el.click()
    expect(fn).not.toHaveBeenCalled()
  })
})

// ============================================================
// Plugin install tests
// ============================================================
describe('VueInterceptPlugin.install', () => {
  const defaultOptions: InterceptOptions = {
    check: () => true,
    onDeny: vi.fn(),
  }

  function createVue3App() {
    return { version: '3.4.0', directive: vi.fn() }
  }

  function createVue2App() {
    return { directive: vi.fn() }
  }

  function getDirective(app: any) {
    return app.directive.mock.calls[0][1]
  }

  // --- Registration ---

  it('registers intercept directive in Vue 3 mode', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    expect(app.directive).toHaveBeenCalledWith('intercept', expect.any(Object))
  })

  it('registers intercept directive in Vue 2 mode', () => {
    const app = createVue2App()
    VueInterceptPlugin.install(app, defaultOptions)
    expect(app.directive).toHaveBeenCalledWith('intercept', expect.any(Object))
  })

  it('Vue 3 directive has mounted / updated / unmounted hooks', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)
    expect(directive).toHaveProperty('mounted')
    expect(directive).toHaveProperty('updated')
    expect(directive).toHaveProperty('unmounted')
    expect(directive).not.toHaveProperty('bind')
  })

  it('Vue 2 directive has bind / update / unbind hooks', () => {
    const app = createVue2App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)
    expect(directive).toHaveProperty('bind')
    expect(directive).toHaveProperty('update')
    expect(directive).toHaveProperty('unbind')
    expect(directive).not.toHaveProperty('mounted')
  })

  // --- Function-only format ---

  it('calls handler when check returns true — function-only', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: fn })

    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('handler receives no arguments — function-only', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: fn })

    el.click()
    expect(fn).toHaveBeenCalledWith()
  })

  // --- Array format [fn, ...args] ---

  it('calls handler from [fn] array — no extra args', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: [fn] })

    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('calls handler with args from [fn, arg1]', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: [fn, 1001] })

    el.click()
    expect(fn).toHaveBeenCalledWith(1001)
  })

  it('calls handler with multiple args from [fn, arg1, arg2, arg3]', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: [fn, 'a', 'b', 'c'] })

    el.click()
    expect(fn).toHaveBeenCalledWith('a', 'b', 'c')
  })

  // --- Denied ---

  it('does NOT call handler when check returns false', () => {
    const options: InterceptOptions = { check: () => false }
    const app = createVue3App()
    VueInterceptPlugin.install(app, options)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: fn })

    el.click()
    expect(fn).not.toHaveBeenCalled()
  })

  it('calls onDeny with InterceptContext when check returns false', () => {
    const onDeny = vi.fn()
    const options: InterceptOptions = { check: () => false, onDeny }
    const app = createVue3App()
    VueInterceptPlugin.install(app, options)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    const value = [fn, 'delete']
    directive.mounted(el, { value })

    el.click()
    expect(fn).not.toHaveBeenCalled()
    expect(onDeny).toHaveBeenCalledTimes(1)

    const ctx = onDeny.mock.calls[0][0] as InterceptContext
    expect(ctx.el).toBe(el)
    expect(typeof ctx.handler).toBe('function')
    expect(ctx.value).toBe(value)
  })

  // --- InterceptContext ---

  it('check receives full InterceptContext', () => {
    const check = vi.fn().mockReturnValue(true)
    const options: InterceptOptions = { check }
    const app = createVue3App()
    VueInterceptPlugin.install(app, options)
    const directive = getDirective(app)

    const el = document.createElement('button')
    el.dataset.role = 'admin'
    const fn = vi.fn()
    const value = [fn, 'delete', 1001]
    directive.mounted(el, { value })

    el.click()
    expect(check).toHaveBeenCalledTimes(1)

    const ctx = check.mock.calls[0][0] as InterceptContext
    expect(ctx.el).toBe(el)
    expect(ctx.el.dataset.role).toBe('admin')
    expect(typeof ctx.handler).toBe('function')
    expect(ctx.value).toBe(value)
  })

  it('check receives raw value array for permission logic', () => {
    const check = vi.fn((ctx: InterceptContext) => {
      const arr = ctx.value as any[]
      return Array.isArray(arr) && arr[1] === 'delete'
    })
    const options: InterceptOptions = { check }
    const app = createVue3App()
    VueInterceptPlugin.install(app, options)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: [fn, 'delete'] })
    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('check can use el.dataset for permission logic', () => {
    const options: InterceptOptions = {
      check: (ctx) => ctx.el.dataset.admin === 'true',
    }
    const app = createVue3App()
    VueInterceptPlugin.install(app, options)
    const directive = getDirective(app)

    const el1 = document.createElement('button')
    el1.dataset.admin = 'true'
    const fn1 = vi.fn()
    directive.mounted(el1, { value: fn1 })
    el1.click()
    expect(fn1).toHaveBeenCalledTimes(1)

    const el2 = document.createElement('button')
    const fn2 = vi.fn()
    directive.mounted(el2, { value: fn2 })
    el2.click()
    expect(fn2).not.toHaveBeenCalled()
  })

  it('onDeny receives context for custom messages', () => {
    const messages: string[] = []
    const options: InterceptOptions = {
      check: () => false,
      onDeny: (ctx) => {
        messages.push(`Denied on ${ctx.el.tagName}`)
      },
    }
    const app = createVue3App()
    VueInterceptPlugin.install(app, options)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: fn })
    el.click()
    expect(messages).toEqual(['Denied on BUTTON'])
  })

  // --- Invalid value ---

  it('warns and skips when value is invalid', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: 'not a function' })
    el.click()
    expect(fn).not.toHaveBeenCalled()
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  // --- No check function ---

  it('warns and denies all when no check function is provided', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const app = createVue3App()
    VueInterceptPlugin.install(app)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: fn })
    el.click()
    expect(fn).not.toHaveBeenCalled()
    expect(warnSpy).toHaveBeenCalledWith(
      '[vue-intercept-plugin] No check function provided. All clicks will be denied.'
    )
    warnSpy.mockRestore()
  })

  // --- Cleanup ---

  it('removes event listener on Vue 3 unmounted', () => {
    const app = createVue3App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    const binding = { value: fn }
    directive.mounted(el, binding)
    directive.unmounted(el, binding)
    el.click()
    expect(fn).not.toHaveBeenCalled()
  })

  it('removes event listener on Vue 2 unbind', () => {
    const app = createVue2App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    const binding = { value: fn }
    directive.bind(el, binding)
    directive.unbind(el, binding)
    el.click()
    expect(fn).not.toHaveBeenCalled()
  })

  // --- SSR ---

  it('skips directive registration in SSR', () => {
    const originalWindow = (globalThis as any).window
    ;(globalThis as any).window = undefined
    const app = createVue3App()
    expect(() => VueInterceptPlugin.install(app, defaultOptions)).not.toThrow()
    expect(app.directive).not.toHaveBeenCalled()
    ;(globalThis as any).window = originalWindow
  })

  // --- Vue 2 ---

  it('binds click event on Vue 2 bind and calls handler when check passes', () => {
    const app = createVue2App()
    VueInterceptPlugin.install(app, defaultOptions)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.bind(el, { value: fn })
    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('denies click on Vue 2 bind when check fails', () => {
    const options: InterceptOptions = { check: () => false }
    const app = createVue2App()
    VueInterceptPlugin.install(app, options)
    const directive = getDirective(app)

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.bind(el, { value: fn })
    el.click()
    expect(fn).not.toHaveBeenCalled()
  })
})
