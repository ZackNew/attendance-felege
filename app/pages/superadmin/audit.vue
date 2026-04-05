<template>
  <!-- Audit log page disabled -->
  <div>
    <SharedPageHeader title="Audit Log" />
    <SharedEmptyState icon="📋" message="Audit logging is currently disabled." />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'superadmin' })
</script>
