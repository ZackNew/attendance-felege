<template>
  <div class="min-h-screen flex flex-col bg-gray-50 pb-20">
    <header class="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
      <h1 class="font-bold text-primary-700">CAMS</h1>
      <div class="flex items-center gap-2">
        <span class="text-xs text-gray-500">{{ appUser?.username }}</span>
        <button class="btn-ghost p-1.5" @click="signOut">
          <LogOutIcon class="h-4 w-4" />
        </button>
      </div>
    </header>

    <main class="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
      <slot />
    </main>

    <nav class="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-gray-200 flex">
      <NuxtLink
        to="/checker"
        class="flex-1 flex flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors"
        :class="route.path.startsWith('/checker') ? 'text-primary-700' : 'text-gray-400'"
      >
        <CalendarDaysIcon class="h-5 w-5" />
        Sessions
      </NuxtLink>
    </nav>

    <SharedToastContainer />
  </div>
</template>

<script setup lang="ts">
import { CalendarDays as CalendarDaysIcon, LogOut as LogOutIcon } from 'lucide-vue-next'

const route = useRoute()
const { appUser, signOut } = useAuth()
</script>
