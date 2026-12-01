<script setup>
import { computed } from 'vue';
import { formatGerman } from '../../js/dates.js';

const props = defineProps({
  entries: { type: Object, required: true },
  selected: { type: String, required: true },
});

const emit = defineEmits(['select']);

const WEEKDAYS = [
  'Sonntag',
  'Montag',
  'Dienstag',
  'Mittwoch',
  'Donnerstag',
  'Freitag',
  'Samstag',
];

// The calendar day is built and read in UTC, so the time zone cannot shift it.
// setUTCFullYear also keeps years below 100 unchanged.
function weekday(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return WEEKDAYS[date.getUTCDay()];
}

function formatMood(mood) {
  if (mood > 0) return `+${mood}`;
  if (mood < 0) return `−${Math.abs(mood)}`;
  return '0';
}

// YYYY-MM-DD sorts correctly as text. Newest day first.
const days = computed(() =>
  Object.keys(props.entries)
    .sort()
    .reverse()
    .map((date) => ({ date, ...props.entries[date] })),
);
</script>

<template>
  <section class="card card-border border-base-300 bg-base-100 shadow-sm">
    <div class="card-body min-w-0 p-4 sm:p-6">
      <div class="flex items-center justify-between gap-2">
        <h2 class="card-title">Einträge</h2>
        <span class="badge badge-ghost tabular-nums">
          {{ days.length }}
          <span class="sr-only">gespeichert</span>
        </span>
      </div>

      <p v-if="days.length === 0" class="py-4 text-center text-base-content/70">
        Noch keine Einträge.
      </p>

      <!-- The padding keeps focus outlines inside the scroll area. -->
      <ul v-else class="max-h-[28rem] space-y-2 overflow-x-hidden overflow-y-auto p-1">
        <li v-for="day in days" :key="day.date">
          <button
            type="button"
            class="block w-full cursor-pointer rounded-box border-2 p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary"
            :class="
              day.date === selected
                ? 'border-primary bg-primary/10'
                : 'border-base-300 hover:bg-base-200'
            "
            :aria-current="day.date === selected ? 'true' : undefined"
            @click="emit('select', day.date)"
          >
            <span class="flex items-start justify-between gap-3">
              <span class="min-w-0">
                <span class="block font-semibold tabular-nums">{{ formatGerman(day.date) }}</span>
                <span class="block text-sm text-base-content/70">{{ weekday(day.date) }}</span>
              </span>
              <span class="flex flex-wrap items-center justify-end gap-2">
                <span v-if="day.date === selected" class="text-sm font-semibold">
                  <span aria-hidden="true">✓ </span>Ausgewählt
                </span>
                <span class="badge badge-lg badge-neutral min-w-12 font-semibold tabular-nums">
                  <span class="sr-only">Stimmung: </span>{{ formatMood(day.mood) }}
                </span>
              </span>
            </span>
            <span v-if="day.positive" class="mt-2 block min-w-0 wrap-anywhere">
              {{ day.positive }}
            </span>
          </button>
        </li>
      </ul>
    </div>
  </section>
</template>
