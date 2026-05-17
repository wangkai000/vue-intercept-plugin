# vue-intercept-plugin

<div align="center">

**中文** | [English](README.md)

**一行指令，拦截 DOM 事件。** 不侵入组件，不封装组件，不替你做权限判断。

> 插件只做一件事：把事件拦截下来，传给你的函数。至于"要不要放行"——你说了算。


</div>

---

## 痛点

有个删除按钮，点了要先判断有没有权限：

```html
<el-button @click="handleDelete">删除</el-button>
```

```js
const handleDelete = () => {
  if (!checkPermission('delete')) {
    ElMessage.warning('无权操作')
    return
  }
  deleteApi()
}
```

页面里有几十个按钮、下拉框、开关……每个都要写同样的判断。这个插件让你**在模板上就标注出"这个操作需要拦截"**，提升可读性，不再漏写权限判断。

---

## 安装

```bash
npm install vue-intercept-plugin
```

## 注册插件

```ts
// Vue 3
import { createApp } from 'vue'
import VueInterceptPlugin from 'vue-intercept-plugin'

const app = createApp(App)
app.use(VueInterceptPlugin)
```

```ts
// Vue 2
import Vue from 'vue'
import VueInterceptPlugin from 'vue-intercept-plugin'

Vue.use(VueInterceptPlugin)
```

无需任何配置。

---

## 快速上手

下面是一个完整示例，模板和脚本都有：

```html
<template>
  <!-- ① 直接传函数，默认拦截 click -->
  <el-button v-intercept="handleDelete" type="danger">删除</el-button>

  <!-- ② 数组传参：传额外参数，事件对象自动追加到末尾 -->
  <el-button v-intercept="[handleDeleteById, 1001]" type="warning">
    删除订单 #1001
  </el-button>

  <!-- ③ 指定事件类型：拦截 change 而不是 click -->
  <select v-intercept:change="handleChange">
    <option value="">请选择</option>
    <option value="1">选项一</option>
    <option value="2">选项二</option>
  </select>
</template>

<script setup lang="ts">
// ① 函数签名：handleDelete(event)
// 在函数内部自己判断权限 —— 不满足条件就 return，相当于"拦截"
const handleDelete = (event: MouseEvent) => {
  if (!checkPermission('delete')) {
    ElMessage.warning('无权删除')
    return   // ← 拦截，不往下走
  }
  deleteApi()
}

// ② 函数签名：handleDeleteById(1001, event)
// 数组传参时，事件对象自动追加到最后一个参数
const handleDeleteById = (id: number, event: MouseEvent) => {
  if (!checkPermission('delete')) return
  deleteApi(id)
}

// ③ 函数签名：handleChange(event)
const handleChange = (event: Event) => {
  if (!checkPermission('change')) return
  const value = (event.target as HTMLSelectElement).value
  // 处理选中逻辑...
}
</script>
```

> **核心思想**：插件不做任何拦截判断，它只是帮你调函数。**在你的函数里 `return` 就等于"拦截"**，继续走就是"放行"。

---

## 指令语法参考

### 事件类型（默认 `click`）

| 写法 | 触发时机 |
|------|----------|
| `v-intercept="handler"` | click（默认） |
| `v-intercept:click="handler"` | 单击 |
| `v-intercept:change="handler"` | 值改变 |
| `v-intercept:submit="handler"` | 表单提交 |
| `v-intercept:contextmenu="handler"` | 右键菜单 |
| `v-intercept:dblclick="handler"` | 双击 |
| `v-intercept:dragstart="handler"` | 开始拖拽 |
| `v-intercept:copy="handler"` | 复制 |
| `v-intercept:<任意事件>="handler"` | 任意原生 DOM 事件 |

### 指令值格式

| 格式 | 示例 | 你的函数实际收到的参数 |
|------|------|----------------------|
| `handler` | `v-intercept="handleDelete"` | `handleDelete(event)` |
| `[handler, ...参数]` | `v-intercept="[handleDelete, 1001]"` | `handleDelete(1001, event)` |
| `[handler, ...参数]` | `v-intercept="[handleDelete, 1001, 'abc']"` | `handleDelete(1001, 'abc', event)` |
| `[handler]` | `v-intercept="[handleDelete]"` | `handleDelete(event)`（等价于直接传函数） |

> **要点**：数组传参时，**事件对象始终追加到参数末尾**。

---

> 以下示例使用了 **Element Plus** 组件库（`el-button`、`el-select`、`el-switch` 等），插件不依赖任何 UI 库，原生 `<button>`、`<select>` 等同样可用。

### 权限按钮

```html
<!-- Element Plus 组件 -->
<el-button v-intercept="handleApprove" type="primary">审批</el-button>
```

```ts
const handleApprove = (event: MouseEvent) => {
  if (!userHasRole('admin')) {
    ElMessage.warning('仅管理员可操作')
    return
  }
  approveApi()
}
```

### 权限按钮 + 传参

```html
<el-button v-intercept="[handleApproveById, orderId]" type="primary">
  审批
</el-button>
<!-- Element Plus 组件，el-button 同上 -->
```

```ts
const handleApproveById = (id: string, event: MouseEvent) => {
  if (!userHasRole('admin')) return
  approveApi(id)
}
```

### 双击编辑拦截

```html
<div v-intercept:dblclick="[handleEdit, item.id]">
  {{ item.name }}
</div>
```

```ts
const handleEdit = (id: number, event: MouseEvent) => {
  if (!canEdit) return
  enterEditMode(id)
}
```

### 右键菜单拦截

```html
<div v-intercept:contextmenu="handleContextMenu">
  右键此处
</div>
```

```ts
const handleContextMenu = (event: MouseEvent) => {
  event.preventDefault()
  if (!hasRightClickPermission) return
  showContextMenu(event.clientX, event.clientY)
}
```

### 下拉框 change 拦截

```html
<!-- Element Plus 组件 -->
<el-select v-intercept:change="[handleRoleChange, '用户管理']">
  <el-option label="管理员" value="admin" />
  <el-option label="编辑" value="editor" />
</el-select>
```

```ts
const handleRoleChange = (section: string, event: Event) => {
  if (!canChangeRole) {
    ElMessage.warning(`无权修改「${section}」的角色`)
    return
  }
  updateRole()
}
```

### 开关拦截

```html
<!-- Element Plus 组件 -->
<el-switch v-intercept:change="[handleToggle, '导出功能']" />
```

```ts
const handleToggle = (feature: string, event: Event) => {
  const checked = (event.target as HTMLInputElement).checked
  if (checked && !canEnableFeature(feature)) {
    ElMessage.warning(`无权开启「${feature}」`)
    return
  }
  toggleFeature(feature, checked)
}
```

### 拖拽拦截

```html
<div v-intercept:dragstart="[handleDrag, file.name]" draggable="true">
  {{ file.name }}
</div>
```

```ts
const handleDrag = (name: string, event: DragEvent) => {
  if (!canDrag) {
    event.preventDefault()
    return
  }
  event.dataTransfer?.setData('text/plain', name)
}
```

---

## 技术细节

### 为什么不用封装组件？

如果给 `el-button` 包一层 `<PermissionButton>`，你需要：
- 透传所有 Props（size、type、icon、loading、disabled ……）
- 对 `<el-select>`、`<el-switch>`、`<el-input>` 再各自包一遍
- 换一套 UI 库再包一遍

**Vue 自定义指令** 直接操作原生 DOM 事件，零组件封装，一行代码搞定。

### Vue 2 / Vue 3 自动兼容

| Vue | 绑定钩子 | 更新钩子 | 卸载钩子 |
|-----|----------|----------|----------|
| Vue 3 | `mounted` | `updated` | `unmounted` |
| Vue 2 | `bind` | `update` | `unbind` |

### 内存安全

- 重新绑定前先移除旧监听，防止重复
- 组件卸载时自动移除监听器并清理引用
- 不同事件类型用不同 key 存储，互不干扰

---

## 构建产物

| 文件 | 格式 |
|------|------|
| `dist/vue-intercept-plugin.cjs.js` | CommonJS |
| `dist/vue-intercept-plugin.esm.js` | ES Module（支持 Tree-shaking） |


## License

MIT
