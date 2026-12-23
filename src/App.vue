<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppSidebar from './components/AppSidebar.vue'
import ToastContainer from './components/ToastContainer.vue'
import DialogModal from './components/DialogModal.vue'
import UpdateBanner from './components/UpdateBanner.vue'
import { useActiveSession } from '@/composables/useActiveSession'

useActiveSession()
const route = useRoute()
// Login, cocina, portal MCP y el panel de la colaboración van sin menú lateral.
const fullScreen = computed(() => route.name === 'login' || route.name === 'kitchen-display' || route.name === 'collaboration' || !!route.meta.standalone)
</script>

<template>
  <div class="app-shell">
    <AppSidebar v-if="!fullScreen" />
    <div class="content-area" :class="{ 'full-width': fullScreen }">
      <RouterView />
    </div>
    <ToastContainer />
    <DialogModal />
    <UpdateBanner />
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background-color: var(--color-background);
}

.content-area {
  flex: 1;
  min-width: 0;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  overflow-x: hidden;
}

.content-area.full-width {
  width: 100%;
}

@media (max-width: 1023px) {
  .content-area:not(.full-width) {
    padding-top: 52px;
  }
}
</style>
