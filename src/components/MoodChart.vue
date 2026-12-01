<script setup>
import { computed } from 'vue';
import { formatGerman, weekdayGerman } from '../../js/dates.js';
import { MOOD_MAX, MOOD_MIN } from '../../js/entries.js';
import { axisLabels, markerRows, shadedDays, showsEventText } from '../../js/report.js';

const props = defineProps({
  days: { type: Array, required: true },
  segments: { type: Array, required: true },
  events: { type: Array, default: () => [] },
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
const weekends = computed(() => shadedDays(props.days));
// Weekend shading reaches down behind the day labels, and ends above the event
// numbers and the event text.
const SHADE_BOTTOM = PLOT.bottom + 10.2;
// The underline of a weekend label stands below its last line.
const underlineY = ({ bottom }) => PLOT.bottom + (bottom ? 9.9 : 6);
const dayMarks = computed(() =>
  props.days.length <= MOST_DAY_MARKS
    ? props.days.map((_, index) => index)
    : labels.value.map(({ index }) => index),
);

// Events stand below their day: as text in columns under the drawing, or as
// numbers inside it that the legend of the report explains.
const textEvents = computed(() => (showsEventText(props.days.length) ? props.events : []));

const MARKER_TOP = PLOT.bottom + 10.5;
const MARKER_HEIGHT = 3.8;
const MARKER_STEP = 4.4;
const markerWidth = ({ number }) => String(number).length * 1.8 + 1.4;
const markers = computed(() =>
  showsEventText(props.days.length)
    ? []
    : markerRows(props.events, ({ index }) => x(index), markerWidth, 0.5),
);
const height = computed(() => {
  const rows = Math.max(0, ...markers.value.map(({ row }) => row + 1));
  return Math.max(HEIGHT, MARKER_TOP + rows * MARKER_STEP);
});

// The columns of the event text line up with the days of the drawing.
const eventColumns = computed(() => ({
  paddingLeft: `${(PLOT.left / WIDTH) * 100}%`,
  paddingRight: `${((WIDTH - PLOT.right) / WIDTH) * 100}%`,
  gridTemplateColumns: `repeat(${props.days.length}, minmax(0, 1fr))`,
}));

const formatMood = (value) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));

const summary = computed(() => {
  const first = formatGerman(props.days[0].date);
  const last = formatGerman(props.days.at(-1).date);
  return `Stimmungsverlauf vom ${first} bis ${last}. Erfasste Tage: ${points.value.length} von ${props.days.length}.`;
});
</script>

<template>
  <div>
    <svg
      class="block w-full"
      :viewBox="`0 0 ${WIDTH} ${height}`"
      role="img"
      :aria-label="summary"
      font-size="3.2"
      fill="#000"
    >
      <!-- Drawn first, so that the grid and the mood line stay on top. -->
      <rect
        v-for="index in weekends"
        :key="`weekend-${index}`"
        :x="PLOT.left + index * slot"
        :y="PLOT.top"
        :width="slot"
        :height="SHADE_BOTTOM - PLOT.top"
        fill="#e8e8e8"
      />
      <line
        v-for="value in GRID_VALUES"
        :key="`grid-${value}`"
        :x1="PLOT.left"
        :x2="PLOT.right"
        :y1="y(value)"
        :y2="y(value)"
        :stroke="LABELLED_VALUES.includes(value) ? '#999' : '#ccc'"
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
        <g
          v-for="label in labels"
          :key="`label-${label.index}`"
          :font-weight="label.weekend ? 700 : 400"
        >
          <text :x="x(label.index)" :y="PLOT.bottom + 5">{{ label.top }}</text>
          <text v-if="label.bottom" :x="x(label.index)" :y="PLOT.bottom + 9">{{ label.bottom }}</text>
          <line
            v-if="label.weekend"
            :x1="x(label.index) - slot * 0.35"
            :x2="x(label.index) + slot * 0.35"
            :y1="underlineY(label)"
            :y2="underlineY(label)"
            stroke="#000"
            stroke-width="0.4"
          />
        </g>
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

      <!-- Event numbers in rows below the day labels. -->
      <g text-anchor="middle" font-size="2.85" font-weight="700">
        <g v-for="marker in markers" :key="`event-${marker.index}`">
          <title>{{ formatGerman(marker.date) }}: {{ marker.text }}</title>
          <rect
            :x="x(marker.index) - markerWidth(marker) / 2"
            :y="MARKER_TOP + marker.row * MARKER_STEP"
            :width="markerWidth(marker)"
            :height="MARKER_HEIGHT"
            fill="#fff"
            stroke="#000"
            stroke-width="0.2"
          />
          <text :x="x(marker.index)" :y="MARKER_TOP + marker.row * MARKER_STEP + 2.9">
            {{ marker.number }}
          </text>
        </g>
      </g>
    </svg>

    <!-- At least 8 pt. The browser wraps and hyphenates the text within its day. -->
    <ul
      v-if="textEvents.length"
      class="grid text-[8pt] leading-[1.2]"
      :style="eventColumns"
      aria-label="Besondere Ereignisse"
    >
      <li
        v-for="item in textEvents"
        :key="item.date"
        class="row-start-1 min-w-0 px-[0.5mm] text-center wrap-anywhere hyphens-auto"
        :style="{ gridColumnStart: item.index + 1 }"
        lang="de"
      >
        <span class="sr-only">{{ formatGerman(item.date) }}: </span>{{ item.text }}
      </li>
    </ul>
  </div>
</template>
