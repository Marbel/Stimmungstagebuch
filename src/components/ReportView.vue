<script setup>
import { computed, nextTick, ref, useId } from 'vue';
import {
  EARLIEST_REPORT_DATE,
  MAX_REPORT_DAYS,
  buildReport,
  checkRange,
  pastWeek,
} from '../../js/report.js';
import ReportSheet from './ReportSheet.vue';

const props = defineProps({
  entries: { type: Object, required: true },
  today: { type: String, required: true },
  unsaved: { type: Boolean, default: false },
  unreadable: { type: Boolean, default: false },
});
const emit = defineEmits(['refresh']);

const startId = useId();
const endId = useId();
const modeName = useId();

const mode = ref('week'); // 'week' | 'custom'
const customStart = ref('');
const customEnd = ref('');

// The past week is worked out again when the day changes.
const range = computed(() =>
  mode.value === 'week'
    ? pastWeek(props.today)
    : { start: customStart.value, end: customEnd.value },
);

const PROBLEMS = {
  invalid: 'Bitte wähle ein gültiges Start- und Enddatum.',
  order: 'Das Startdatum liegt nach dem Enddatum.',
  future: 'Das Enddatum darf nicht in der Zukunft liegen.',
  'too-long': `Der Zeitraum darf höchstens ${MAX_REPORT_DAYS} Tage umfassen.`,
};

const problem = computed(() => checkRange(range.value.start, range.value.end, props.today));
// Unreadable data would print as an empty diagram, which looks like missed days.
const report = computed(() =>
  problem.value || props.unreadable
    ? null
    : buildReport(props.entries, range.value.start, range.value.end),
);

function chooseCustom() {
  if (!customStart.value && !customEnd.value) {
    ({ start: customStart.value, end: customEnd.value } = pastWeek(props.today));
  }
  mode.value = 'custom';
}

async function print() {
  // Entries or the day may have changed since the preview was drawn.
  emit('refresh');
  await nextTick();
  if (report.value) window.print();
}
</script>

<template>
  <div class="space-y-4">
    <section class="card card-border border-base-300 bg-base-100 shadow-sm print:hidden">
      <div class="card-body gap-4 p-4 sm:p-6">
        <h2 class="card-title">Bericht drucken</h2>

        <fieldset class="flex flex-wrap gap-x-6 gap-y-1">
          <legend class="mb-1 text-sm font-semibold">Zeitraum</legend>
          <label class="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="radio"
              class="radio radio-primary"
              :name="modeName"
              :checked="mode === 'week'"
              @change="mode = 'week'"
            />
            Letzte 7 Tage
          </label>
          <label class="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="radio"
              class="radio radio-primary"
              :name="modeName"
              :checked="mode === 'custom'"
              @change="chooseCustom"
            />
            Eigener Zeitraum
          </label>
        </fieldset>

        <div v-if="mode === 'custom'" class="flex flex-wrap gap-4">
          <div>
            <label :for="startId" class="mb-1 block text-sm font-semibold">Von</label>
            <input
              :id="startId"
              v-model="customStart"
              type="date"
              class="input h-11 w-44 max-w-full text-base"
              :min="EARLIEST_REPORT_DATE"
              :max="today"
            />
          </div>
          <div>
            <label :for="endId" class="mb-1 block text-sm font-semibold">Bis</label>
            <input
              :id="endId"
              v-model="customEnd"
              type="date"
              class="input h-11 w-44 max-w-full text-base"
              :min="EARLIEST_REPORT_DATE"
              :max="today"
            />
          </div>
        </div>

        <div role="status" aria-live="polite">
          <div v-if="unreadable" class="alert alert-error">
            <span>
              Der Bericht kann nicht erstellt werden, weil die Einträge nicht gelesen werden können.
            </span>
          </div>
          <div v-else-if="problem" class="alert alert-error">
            <span>{{ PROBLEMS[problem] }}</span>
          </div>
        </div>

        <p v-if="unsaved" class="text-sm">
          Noch nicht gespeicherte Eingaben erscheinen nicht im Bericht.
        </p>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            class="btn btn-primary h-12 w-full text-base sm:w-auto"
            :disabled="!report"
            @click="print"
          >
            Drucken
          </button>
          <p class="text-sm text-base-content/70">
            Im Druckdialog: A4, Querformat. Dort kannst du den Bericht auch als PDF speichern.
          </p>
        </div>
      </div>
    </section>

    <section v-if="report" aria-label="Vorschau">
      <h3 class="mb-2 text-sm font-semibold print:hidden">Vorschau</h3>
      <ReportSheet :start="range.start" :end="range.end" :report="report" />
    </section>
  </div>
</template>
