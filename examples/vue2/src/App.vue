<template>
  <div class="container">
    <h1>Vue 2 — v-intercept 指令示例</h1>

    <p class="desc">
      默认 click &nbsp;|&nbsp; 通过 :xxx 指定其他事件 &nbsp;|&nbsp; 数组传参
    </p>

    <el-alert
      title="当前：无权限（点击按钮查看拦截效果）"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom: 20px"
    />

    <h3>click（默认）</h3>
    <el-button v-intercept="handleDelete" type="danger">删除</el-button>
    <el-button v-intercept="[handleDeleteById, 1001]" type="warning">
      删除订单 #1001
    </el-button>

    <h3>change 事件（带参数，事件对象自动追加末尾）</h3>
    <select v-intercept:change="[handleChange, '下拉框A']" class="native-select">
      <option value="">请选择</option>
      <option value="1">选项一</option>
      <option value="2">选项二</option>
    </select>

    <h3>contextmenu 事件（右键）</h3>
    <div v-intercept:contextmenu="handleContextMenu" class="context-box">
      在此区域右键
    </div>

    <h3>原生 button</h3>
    <button v-intercept="handleDelete" class="native-btn">原生删除</button>
    <button v-intercept="[handleDeleteById, 999]" class="native-btn">
      删除订单 #999
    </button>

    <h3>操作日志</h3>
    <div class="log-panel">
      <div v-for="(log, i) in logs" :key="i" class="log-item">{{ log }}</div>
      <div v-if="logs.length === 0" class="log-empty">暂无操作记录</div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      logs: [],
      hasPermission: false,
    }
  },
  methods: {
    addLog(msg) {
      this.logs.unshift(`[${new Date().toLocaleTimeString()}] ${msg}`)
    },
    handleDelete() {
      if (!this.hasPermission) { this.addLog('click 拦截 ❌'); return }
      this.addLog('删除 ✅')
    },
    handleDeleteById(id) {
      if (!this.hasPermission) { this.addLog('click 拦截 ❌'); return }
      this.addLog(`删除订单 #${id} ✅`)
    },
    handleChange(name, e) {
      if (!this.hasPermission) { this.addLog('change 拦截 ❌'); return }
      this.addLog(`${name} 选中: ${e.target.value} ✅`)
    },
    handleContextMenu(e) {
      e.preventDefault()
      if (!this.hasPermission) { this.addLog('右键菜单拦截 ❌'); return }
      this.addLog('右键菜单已打开 ✅')
    },
  },
}
</script>

<style>
.container {
  max-width: 700px;
  margin: 40px auto;
  padding: 20px;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB',
    'Microsoft YaHei', Arial, sans-serif;
}
h1 { font-size: 22px; margin-bottom: 8px; }
.desc { color: #888; font-size: 13px; margin-bottom: 16px; }
h3 { margin-top: 24px; margin-bottom: 10px; font-size: 15px; color: #555; }

.el-button, button, select { margin-right: 10px; margin-bottom: 10px; }

.native-btn {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  font-size: 14px;
}
.native-btn:hover { border-color: #409eff; color: #409eff; }

.native-select {
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  background: #fff;
}

.context-box {
  display: inline-block;
  padding: 20px 40px;
  border: 2px dashed #e6a23c;
  border-radius: 8px;
  color: #e6a23c;
  font-size: 14px;
  user-select: none;
}

.log-panel {
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 12px;
  max-height: 300px;
  overflow-y: auto;
  font-size: 13px;
}
.log-item { padding: 6px 0; border-bottom: 1px solid #ebeef5; color: #333; }
.log-empty { color: #999; text-align: center; padding: 20px; }
</style>