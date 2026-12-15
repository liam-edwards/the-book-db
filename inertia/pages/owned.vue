<script setup lang="ts">
  import { Head } from '@inertiajs/vue3'
  import Header from '~/components/Header.vue'

  const activePage = 'Owned Books'
</script>

<template>
  <Head :title="activePage" />

  <Header :active="activePage" />

  <div class="w-7xl mx-auto h-[50px] border border-white">

  </div>
</template>
