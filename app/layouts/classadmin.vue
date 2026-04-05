<template>
  <div class="min-h-screen flex flex-col bg-gray-50 pb-20">
    <!-- Top bar -->
    <header class="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
      <h1 class="font-bold text-primary-700">CAMS</h1>
      <div class="flex items-center gap-2">
        <span class="text-xs text-gray-500">{{ appUser?.username }}</span>
        <button class="btn-ghost p-1.5 rounded-lg" @click="signOut">
          <LogOutIcon class="h-4 w-4" />
        </button>
      </div>
    </header>

    <!-- Content -->
    <main class="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
      <slot />
    </main>

    <!-- Bottom nav -->
    <nav class="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-gray-200 flex">
      <NuxtLink
        v-for="item in navItems" :key="item.to"
        :to="item.to"
        class="flex-1 flex flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors"
        :class="isActive(item.to) ? 'text-primary-700' : 'text-gray-400'"
      >
        <component :is="item.icon" class="h-5 w-5" />
        {{ item.label }}
      </NuxtLink>
    </nav>

    <SharedToastContainer />
  </div>
</template>

<script setup lang="ts">
import { BookOpen, Users, CalendarDays, BarChart2, LogOut as LogOutIcon } from 'lucide-vue-next'

const route = useRoute()
const { appUser, signOut } = useAuth()

const navItems = [
  { to: '/admin',          label: 'Classes',  icon: BookOpen },
  { to: '/admin/sessions', label: 'Sessions', icon: CalendarDays },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/reports',  label: 'Reports',  icon: BarChart2 },
]

function isActive(path: string) {
  if (path === '/admin') return route.path === '/admin'
  return route.path.startsWith(path)
}
</script>
