<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3'
import { ref, computed } from 'vue'
import Header from '~/components/Header.vue'
import TagInput from '~/components/TagInput.vue'
import Cover from '~/components/Cover.vue'
import type { Book } from '~/app/types'
type List = { id: number; name: string; ids: number[] }
const props = defineProps<{ books: Book[]; lists: List[] }>()
function startEditing(list: List) {
  edit.value = list
  deleting.value = undefined
  window.scrollTo(0, 0)
}
const csrf = usePage().props.csrfToken
const choices = computed(() =>
  props.books.map((b) => ({ id: b.id, name: b.title + ' (#' + b.id + ')' }))
)
const edit = ref<List>()
const deleting = ref<List>()
const byId = computed(() => new Map(props.books.map((b) => [b.id, b])))
</script>
<template>
  <Head title="Lists" /><Header active="Lists" />
  <main class="shell">
    <div class="rows justify-between mb-5">
      <h1 class="title">Lists</h1>
      <button class="action primary" @click="edit = { id: 0, name: '', ids: [] }">New list</button>
    </div>
    <form
      v-if="edit"
      :key="edit.id"
      class="panel grid gap-4 mb-5"
      method="POST"
      :action="edit.id ? '/lists/' + edit.id : '/lists'"
    >
      <input type="hidden" name="_csrf" :value="csrf" /><input
        required
        maxlength="100"
        name="name"
        placeholder="List name"
        :value="edit.name"
      />
      <TagInput
        name="books"
        :autocomplete-items="choices"
        :value="choices.filter((b) => edit?.ids.includes(b.id))"
        placeholder="Search books"
      />
      <div class="rows">
        <button class="action primary">Save list</button
        ><button type="button" class="action" @click="edit = undefined">Cancel</button>
      </div>
    </form>
    <p v-if="!lists.length">Create a list to group books, for example your next reads.</p>
    <section class="panel mb-4" v-for="list in lists" :key="list.id">
      <div class="rows mb-4">
        <h2 class="text-xl mr-auto">{{ list.name }} · {{ list.ids.length }}</h2>
        <button class="action" @click="startEditing(list)">Edit</button>
        <button class="action" @click="deleting = list">Delete</button>
      </div>
      <form
        v-if="deleting?.id === list.id"
        class="rows mb-4"
        method="POST"
        :action="'/lists/' + list.id + '/delete'"
      >
        <input type="hidden" name="_csrf" :value="csrf" />Delete this list and keep its books?
        <button class="action">Confirm deletion</button
        ><button type="button" class="action" @click="deleting = undefined">Cancel</button>
      </form>
      <div class="shelf">
        <a v-for="id in list.ids" :key="id" :href="'/books/' + id"
          ><Cover
            :title="byId.get(id)?.title ?? 'Unknown'"
            :src="byId.get(id)?.imageUrl ? '/img/book/' + id + '?w=194' : undefined"
        /></a>
      </div>
    </section>
  </main>
</template>
