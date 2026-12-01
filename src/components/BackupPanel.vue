<script setup>
import { ref } from 'vue';

defineProps({
  blocked: { type: Boolean, default: false },
});

const emit = defineEmits(['export', 'import']);

const fileInput = ref(null);

function onFileChange(event) {
  const input = event.target;
  const file = input.files?.[0];
  // Reset, so that choosing the same file again triggers another change event.
  input.value = '';
  if (file) emit('import', file);
}
</script>

<template>
  <section class="card card-border border-base-300 bg-base-100 shadow-sm">
    <div class="card-body p-4 sm:p-6">
      <h2 class="card-title">Sicherung</h2>
      <p class="text-base-content/80">
        Deine Einträge werden nur in diesem Browser auf diesem Gerät gespeichert. Exportiere
        deshalb regelmäßig eine Sicherung.
      </p>
      <p class="text-base-content/80">
        Die Sicherungsdatei ist nicht verschlüsselt. Bewahre sie an einem sicheren Ort auf.
      </p>

      <div class="card-actions mt-2 flex-col sm:flex-row">
        <button type="button" class="btn btn-primary w-full sm:w-auto" @click="emit('export')">
          Sicherung exportieren
        </button>
        <button
          type="button"
          class="btn btn-outline w-full sm:w-auto"
          :disabled="blocked"
          @click="fileInput.click()"
        >
          Sicherung importieren
        </button>
        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          class="hidden"
          :disabled="blocked"
          @change="onFileChange"
        />
      </div>

      <p v-if="blocked" class="text-sm text-base-content/70">
        Der Import ist zurzeit nicht möglich.
      </p>
    </div>
  </section>
</template>
