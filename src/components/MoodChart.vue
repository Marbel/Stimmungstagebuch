<script setup>
import { computed } from 'vue';
import { formatGerman, weekdayGerman } from '../../js/dates.js';
import { MOOD_MAX, MOOD_MIN } from '../../js/entries.js';
import { axisLabels } from '../../js/report.js';

const props = defineProps({
  days: { type: Array, required: true },
  segments: { type: Array, required: true },
});

// One unit of the drawing is one millimetre on paper, so the sizes below are the
// printed sizes. The chart has a fixed height and Y axis, so that printouts can
// be compared. Everything is black or gray: nothing depends on color.
const WIDTH = 277;
const HEIGHT = 80;
const PLOT = { left: 15, right: 270, top: 3, bottom: 68 };

const GRID_VALUES = Array.from({ length: MOOD_MAX - MOOD_MIN + 1 }, (_, i) => MOOD_MIN + i);
const LABELLED_VALUES = [MOOD_MIN, -5, 0, 5, MOOD_MAX];
// With more days than this, a mark for every day would merge into a gray band.
const MOST_DAY_MARKS = 92;

const slot = computed(() => (PLOT.right - PLOT.left) / props.days.length);
const x = (index) => PLOT.left + (index + 0.5) * slot.value;
const y = (mood) =>
  PLOT.top + ((MOOD_MAX - mood) / (MOOD_MAX - MOOD_MIN)) * (PLOT.bottom - PLOT.top);

const radius = computed(() => Math.min(1.3, Math.max(0.5, slot.value * 0.35)));
const lines = computed(() =>
  props.segments
    .filter((run) => run.length > 1)
    .map((run) => run.map(({ index, mood }) => `${x(index)},${y(mood)}`).join(' ')),
);
const points = computed(() => props.segments.flat());

const labels = computed(() => axisLabels(props.days, (date) => weekdayGerman(date).slice(0, 2)));
const dayMarks = computed(() =>
  props.days.length <= MOST_DAY_MARKS
    ? props.days.map((_, index) => index)
    : labels.value.map(({ index }) => index),
);

const formatMood = (value) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));

const summary = computed(() => {
  const first = formatGerman(props.days[0].date);
  const last = formatGerman(props.days.at(-1).date);
  return `Stimmungsverlauf vom ${first} bis ${last}. Erfasste Tage: ${points.value.length} von ${props.days.length}.`;
});
</script>

<template>
  <svg
    class="block w-full"
    :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
    role="img"
    :aria-label="summary"
    font-size="3.2"
    fill="#000"
  >
    <line
      v-for="value in GRID_VALUES"
      :key="`grid-${value}`"
      :x1="PLOT.left"
      :x2="PLOT.right"
      :y1="y(value)"
      :y2="y(value)"
      :stroke="LABELLED_VALUES.includes(value) ? '#999' : '#ddd'"
      stroke-width="0.2"
    />
    <line
      v-for="index in dayMarks"
      :key="`day-${index}`"
      :x1="x(index)"
      :x2="x(index)"
      :y1="PLOT.bottom"
      :y2="PLOT.bottom + 1.5"
      stroke="#000"
      stroke-width="0.25"
    />
    <rect
      :x="PLOT.left"
      :y="PLOT.top"
      :width="PLOT.right - PLOT.left"
      :height="PLOT.bottom - PLOT.top"
      fill="none"
      stroke="#666"
      stroke-width="0.25"
    />

    <!-- The neutral line is dashed, so that it cannot be mistaken for the mood line. -->
    <line
      :x1="PLOT.left"
      :x2="PLOT.right"
      :y1="y(0)"
      :y2="y(0)"
      stroke="#000"
      stroke-width="0.45"
      stroke-dasharray="2.5 1.5"
    />

    <g text-anchor="end">
      <text
        v-for="value in LABELLED_VALUES"
        :key="`value-${value}`"
        :x="PLOT.left - 2"
        :y="y(value) + 1.1"
        :font-weight="value === 0 ? 700 : 400"
      >
        {{ formatMood(value) }}
      </text>
      <text :x="PLOT.left - 2" :y="y(0) + 4.8" font-weight="700">neutral</text>
    </g>

    <g text-anchor="middle">
      <template v-for="label in labels" :key="`label-${label.index}`">
        <text :x="x(label.index)" :y="PLOT.bottom + 5">{{ label.top }}</text>
        <text v-if="label.bottom" :x="x(label.index)" :y="PLOT.bottom + 9">{{ label.bottom }}</text>
      </template>
    </g>

    <polyline
      v-for="line in lines"
      :key="line"
      :points="line"
      fill="none"
      stroke="#000"
      stroke-width="0.7"
      stroke-linejoin="round"
    />
    <circle
      v-for="point in points"
      :key="`point-${point.index}`"
      :cx="x(point.index)"
      :cy="y(point.mood)"
      :r="radius"
    >
      <title>{{ formatGerman(days[point.index].date) }}: {{ formatMood(point.mood) }}</title>
    </circle>
  </svg>
</template>
