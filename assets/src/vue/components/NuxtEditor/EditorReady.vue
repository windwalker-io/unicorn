<script setup lang="ts">
import { watch } from 'vue';
import type { Editor } from './types';

// UEditor swallows its `create` event, so report the slot editor once it exists.
const props = defineProps<{ editor?: Editor | null }>();
const emit = defineEmits<{ ready: [editor: Editor] }>();

watch(() => props.editor, (ed) => {
  if (ed) {
    emit('ready', ed);
  }
}, { immediate: true });
</script>

<template>
  <span hidden />
</template>
