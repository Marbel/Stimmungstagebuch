<script setup>
import { onBeforeUnmount, ref, useId } from 'vue';

const dialog = ref(null);
const question = ref('');
const confirmLabel = ref('OK');
const questionId = useId();

let resolve = null;

function answer(accepted) {
  const done = resolve;
  resolve = null;
  if (dialog.value?.open) dialog.value.close();
  done?.(accepted);
}

/** Shows a question. Resolves to true only if the user confirms it. */
function ask(text, label = 'OK') {
  answer(false); // an earlier question that is still open counts as cancelled
  question.value = text;
  confirmLabel.value = label;
  return new Promise((done) => {
    resolve = done;
    // "Abbrechen" comes first, so it has the focus and Enter changes nothing.
    dialog.value.showModal();
  });
}

// The close event arrives late. If the next question is already open by then,
// it must not cancel that one.
function onClose() {
  if (!dialog.value?.open) answer(false);
}

onBeforeUnmount(() => answer(false));

defineExpose({ ask });
</script>

<template>
  <!-- Escape closes the dialog, which counts as "Abbrechen". -->
  <dialog
    ref="dialog"
    class="modal modal-bottom sm:modal-middle"
    :aria-labelledby="questionId"
    @cancel.prevent="answer(false)"
    @close="onClose"
  >
    <div class="modal-box">
      <p :id="questionId" class="text-base">{{ question }}</p>
      <div class="modal-action">
        <button type="button" class="btn h-11" autofocus @click="answer(false)">Abbrechen</button>
        <button type="button" class="btn btn-primary h-11" @click="answer(true)">
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </dialog>
</template>
