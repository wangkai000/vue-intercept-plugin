# vue-intercept-plugin

<div align="center">

**中文** | [English](README.md)

**一行指令，拦截点击。** 注册全局 `check` 函数，所有点击都先过 `check`，通过才执行你的 handler。

</div>

---

## 安装

```bash
npm install vue-intercept-plugin
```

## 注册

### Vue 3 — `main.ts`

```ts
import { createApp } from 'vue'
import VueInterceptPlugin from 'vue-intercept-plugin'

const app = createApp(App)
app.use(VueInterceptPlugin, {
  check: (ctx) => {
    // true → 放行  false → 拦截
    return userStore.hasPermission('delete')
  },
  onDeny: (ctx) => {
    // 拦截时触发（可选）
    ElMessage.warning('无权操作')
  },
})
```

### Vue 2 — `main.js`

```ts
import Vue from 'vue'
import VueInterceptPlugin from 'vue-intercept-plugin'

Vue.use(VueInterceptPlugin, {
  check: (ctx) => userStore.hasPermission('delete'),
  onDeny: (ctx) => ElMessage.warning('无权操作'),
})
```

## 使用

两种写法：

```html
<!-- 直接传函数 -->
<button v-intercept="handleDelete">删除</button>
<el-button v-intercept="handleDelete">删除</el-button>

<!-- 数组格式，第一个是函数，后面是参数 -->
<button v-intercept="[handleDeleteById, 1001]">删除订单 #1001</button>
<el-button v-intercept="[handleDeleteById, 1001, 'abc', true]">批量操作</el-button>
```

```ts
const handleDelete = () => { deleteApi() }
const handleDeleteById = (id: number, str: string, flag: boolean) => {
  deleteApi(id, str, flag)
}
```

## InterceptContext

`check` 和 `onDeny` 接收：

```ts
interface InterceptContext {
  el: HTMLElement    // 绑定的 DOM 元素
  handler: Function  // 解析后的可执行函数
  value: unknown     // 原始绑定值（函数 或 [fn, ...参数]）
}
```

### 写法对应

| 模板 | `ctx.value` | 实际执行的函数 |
|------|-------------|--------------|
| `v-intercept="fn"` | `fn` | `fn()` |
| `v-intercept="[fn]"` | `[fn]` | `fn()` |
| `v-intercept="[fn, 100]"` | `[fn, 100]` | `fn(100)` |
| `v-intercept="[fn, 100, 'a']"` | `[fn, 100, 'a']` | `fn(100, 'a')` |

## License

MIT
