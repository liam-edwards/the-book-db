<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import Header from './Header.vue'
import TagInput from './TagInput.vue'
import type { Series, Tag } from '~/app/types'
import { ref } from 'vue'
const props = defineProps<{ series?: Series; tags: Tag[] }>()
const csrf = usePage().props.csrfToken
const autoAdd = ref(!!props.series?.autoAdd)
const title = props.series ? 'Edit series' : 'New series'
</script>
<template>
  <Head :title="title" /><Header active="Series" />
  <main class="shell panel max-w-3xl">
    <h1 class="title mb-5">{{ title }}</h1>
    <form
      class="grid gap-5"
      method="POST"
      :action="series ? '/series/' + series.id + '?_method=PUT' : '/series'"
    >
      <input type="hidden" name="_csrf" :value="csrf" />
      <label>Name<input class="w-full" name="name" required :value="series?.name" /></label>
      <label
        >Status<select class="w-full" name="status" :value="series?.status ?? 'Ongoing'">
          <option>Ongoing</option>
          <option>Finished</option>
          <option>Abandoned</option>
        </select></label
      >
      <div>
        Tags inherited by all books<TagInput
          name="tags"
          :autocomplete-items="tags"
          :value="series?.tags"
          placeholder="Search tags"
        />
      </div>
      <label
        ><input type="checkbox" name="watch" :checked="!!series?.watchFrom" /> Watch releases</label
      >
      <label
        >Amazon Australia series link or ASIN {{ autoAdd ? '(required)' : '(optional)'
        }}<input
          :required="autoAdd"
          class="w-full"
          name="amazonAsin"
          :value="series?.amazonAsin"
          placeholder="Series page, not an individual volume"
      /></label>
      <label
        ><input name="autoAdd" type="checkbox" v-model="autoAdd" /> Automatically add verified new
        numbered volumes</label
      >
      <p class="text-sm text-martinique-300">
        Watch releases to discover books for review. Auto-add works independently and starts today
        when first enabled. Both use the scheduled release check.
        <span v-if="$page.props.notificationsEnabled"
          >Watched series also send release notifications.</span
        >
      </p>
      <button class="action primary">Save series</button>
    </form>
  </main>
</template>
