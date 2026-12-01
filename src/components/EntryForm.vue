<script setup>
import { nextTick, ref, useId } from 'vue';
import { formatGerman } from '../../js/dates.js';
import { MAX_EVENT_LENGTH, MAX_POSITIVE_LENGTH } from '../../js/entries.js';
import MoodPicker from './MoodPicker.vue';

const props = defineProps({
  date: { type: String, required: true },
  today: { type: String, required: true },
  mood: { type: Number, default: null },
  positive: { type: String, default: '' },
  event: { type: String, default: '' },
  existing: { type: Boolean, default: false },
  dirty: { type: Boolean, default: false },
  blocked: { type: Boolean, default: false },
});
const emit = defineEmits([
  'update:date',
  'today',
  'update:mood',
  'update:positive',
  'update:event',
  'save',
  'delete',
]);

const dateId = useId();
const positiveId = useId();
const counterId = useId();
const eventId = useId();
const eventCounterId = useId();
const blockedId = useId();

const dateInput = ref(null);

// While a year is typed by hand, the browser reports dates such as 0002-12-01.
const EARLIEST_COMPLETE_DATE = '1900-01-01';

/** Makes the date input show the `date` prop again. */
function showCurrentDate() {
  const input = dateInput.value;
  if (input && input.value !== props.date) input.value = props.date;
}

function requestDate(next) {
  emit('update:date', next);
  // The parent may refuse. Wait for its answer before reading the prop.
  nextTick(showCurrentDate);
}

// While a date is typed, the browser reports every half-typed value as a change
// (typing day 20 first gives day 2). Typed dates therefore count only on Enter or
// when the field is left. Dates picked in the calendar count at once.
let typing = false;

function commitDate() {
  typing = false;
  const next = dateInput.value?.value ?? '';
  if (next === props.date) return;
  if (next < EARLIEST_COMPLETE_DATE) {
    // Empty or half-typed.
    showCurrentDate();
    return;
  }
  requestDate(next);
}

function onDateChange() {
  if (!typing) commitDate();
}

function onDateKeydown(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    commitDate();
  } else if (!event.altKey && /^(\d|ArrowUp|ArrowDown|Backspace|Delete)$/.test(event.key)) {
    typing = true;
  }
}

function onToday() {
  emit('today');
  nextTick(showCurrentDate);
}

function onSubmit() {
  // Never save for a day other than the one the input shows.
  if (dateInput.value && dateInput.value.value !== props.date) {
    showCurrentDate();
    return;
  }
  if (!props.blocked) emit('save');
}
</script>

<template>
  <section class="card card-border bg-base-100 shadow-sm">
    <form class="card-body gap-5 p-4 sm:p-6" novalidate @submit.prevent="onSubmit">
      <div>
        <label :for="dateId" class="mb-1 block text-sm font-semibold">Datum</label>
        <input
          :id="dateId"
          ref="dateInput"
          type="date"
          class="input h-11 w-full max-w-xs text-base"
          :value="date"
          :max="today"
          required
          @change="onDateChange"
          @keydown="onDateKeydown"
          @pointerdown="typing = false"
          @blur="commitDate"
        />
        <div class="mt-2 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1">
          <span class="text-lg font-semibold tabular-nums">{{ formatGerman(date) }}</span>
          <span v-if="date === today" class="badge badge-soft badge-primary">Heute</span>
          <button v-else type="button" class="btn btn-outline h-11" @click="onToday">
            Zu heute
          </button>
        </div>
      </div>

      <MoodPicker :model-value="mood" @update:model-value="emit('update:mood', $event)" />

      <div>
        <label :for="eventId" class="mb-1 block text-sm font-semibold">
          Besonderes Ereignis (optional)
        </label>
        <input
          :id="eventId"
          type="text"
          class="input h-11 w-full text-base"
          :maxlength="MAX_EVENT_LENGTH"
          :value="event"
          :aria-describedby="eventCounterId"
          @input="emit('update:event', $event.target.value)"
          @keydown.enter.prevent
        />
        <p :id="eventCounterId" class="mt-1 text-right text-xs text-base-content/70 tabular-nums">
          {{ event.length }} / {{ MAX_EVENT_LENGTH }}
          <span class="sr-only">Zeichen</span>
        </p>
      </div>

      <div>
        <label :for="positiveId" class="mb-1 block text-sm font-semibold">
          Etwas Positives (optional)
        </label>
        <!-- The entry is a single line, so Enter does not add a line break. -->
        <textarea
          :id="positiveId"
          class="textarea w-full resize-y text-base"
          rows="3"
          :maxlength="MAX_POSITIVE_LENGTH"
          :value="positive"
          :aria-describedby="counterId"
          @input="emit('update:positive', $event.target.value)"
          @keydown.enter.prevent
        ></textarea>
        <p :id="counterId" class="mt-1 text-right text-xs text-base-content/70 tabular-nums">
          {{ positive.length }} / {{ MAX_POSITIVE_LENGTH }}
          <span class="sr-only">Zeichen</span>
        </p>
      </div>

      <div class="flex flex-col gap-2">
        <p v-if="dirty" class="text-center text-sm text-base-content/70">
          Noch nicht gespeicherte Änderungen
        </p>
        <button
          type="submit"
          class="btn btn-primary btn-block h-12 text-base"
          :disabled="blocked"
          :aria-describedby="blocked ? blockedId : undefined"
        >
          {{ existing ? 'Änderung speichern' : 'Speichern' }}
        </button>
        <button
          v-if="existing"
          type="button"
          class="btn btn-outline btn-error btn-block mt-2 h-11"
          @click="emit('delete')"
        >
          Eintrag löschen
        </button>
        <p v-if="blocked" :id="blockedId" class="text-center text-sm">
          Speichern ist zurzeit nicht möglich.
        </p>
      </div>
    </form>
  </section>
</template>
