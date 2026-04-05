<template>
  <div class="min-h-screen flex bg-gray-50">
    <!-- Sidebar (desktop) -->
    <aside class="hidden md:flex flex-col w-60 bg-primary-800 text-white shrink-0">
      <div class="px-6 py-5 border-b border-primary-700">
        <h1 class="text-lg font-bold tracking-tight">CAMS</h1>
        <p class="text-xs text-primary-300 mt-0.5">Super Admin</p>
      </div>
      <nav class="flex-1 px-3 py-4 space-y-1">
        <NuxtLink
          v-for="item in navItems" :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
          :class="isActive(item.to)
            ? 'bg-primary-700 text-white'
            : 'text-primary-200 hover:bg-primary-700 hover:text-white'"
        >
          <component :is="item.icon" class="h-5 w-5 shrink-0" />
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="px-3 py-4 border-t border-primary-700">
        <button class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-primary-200 hover:bg-primary-700 hover:text-white w-full transition-colors" @click="signOut">
          <LogOutIcon class="h-5 w-5" />
          Sign Out
        </button>
        <p class="text-xs text-primary-400 mt-2 px-3 truncate">{{ appUser?.username }}</p>
      </div>
    </aside>

    <!-- Mobile top bar -->
    <div class="md:hidden fixed top-0 inset-x-0 z-30 bg-primary-800 text-white flex items-center justify-between px-4 py-3">
      <h1 class="font-bold">CAMS</h1>
      <button @click="mobileOpen = !mobileOpen">
        <MenuIcon class="h-6 w-6" />
      </button>
    </div>

    <!-- Mobile drawer -->
    <Transition name="drawer">
      <div v-if="mobileOpen" class="fixed inset-0 z-40 md:hidden">
        <div class="absolute inset-0 bg-black/40" @click="mobileOpen = false" />
        <div class="absolute left-0 top-0 bottom-0 w-60 bg-primary-800 text-white flex flex-col">
          <div class="px-6 py-5 border-b border-primary-700">
            <h1 class="text-lg font-bold">CAMS</h1>
            <p class="text-xs text-primary-300">Super Admin</p>
          </div>
          <nav class="flex-1 px-3 py-4 space-y-1">
            <NuxtLink
              v-for="item in navItems" :key="item.to"
              :to="item.to"
              class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
              :class="isActive(item.to)
                ? 'bg-primary-700 text-white'
                : 'text-primary-200 hover:bg-primary-700 hover:text-white'"
              @click="mobileOpen = false"
            >
              <component :is="item.icon" class="h-5 w-5" />
              {{ item.label }}
            </NuxtLink>
          </nav>
          <div class="px-3 py-4 border-t border-primary-700">
            <button class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-primary-200 hover:bg-primary-700 hover:text-white w-full" @click="signOut">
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
import { LayoutDashboard, Users, BookOpen, ClipboardList, LogOut as LogOutIcon, Menu as MenuIcon } from 'lucide-vue-next'

const route = useRoute()
const { appUser, signOut } = useAuth()
const mobileOpen = ref(false)

const navItems = [
  { to: '/superadmin',        label: 'Dashboard', icon: LayoutDashboard },
  { to: '/superadmin/classes', label: 'Classes',   icon: BookOpen },
  { to: '/superadmin/users',   label: 'Users',     icon: Users },
  { to: '/superadmin/audit',   label: 'Audit Log', icon: ClipboardList },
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
