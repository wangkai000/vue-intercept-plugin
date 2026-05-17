import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { resolveHandler, bindHandler, unbindHandler } from '../index'
import VueInterceptPlugin from '../index'

// ============================================================
// resolveHandler 测试
// ============================================================
describe('resolveHandler', () => {
  it('直接传函数时，原样返回', () => {
    const fn = () => {}
    const result = resolveHandler(fn)
    expect(result).toBe(fn)
  })

  it('传数组 [fn] 时，返回包装函数，事件对象作为参数传入', () => {
    const fn = vi.fn()
    const handler = resolveHandler([fn])
    expect(handler).toBeInstanceOf(Function)
    expect(handler).not.toBe(fn)

    const event = new Event('click')
    handler!(event)
    expect(fn).toHaveBeenCalledWith(event)
  })

  it('传数组 [fn, arg1] 时，事件对象追加到末尾', () => {
    const fn = vi.fn()
    const handler = resolveHandler([fn, 1001])
    const event = new Event('click')
    handler!(event)
    expect(fn).toHaveBeenCalledWith(1001, event)
  })

  it('传数组 [fn, arg1, arg2] 时，事件对象追加到末尾', () => {
    const fn = vi.fn()
    const handler = resolveHandler([fn, 'a', 'b'])
    const event = new Event('click')
    handler!(event)
    expect(fn).toHaveBeenCalledWith('a', 'b', event)
  })

  it('传数组但第一项不是函数时，返回 null 并 warn', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = resolveHandler([123, 'foo'])
    expect(result).toBeNull()
    expect(warnSpy).toHaveBeenCalledWith(
      '[vue-intercept-plugin] 数组第一项必须是一个函数'
    )
    warnSpy.mockRestore()
  })

  it('传非函数非数组的值时，返回 null 并 warn', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = resolveHandler('not a function')
    expect(result).toBeNull()
    expect(warnSpy).toHaveBeenCalledWith(
      '[vue-intercept-plugin] v-intercept 的值必须是函数或 [函数, ...参数] 数组'
    )
    warnSpy.mockRestore()
  })

  it('传 null 时返回 null', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = resolveHandler(null)
    expect(result).toBeNull()
    warnSpy.mockRestore()
  })

  it('传 undefined 时返回 null', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const result = resolveHandler(undefined)
    expect(result).toBeNull()
    warnSpy.mockRestore()
  })
})

// ============================================================
// bindHandler / unbindHandler 测试
// ============================================================
describe('bindHandler / unbindHandler', () => {
  let el: HTMLElement

  beforeEach(() => {
    el = document.createElement('div')
  })

  afterEach(() => {
    unbindHandler(el, 'click')
    unbindHandler(el, 'change')
  })

  it('绑定 click 事件后，点击触发处理函数', () => {
    const fn = vi.fn()
    bindHandler(el, 'click', fn)
    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('绑定 change 事件后，change 触发处理函数', () => {
    const fn = vi.fn()
    bindHandler(el, 'change', fn)
    el.dispatchEvent(new Event('change'))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('重复绑定时自动替换旧监听，不会重复触发', () => {
    const fn1 = vi.fn()
    const fn2 = vi.fn()
    bindHandler(el, 'click', fn1)
    bindHandler(el, 'click', fn2)
    el.click()
    expect(fn1).not.toHaveBeenCalled()
    expect(fn2).toHaveBeenCalledTimes(1)
  })

  it('unbindHandler 后不再触发', () => {
    const fn = vi.fn()
    bindHandler(el, 'click', fn)
    unbindHandler(el, 'click')
    el.click()
    expect(fn).not.toHaveBeenCalled()
  })

  it('不同事件类型互不干扰', () => {
    const clickFn = vi.fn()
    const changeFn = vi.fn()
    bindHandler(el, 'click', clickFn)
    bindHandler(el, 'change', changeFn)

    el.click()
    expect(clickFn).toHaveBeenCalledTimes(1)
    expect(changeFn).not.toHaveBeenCalled()

    el.dispatchEvent(new Event('change'))
    expect(changeFn).toHaveBeenCalledTimes(1)
    expect(clickFn).toHaveBeenCalledTimes(1)
  })

  it('unbindHandler 只清理指定事件类型', () => {
    const clickFn = vi.fn()
    const changeFn = vi.fn()
    bindHandler(el, 'click', clickFn)
    bindHandler(el, 'change', changeFn)

    unbindHandler(el, 'click')
    el.click()
    expect(clickFn).not.toHaveBeenCalled()

    el.dispatchEvent(new Event('change'))
    expect(changeFn).toHaveBeenCalledTimes(1)
  })

  it('事件对象正确传递', () => {
    const fn = vi.fn()
    bindHandler(el, 'click', fn)
    el.click()
    expect(fn).toHaveBeenCalledWith(expect.any(Event))
    expect(fn.mock.calls[0][0].type).toBe('click')
  })

  it('contextmenu 事件也能正常绑定', () => {
    const fn = vi.fn()
    bindHandler(el, 'contextmenu', fn)
    el.dispatchEvent(new Event('contextmenu'))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('dblclick 事件也能正常绑定', () => {
    const fn = vi.fn()
    bindHandler(el, 'dblclick', fn)
    el.dispatchEvent(new Event('dblclick'))
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

// ============================================================
// plugin install 测试
// ============================================================
describe('VueInterceptPlugin.install', () => {
  it('Vue 3 模式下注册 intercept 指令', () => {
    const app = {
      version: '3.4.0',
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    expect(app.directive).toHaveBeenCalledWith('intercept', expect.any(Object))
  })

  it('Vue 2 模式下注册 intercept 指令', () => {
    const app = {
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    expect(app.directive).toHaveBeenCalledWith('intercept', expect.any(Object))
  })

  it('Vue 3 指令钩子包含 mounted / updated / unmounted', () => {
    const app = {
      version: '3.4.0',
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]
    expect(directive).toHaveProperty('mounted')
    expect(directive).toHaveProperty('updated')
    expect(directive).toHaveProperty('unmounted')
    expect(directive).not.toHaveProperty('bind')
  })

  it('Vue 2 指令钩子包含 bind / update / unbind', () => {
    const app = {
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]
    expect(directive).toHaveProperty('bind')
    expect(directive).toHaveProperty('update')
    expect(directive).toHaveProperty('unbind')
    expect(directive).not.toHaveProperty('mounted')
  })

  it('Vue 3 mounted 时绑定 click 事件', () => {
    const app = {
      version: '3.4.0',
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: fn })

    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('Vue 3 mounted 时绑定指定事件类型', () => {
    const app = {
      version: '3.4.0',
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]

    const el = document.createElement('select')
    const fn = vi.fn()
    directive.mounted(el, { value: fn, arg: 'change' })

    el.dispatchEvent(new Event('change'))
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('Vue 3 mounted 时数组传参，事件对象追加末尾', () => {
    const app = {
      version: '3.4.0',
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.mounted(el, { value: [fn, 1001] })

    el.click()
    expect(fn).toHaveBeenCalledWith(1001, expect.any(Event))
  })

  it('Vue 3 unmounted 时移除事件监听', () => {
    const app = {
      version: '3.4.0',
      directive: vi.fn(),
    }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]

    const el = document.createElement('button')
    const fn = vi.fn()
    const binding = { value: fn }
    directive.mounted(el, binding)
    directive.unmounted(el, binding)

    el.click()
    expect(fn).not.toHaveBeenCalled()
  })

  it('Vue 2 bind 时绑定 click 事件', () => {
    const app = { directive: vi.fn() }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]

    const el = document.createElement('button')
    const fn = vi.fn()
    directive.bind(el, { value: fn })

    el.click()
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('Vue 2 unbind 时移除事件监听', () => {
    const app = { directive: vi.fn() }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]

    const el = document.createElement('button')
    const fn = vi.fn()
    const binding = { value: fn }
    directive.bind(el, binding)
    directive.unbind(el, binding)

    el.click()
    expect(fn).not.toHaveBeenCalled()
  })

  it('指令值不是函数时 warn 但不报错', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const app = { version: '3.4.0', directive: vi.fn() }
    VueInterceptPlugin.install(app)
    const directive = app.directive.mock.calls[0][1]

    const el = document.createElement('button')
    expect(() => directive.mounted(el, { value: 'not a function' })).not.toThrow()
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('SSR 环境（window 不存在）下 install 不报错也不注册指令', () => {
    const originalWindow = (globalThis as any).window
    ;(globalThis as any).window = undefined

    const app = { version: '3.4.0', directive: vi.fn() }
    expect(() => VueInterceptPlugin.install(app)).not.toThrow()
    expect(app.directive).not.toHaveBeenCalled()

    ;(globalThis as any).window = originalWindow
  })
})