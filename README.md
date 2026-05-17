# vue-intercept-plugin

<div align="center">

[中文](README_ZH.md) | **English**

**Intercept DOM events with a single directive — clean and non-intrusive.**

> The plugin does **one thing only**: it catches an event and calls your function. Permission checking, validation, or any interception logic? That's entirely up to you.


</div>

---

## The Problem

You have a delete button. You want to check permissions before allowing the delete. The typical approach is:

```html
<el-button @click="handleDelete">Delete</el-button>
```

```js
const handleDelete = () => {
  if (!checkPermission('delete')) {
    ElMessage.warning('No permission')
    return
  }
  deleteApi()
}
```

What if there are dozens of buttons, selects, and switches across your app? You end up repeating permission checks everywhere. This plugin lets you **signal visually** which actions need interception, and keeps your handler logic clean.

---

## Installation

```bash
npm install vue-intercept-plugin
```

## Register the Plugin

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

That's it. No configuration needed.

---

## Quick Start

Here's a complete example with both template and script:

```html
<template>
  <!-- ① Direct function: intercepts click by default -->
  <el-button v-intercept="handleDelete" type="danger">Delete</el-button>

  <!-- ② Array syntax: extra arguments, event auto-appended -->
  <el-button v-intercept="[handleDeleteById, 1001]" type="warning">
    Delete Order #1001
  </el-button>

  <!-- ③ Custom event type: intercepts "change" instead of "click" -->
  <select v-intercept:change="handleChange">
    <option value="">Select...</option>
    <option value="1">Option 1</option>
    <option value="2">Option 2</option>
  </select>
</template>

<script setup lang="ts">
// ① Called as: handleDelete(event)
// You check permission inside — if not allowed, just return
const handleDelete = (event: MouseEvent) => {
  if (!checkPermission('delete')) {
    ElMessage.warning('No permission')
    return   // ← intercepted
  }
  deleteApi()
}

// ② Called as: handleDeleteById(1001, event)
// The plugin appends the event object as the last argument automatically
const handleDeleteById = (id: number, event: MouseEvent) => {
  if (!checkPermission('delete')) return
  deleteApi(id)
}

// ③ Called as: handleChange(event)
const handleChange = (event: Event) => {
  if (!checkPermission('change')) return
  const value = (event.target as HTMLSelectElement).value
  // handle selection...
}
</script>
```

> **Key idea**: The plugin does not block anything. It simply calls your function. **You** decide whether to proceed or return early.

---

## Directive Syntax Reference

### Event Type (default: `click`)

| Syntax | Fires on |
|--------|----------|
| `v-intercept="handler"` | `click` (default) |
| `v-intercept:click="handler"` | click |
| `v-intercept:change="handler"` | change |
| `v-intercept:submit="handler"` | form submit |
| `v-intercept:contextmenu="handler"` | right-click |
| `v-intercept:dblclick="handler"` | double-click |
| `v-intercept:dragstart="handler"` | drag start |
| `v-intercept:copy="handler"` | copy |
| `v-intercept:<any-event>="handler"` | any native DOM event |

### Handler Value

| Format | Example | Your function receives |
|--------|---------|----------------------|
| `handler` | `v-intercept="handleDelete"` | `handleDelete(event)` |
| `[handler, ...args]` | `v-intercept="[handleDelete, 1001]"` | `handleDelete(1001, event)` |
| `[handler, ...args]` | `v-intercept="[handleDelete, 1001, 'abc']"` | `handleDelete(1001, 'abc', event)` |
| `[handler]` | `v-intercept="[handleDelete]"` | `handleDelete(event)` (same as direct) |

> **Rule**: The event object is **always appended as the last argument** when using array syntax.

---

## Common Scenarios

> Examples below use **Element Plus** components (`el-button`, `el-select`, `el-switch`, etc.). This plugin has no UI library dependency — native `<button>`, `<select>`, etc. work just as well.

### Permission-Guarded Button

```html
<!-- Element Plus component -->
<el-button v-intercept="handleApprove" type="primary">Approve</el-button>
```

```ts
const handleApprove = (event: MouseEvent) => {
  if (!userHasRole('admin')) {
    ElMessage.warning('Admins only')
    return
  }
  approveApi()
}
```

### Permission-Guarded Button with Extra Params

```html
<el-button v-intercept="[handleApproveById, orderId]" type="primary">
  Approve
</el-button>
<!-- Element Plus component, same as above -->
```

```ts
const handleApproveById = (id: string, event: MouseEvent) => {
  if (!userHasRole('admin')) return
  approveApi(id)
}
```

### Double-Click Edit Guard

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

### Right-Click Menu Guard

```html
<div v-intercept:contextmenu="handleContextMenu">
  Right-click here
</div>
```

```ts
const handleContextMenu = (event: MouseEvent) => {
  event.preventDefault()
  if (!hasRightClickPermission) return
  showContextMenu(event.clientX, event.clientY)
}
```

### Select Change Guard

```html
<!-- Element Plus components -->
<el-select v-intercept:change="[handleRoleChange, 'User Mgmt']">
  <el-option label="Admin" value="admin" />
  <el-option label="Editor" value="editor" />
</el-select>
```

```ts
const handleRoleChange = (section: string, event: Event) => {
  if (!canChangeRole) {
    ElMessage.warning(`Cannot change role for ${section}`)
    return
  }
  updateRole()
}
```

### Toggle Switch Guard

```html
<!-- Element Plus component -->
<el-switch v-intercept:change="[handleToggle, 'Export']" />
```

```ts
const handleToggle = (feature: string, event: Event) => {
  const checked = (event.target as HTMLInputElement).checked
  if (checked && !canEnableFeature(feature)) {
    ElMessage.warning(`Cannot enable ${feature}`)
    return
  }
  toggleFeature(feature, checked)
}
```

### Drag Guard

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

## Technical Details

### Why a Directive, Not a Wrapper Component?

If you wrap `el-button` into a `<PermissionButton>`, you have to:
- Forward every prop (size, type, icon, loading, disabled, ...)
- Do the same for `<el-select>`, `<el-switch>`, `<el-input>`, etc.
- Repeat the work for every UI library

A **Vue custom directive** hooks directly into the native DOM event — zero wrapping, one line of code.

### Vue 2 / Vue 3 Auto-Detection

| Vue | Bind Hook | Update Hook | Unbind Hook |
|-----|-----------|-------------|-------------|
| Vue 3 | `mounted` | `updated` | `unmounted` |
| Vue 2 | `bind` | `update` | `unbind` |

### Memory Safety

- Old listeners are removed before re-binding (prevents duplicates)
- Listeners are cleaned up on component unmount
- Different event types use separate storage (isolated, no collisions)

---

## Build Artifacts

| File | Format |
|------|--------|
| `dist/vue-intercept-plugin.cjs.js` | CommonJS |
| `dist/vue-intercept-plugin.esm.js` | ES Module (tree-shakable) |


## License

MIT
