<script setup>
import { computed, useId } from 'vue';
import { MOOD_MAX, MOOD_MIN } from '../../js/entries.js';

const props = defineProps({
  modelValue: { type: Number, default: null },
});
const emit = defineEmits(['update:modelValue']);

const ANCHORS = { [MOOD_MIN]: 'Depression', 0: 'neutral', 5: 'glücklich', [MOOD_MAX]: 'manisch' };
const SCALE_MARKS = [MOOD_MIN, -5, 0, 5, MOOD_MAX];

const sliderId = useId();
const unset = computed(() => props.modelValue === null);

/** Uses the typographic minus sign, and a plus sign for good days. */
const formatMood = (value) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));

const description = computed(() => {
  if (unset.value) return 'Noch nicht gewählt';
  if (ANCHORS[props.modelValue]) return ANCHORS[props.modelValue];
  return props.modelValue < 0 ? 'unter neutral' : 'über neutral';
});

const valueText = computed(() =>
  unset.value ? description.value : `${formatMood(props.modelValue)}, ${description.value}`,
);

/** Where a value sits on the track, allowing for the width of the thumb. */
function position(value) {
  const share = (value - MOOD_MIN) / (MOOD_MAX - MOOD_MIN);
  return `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${share})`;
}

function choose(value) {
  const next = Math.min(MOOD_MAX, Math.max(MOOD_MIN, value));
  if (next !== props.modelValue) emit('update:modelValue', next);
}

// Without a value the slider rests on 0. The first press of a button chooses 0.
const step = (direction) => choose(unset.value ? 0 : props.modelValue + direction);

const fromSlider = (event) => choose(Number(event.target.value));

// Choosing 0 does not move the resting slider, so no input event follows.
// A click, Enter or the space bar therefore chooses the shown value too.
function confirmShownValue(event) {
  if (unset.value) fromSlider(event);
}
</script>

<template>
  <div class="picker min-w-0">
    <label :for="sliderId" class="mb-2 block text-sm font-semibold">Stimmung</label>

    <div class="mb-3 text-center" aria-hidden="true">
      <output
        class="block text-5xl leading-tight font-bold tabular-nums"
        :class="{ 'text-base-content/30': unset }"
      >
        {{ unset ? '?' : formatMood(modelValue) }}
      </output>
      <span class="text-sm text-base-content/70">{{ description }}</span>
    </div>

    <div class="flex items-center gap-3">
      <button
        type="button"
        class="btn btn-circle btn-outline size-11 shrink-0 border-base-content/20 text-xl"
        aria-label="Stimmung um 1 verringern"
        :disabled="modelValue === MOOD_MIN"
        @click="step(-1)"
      >
        −
      </button>

      <div class="min-w-0 flex-1">
        <div class="relative h-11">
          <div class="track absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full"></div>
          <!-- Marks the neutral point on the track. -->
          <div
            class="absolute top-1/2 h-6 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-base-content/60"
            :style="{ left: position(0) }"
          ></div>
          <input
            :id="sliderId"
            type="range"
            class="slider absolute inset-0 m-0 h-full w-full cursor-pointer"
            :class="{ 'is-unset': unset }"
            :min="MOOD_MIN"
            :max="MOOD_MAX"
            step="1"
            :value="modelValue ?? 0"
            :aria-valuetext="valueText"
            autocomplete="off"
            @input="fromSlider"
            @click="confirmShownValue"
            @keydown.enter.prevent="confirmShownValue"
            @keydown.space.prevent="confirmShownValue"
          />
        </div>

        <div class="relative h-4 text-xs text-base-content/70 tabular-nums" aria-hidden="true">
          <span
            v-for="mark in SCALE_MARKS"
            :key="mark"
            class="absolute -translate-x-1/2"
            :style="{ left: position(mark) }"
          >
            {{ formatMood(mark) }}
          </span>
        </div>
      </div>

      <button
        type="button"
        class="btn btn-circle btn-outline size-11 shrink-0 border-base-content/20 text-xl"
        aria-label="Stimmung um 1 erhöhen"
        :disabled="modelValue === MOOD_MAX"
        @click="step(1)"
      >
        +
      </button>
    </div>

    <div class="mt-1 flex justify-between px-14 text-xs text-base-content/70" aria-hidden="true">
      <span>Depression</span>
      <span>manisch</span>
    </div>
  </div>
</template>

<style scoped>
.picker {
  --thumb: 1.75rem;
}

/* The colors only support the value shown as a number. */
.track {
  background: linear-gradient(to right, #4c5fd5, #7c93e8 25%, #a8adb8 50%, #f2b84b 75%, #e0663a);
}

.slider {
  appearance: none;
  background: transparent;
  border-radius: 9999px;
}

.slider:focus-visible {
  outline: 2px dashed var(--color-primary);
  outline-offset: 2px;
}

/* The two browser engines need separate rules for the thumb. */
.slider::-webkit-slider-thumb {
  appearance: none;
  width: var(--thumb);
  height: var(--thumb);
  border-radius: 9999px;
  border: 4px solid var(--color-base-content);
  background: var(--color-base-100);
  box-shadow: 0 1px 4px rgb(0 0 0 / 0.35);
}

.slider::-moz-range-thumb {
  box-sizing: border-box;
  width: var(--thumb);
  height: var(--thumb);
  border-radius: 9999px;
  border: 4px solid var(--color-base-content);
  background: var(--color-base-100);
  box-shadow: 0 1px 4px rgb(0 0 0 / 0.35);
}

/* Without a value the thumb is only a faint dashed outline. */
.slider.is-unset::-webkit-slider-thumb {
  border: 2px dashed var(--color-base-content);
  opacity: 0.45;
  box-shadow: none;
}

.slider.is-unset::-moz-range-thumb {
  border: 2px dashed var(--color-base-content);
  opacity: 0.45;
  box-shadow: none;
}
</style>
