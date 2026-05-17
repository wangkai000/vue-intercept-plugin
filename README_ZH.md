# vue-intercept-plugin

[中文](README_ZH.md) | [English](README.md)

一个轻量级的 Vue 插件，提供 `v-intercept` 自定义指令，用于对 DOM 事件添加拦截。默认拦截 click，可通过指令参数指定任意事件类型。

> 插件不负责权限判断，只做一件事：把事件拦截下来，交给你的函数处理。

## 工作原理

### 🎯 事件拦截机制

1. **指令解析**：运行时解析 `v-intercept` 的指令值，支持函数和数组两种格式
2. **自动绑定**：通过 `addEventListener` 绑定到指定事件类型（默认 click）
3. **参数透传**：数组传参时，事件对象自动追加到参数末尾
4. **自动清理**：组件卸载时通过 `removeEventListener` 移除监听，防止内存泄漏

### 📋 指令格式一览

| 写法 | 说明 |
|------|------|
| `v-intercept="handleFn"` | 直接传函数，事件触发时调用，自动接收事件对象 |
| `v-intercept="[handleFn, arg1, arg2]"` | 数组传参，第一项是函数，后面是参数，**事件对象自动追加到末尾** |
| `v-intercept:change="handleFn"` | 通过指令参数指定事件类型，不传默认 `click` |
| `v-intercept:change="[handleFn, arg1]"` | 指定事件 + 数组传参，同时生效 |

## 安装

```bash
npm install vue-intercept-plugin
```

## 快速开始

```typescript
import { createApp } from 'vue'
import VueInterceptPlugin from 'vue-intercept-plugin'

// 注册插件（不需要任何配置）
const app = createApp(App)
app.use(VueInterceptPlugin)
```

```typescript
// Vue 2
import Vue from 'vue'
import VueInterceptPlugin from 'vue-intercept-plugin'

Vue.use(VueInterceptPlugin)
```

```vue
<template>
  <!-- 无参数：直接传函数 -->
  <el-button v-intercept="handleDelete" type="danger">删除</el-button>

  <!-- 数组传参：[函数, 参数1, 参数2, ...] -->
  <el-button v-intercept="[handleDeleteById, 1001]" type="warning">
    删除订单 #1001
  </el-button>

  <!-- 指令参数指定事件类型 -->
  <select v-intercept:change="handleChange">
    <option value="">请选择</option>
    <option value="1">选项一</option>
    <option value="2">选项二</option>
  </select>
</template>

<script setup lang="ts">
const handleDelete = () => {
  if (!hasPermission) {
    ElMessage.warning('您没有操作权限')
    return  // 拦截
  }
  // 执行删除逻辑
}

const handleDeleteById = (id: number, event: MouseEvent) => {
  if (!hasPermission) return
  deleteApi(id)
}

const handleChange = (event: Event) => {
  if (!canChange) return
  const value = (event.target as HTMLSelectElement).value
  // 处理选中逻辑
}
</script>
```

## API

### `app.use(VueInterceptPlugin)`

注册插件。无需传参，内部自动判断 Vue 版本（Vue 3 使用 `mounted`/`updated`/`unmounted` 钩子，Vue 2 使用 `bind`/`update`/`unbind` 钩子）。

### v-intercept 指令

**指令参数（事件类型）：**

| 写法 | 说明 |
|------|------|
| `v-intercept="handler"` | 默认 click |
| `v-intercept:click="handler"` | 显式指定 click |
| `v-intercept:change="handler"` | change 事件 |
| `v-intercept:submit="handler"` | 表单提交 |
| `v-intercept:contextmenu="handler"` | 右键菜单 |
| `v-intercept:dblclick="handler"` | 双击 |
| `v-intercept:dragstart="handler"` | 拖拽开始 |
| `v-intercept:copy="handler"` | 复制 |
| `...` | 任意原生 DOM 事件 |

**指令值（处理函数）：**

| 格式 | 示例 | 说明 |
|------|------|------|
| `handler` | `v-intercept="handleDelete"` | 直接传函数，事件触发时调用 |
| `[handler, ...args]` | `v-intercept="[handleDelete, 1001]"` | 数组传参，**事件对象自动追加到末尾** |
| `[handler]` | `v-intercept="[handleDelete]"` | 只有函数没有参数，等价于直接传函数 |

**函数签名对照：**

| 模板写法 | 函数实际接收的参数 |
|----------|-------------------|
| `v-intercept="handle"` | `handle(event)` |
| `v-intercept="[handle, id]"` | `handle(id, event)` |
| `v-intercept="[handle, id, name]"` | `handle(id, name, event)` |
| `v-intercept:change="handle"` | `handle(event)` |
| `v-intercept:change="[handle, id]"` | `handle(id, event)` |

## 高级用法

### 权限按钮拦截

```vue
<el-button v-intercept="handleDelete" type="danger">删除</el-button>
<el-button v-intercept="[handleApprove, 'order_001']" type="primary">审批</el-button>
```

```typescript
const handleDelete = () => {
  if (!userHasPermission('delete')) {
    ElMessage.warning('无权删除')
    return
  }
  deleteApi()
}
```

### 右键菜单拦截

```vue
<div v-intercept:contextmenu="handleContextMenu" class="table-row">
  右键此区域
</div>
```

```typescript
const handleContextMenu = (event: MouseEvent) => {
  event.preventDefault()
  if (!hasRightClickPermission) return
  showContextMenu(event.clientX, event.clientY)
}
```

### 下拉框 change 拦截

```vue
<el-select v-intercept:change="[handleRoleChange, '用户管理']" placeholder="选择角色">
  <el-option label="管理员" value="admin" />
  <el-option label="编辑" value="editor" />
  <el-option label="访客" value="guest" />
</el-select>
```

```typescript
const handleRoleChange = (section: string, event: Event) => {
  if (!canChangeRole) {
    ElMessage.warning(`无权修改「${section}」的角色`)
    return
  }
  updateRole()
}
```

### 开关切换拦截

```vue
<el-switch v-intercept:change="[handleFeatureToggle, '导出功能']" />
```

```typescript
const handleFeatureToggle = (feature: string, event: Event) => {
  const checked = (event.target as HTMLInputElement).checked
  if (checked && !canEnableFeature(feature)) {
    ElMessage.warning(`无权开启「${feature}」`)
    return
  }
  toggleFeature(feature, checked)
}
```

### 双击编辑拦截

```vue
<div v-intercept:dblclick="[handleDoubleClick, item.id]">
  {{ item.name }}
</div>
```

```typescript
const handleDoubleClick = (id: number, event: MouseEvent) => {
  if (!canEdit) return
  enterEditMode(id)
}
```

### 拖拽拦截

```vue
<div v-intercept:dragstart="[handleDragStart, file.name]" draggable="true">
  {{ file.name }}
</div>
```

```typescript
const handleDragStart = (fileName: string, event: DragEvent) => {
  if (!canDrag) {
    event.preventDefault()
    return
  }
  event.dataTransfer?.setData('text/plain', fileName)
}
```

## 构建产物

| 文件 | 格式 | 说明 |
|------|------|------|
| `dist/vue-intercept-plugin.cjs.js` | CJS | CommonJS，适用于 Node.js require |
| `dist/vue-intercept-plugin.esm.js` | ESM | ES Module，Tree-shakable |

## 技术细节

### 为什么不用封装组件？

使用 Element Plus 等第三方 UI 库时，为每个需要权限的组件封装一层（如 `PermissionButton`）会导致：
- 组件封装成本高，需要处理大量 Props 透传
- 难以覆盖所有需要做权限的 UI 组件（按钮、下拉框、开关等）
- 不同 UI 库需要重复封装

Vue 自定义指令方案直接操作原生 DOM 事件，零组件封装，一行代码搞定。

### Vue 2 / Vue 3 兼容

内部通过检测 `app.version` 自动选择对应的指令钩子：

| Vue 版本 | 绑定钩子 | 更新钩子 | 卸载钩子 |
|----------|----------|----------|----------|
| Vue 3 | `mounted` | `updated` | `unmounted` |
| Vue 2 | `bind` | `update` | `unbind` |

### 内存安全

- 每次重新绑定时先移除旧监听器，防止重复绑定
- 组件卸载时自动移除监听器并清理引用
- 不同事件类型使用不同 key 存储（`_intcpt_click` / `_intcpt_change`），互不干扰

## 开发

```bash
# 安装依赖
npm install

# 构建
npm run build

# 运行测试
npm test
```

## 测试

使用 Vitest + jsdom，28 条用例覆盖：

- `resolveHandler` — 函数原样返回、数组传参事件对象追加末尾、多个参数、非法值报错、null/undefined 边界
- `bindHandler / unbindHandler` — click 绑定、change 绑定、重复绑定自动替换、unbind 清理、不同事件互不干扰、contextmenu/dblclick 等特殊事件
- 插件 install — Vue3/Vue2 指令注册、钩子名称正确性、mounted 绑定事件、指定事件类型、数组传参事件对象追加、unmounted 清理、非法值不抛异常

## License

MIT