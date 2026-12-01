<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { formatGerman, weekdayGerman } from '../../js/dates.js';
import { eventsHeight, listFontSize, showsEventText } from '../../js/report.js';
import MoodChart from './MoodChart.vue';

const props = defineProps({
  start: { type: String, required: true },
  end: { type: String, required: true },
  report: { type: Object, required: true },
});

const fontSize = computed(() =>
  listFontSize(
    props.report.positives,
    eventsHeight(props.report.days.length, props.report.events),
  ),
);
const legend = computed(() =>
  showsEventText(props.report.days.length) ? [] : props.report.events,
);
const hasEntries = computed(() => props.report.segments.length > 0);

// The sheet always has its paper size, so that the preview breaks lines like the
// printout. On a narrow screen the whole sheet is scaled down.
const PAPER_WIDTH_PX = (297 / 25.4) * 96;
const frame = ref(null);
const scale = ref(1);
let observer = null;

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    // A hidden preview has no width. It keeps the last scale.
    if (width > 0) scale.value = Math.min(1, width / PAPER_WIDTH_PX);
  });
  observer.observe(frame.value);
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div ref="frame">
    <article class="sheet" :style="{ zoom: scale }">
      <header class="flex items-baseline justify-between gap-4 border-b border-black pb-[1.5mm]">
        <h2 class="text-[16pt] leading-tight font-bold">Stimmungsdiagramm</h2>
        <p class="text-[11pt] tabular-nums">
          {{ formatGerman(start) }} – {{ formatGerman(end) }}
        </p>
      </header>

      <MoodChart
        class="mt-[3mm]"
        :days="report.days"
        :segments="report.segments"
        :events="report.events"
      />

      <!-- One running line, to save height. The axis shows the date of each number. -->
      <section v-if="legend.length" class="mt-[1mm] text-[8pt] leading-[1.35]">
        <h3 class="mr-[3mm] inline font-bold">Besondere Ereignisse:</h3>
        <ol class="inline">
          <li v-for="item in legend" :key="item.date" class="mr-[4mm] inline-block max-w-full">
            <span class="font-bold tabular-nums">[{{ item.number }}]</span>
            <span class="sr-only">{{ formatGerman(item.date) }}: </span>
            {{ item.text }}
          </li>
        </ol>
      </section>

      <section :class="legend.length ? 'mt-[1.5mm]' : 'mt-[3mm]'">
        <h3 class="mb-[1.5mm] border-b border-black text-[11pt] font-bold">Positives</h3>
        <p v-if="report.positives.length === 0" class="text-[10pt]">
          {{
            hasEntries
              ? 'In diesem Zeitraum ist nichts Positives eingetragen.'
              : 'In diesem Zeitraum gibt es keine Einträge.'
          }}
        </p>
        <ul v-else class="columns-2 gap-[8mm] leading-[1.3]" :style="{ fontSize: `${fontSize}pt` }">
          <li
            v-for="item in report.positives"
            :key="item.date"
            class="flex break-inside-avoid gap-[3mm]"
            :class="legend.length ? 'pb-[0.5mm]' : 'pb-[1mm]'"
          >
            <span class="w-[9.5em] shrink-0 font-semibold tabular-nums">
              {{ weekdayGerman(item.date).slice(0, 2) }} {{ formatGerman(item.date) }}
            </span>
            <span class="min-w-0 wrap-anywhere">{{ item.text }}</span>
          </li>
        </ul>
      </section>
    </article>
  </div>
</template>

<style scoped>
/* Paper is white with black text, also in the dark theme. */
.sheet {
  box-sizing: border-box;
  width: 297mm;
  min-height: 210mm;
  padding: 10mm;
  background: #fff;
  color: #000;
  box-shadow: 0 2px 12px rgb(0 0 0 / 0.25);
}

/* In print, the page margins in styles.css replace the padding. */
@media print {
  .sheet {
    zoom: 1 !important;
    width: 277mm;
    min-height: 0;
    padding: 0;
    box-shadow: none;
  }
}
</style>
