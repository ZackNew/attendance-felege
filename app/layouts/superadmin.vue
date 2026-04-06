<template>
  <div class="min-h-screen flex bg-gray-50">
    <!-- Sidebar (desktop) -->
    <aside class="hidden md:flex flex-col w-60 bg-white border-r border-gray-200 shrink-0">
      <div class="px-6 py-5 border-b border-gray-200">
        <h1 class="text-lg font-bold tracking-tight text-gray-900">CAMS</h1>
        <p class="text-xs text-gray-400 mt-0.5">Super Admin</p>
      </div>
      <nav class="flex-1 px-3 py-4 space-y-1">
        <NuxtLink
          v-for="item in navItems" :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
          :class="isActive(item.to)
            ? 'bg-slate-100 text-slate-900'
            : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'"
        >
          <component :is="item.icon" class="h-5 w-5 shrink-0" />
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="px-3 py-4 border-t border-gray-200">
        <button class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900 w-full transition-colors" @click="signOut">
          <LogOutIcon class="h-5 w-5" />
          Sign Out
        </button>
        <p class="text-xs text-gray-400 mt-2 px-3 truncate">{{ appUser?.username }}</p>
      </div>
    </aside>

    <!-- Mobile top bar -->
    <div class="md:hidden fixed top-0 inset-x-0 z-30 bg-white border-b border-gray-200 text-gray-900 flex items-center justify-between px-4 py-3">
      <h1 class="font-bold">CAMS</h1>
      <button @click="mobileOpen = !mobileOpen">
        <MenuIcon class="h-6 w-6" />
      </button>
    </div>

    <!-- Mobile drawer -->
    <Transition name="drawer">
      <div v-if="mobileOpen" class="fixed inset-0 z-40 md:hidden">
        <div class="absolute inset-0 bg-black/40" @click="mobileOpen = false" />
        <div class="absolute left-0 top-0 bottom-0 w-60 bg-white text-gray-900 flex flex-col">
          <div class="px-6 py-5 border-b border-gray-200">
            <h1 class="text-lg font-bold">CAMS</h1>
            <p class="text-xs text-gray-400">Super Admin</p>
          </div>
          <nav class="flex-1 px-3 py-4 space-y-1">
            <NuxtLink
              v-for="item in navItems" :key="item.to"
              :to="item.to"
              class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              :class="isActive(item.to)
                ? 'bg-slate-100 text-slate-900'
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'"
              @click="mobileOpen = false"
            >
              <component :is="item.icon" class="h-5 w-5" />
              {{ item.label }}
            </NuxtLink>
          </nav>
          <div class="px-3 py-4 border-t border-gray-200">
            <button class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900 w-full" @click="signOut">
              <LogOutIcon class="h-5 w-5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Main content -->
    <main class="flex-1 min-w-0 pt-14 md:pt-0">
      <div class="max-w-5xl mx-auto px-4 py-6">
        <slot />
      </div>
    </main>

    <SharedToastContainer />
  </div>
</template>

<script setup lang="ts">
import { LayoutDashboard, Users, BookOpen, LogOut as LogOutIcon, Menu as MenuIcon } from 'lucide-vue-next'

const route = useRoute()
const { appUser, signOut } = useAuth()
const mobileOpen = ref(false)

const navItems = [
  { to: '/superadmin',        label: 'Dashboard', icon: LayoutDashboard },
  { to: '/superadmin/classes', label: 'Classes',   icon: BookOpen },
  { to: '/superadmin/users',   label: 'Users',     icon: Users },
  // { to: '/superadmin/audit',   label: 'Audit Log', icon: ClipboardList },
]

function isActive(path: string) {
  if (path === '/superadmin') return route.path === '/superadmin'
  return route.path.startsWith(path)
}
</script>

<style scoped>
.drawer-enter-active, .drawer-leave-active { transition: opacity .2s; }
.drawer-enter-from, .drawer-leave-to       { opacity: 0; }
</style>
