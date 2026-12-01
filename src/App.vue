<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { createStore } from '../js/storage.js';
import { useJournal } from './useJournal.js';
import EntryForm from './components/EntryForm.vue';
import EntryList from './components/EntryList.vue';
import BackupPanel from './components/BackupPanel.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import ReportView from './components/ReportView.vue';

// Reading window.localStorage can throw by itself, so it is only touched inside
// these calls, where the store handles the error.
const store = createStore({
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
});

// The app has its own dialog, because browsers can block window.confirm. A
// blocked question counts as "cancel", without the user ever seeing it.
const confirmDialog = ref(null);

const {
  today,
  date,
  mood,
  positive,
  event,
  entries,
  message,
  dirty,
  hasStoredEntry,
  blocked,
  storageProblem,
  storageMessage,
  clearMessage,
  checkDay,
  selectDate,
  selectToday,
  save,
  remove,
  importBackup,
  createBackup,
  createRawBackup,
  refresh,
  say,
} = useJournal({
  store,
  confirm: (text, confirmLabel) => confirmDialog.value.ask(text, confirmLabel),
});

function download(file) {
  if (!file) return;
  const url = URL.createObjectURL(new Blob([file.content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importFile(file) {
  let text;
  try {
    text = await file.text();
  } catch {
    say('error', 'Die Datei konnte nicht gelesen werden.');
    return;
  }
  importBackup(text);
}

// Refs are unwrapped in the template, so they have to be assigned here.
function setMood(value) {
  mood.value = value;
  clearMessage();
}

function setPositive(value) {
  positive.value = value;
  clearMessage();
}

function setEvent(value) {
  event.value = value;
  clearMessage();
}

const VIEWS = [
  { id: 'entry', label: 'Eintragen' },
  { id: 'report', label: 'Bericht' },
];
const view = ref('entry');

// The entry view is only hidden, so unsaved input stays in the form.
function showView(next) {
  view.value = next;
  refreshReport();
}

function refreshReport() {
  checkDay();
  if (view.value === 'report') refresh();
}

const onVisible = () => {
  if (document.visibilityState === 'visible') refreshReport();
};

onMounted(() => {
  window.addEventListener('focus', refreshReport);
  document.addEventListener('visibilitychange', onVisible);
});

onBeforeUnmount(() => {
  window.removeEventListener('focus', refreshReport);
  document.removeEventListener('visibilitychange', onVisible);
});

const alertClass = { success: 'alert-success', error: 'alert-error', info: 'alert-info' };
</script>

<template>
  <div class="min-h-screen bg-base-200 print:min-h-0 print:bg-white">
    <main class="mx-auto max-w-5xl px-4 py-6 print:max-w-none print:p-0">
      <header class="mb-4 print:hidden">
        <h1 class="text-3xl font-bold">Stimmungstagebuch</h1>
        <p class="opacity-70">Deine Stimmung und etwas Positives für jeden Tag</p>
        <p class="mt-3 rounded-box border border-base-300 bg-base-100 p-3 text-sm">
          <strong>Deine Daten bleiben bei dir:</strong> Deine Einträge werden nur lokal in diesem
          Browser auf diesem Gerät gespeichert. Sie werden nicht online gespeichert und nicht an
          einen Server gesendet.
        </p>
      </header>

      <nav aria-label="Ansicht" class="mb-4 flex gap-2 print:hidden">
        <button
          v-for="item in VIEWS"
          :key="item.id"
          type="button"
          class="btn h-11"
          :class="view === item.id ? 'btn-primary' : 'btn-outline'"
          :aria-current="view === item.id ? 'page' : undefined"
          @click="showView(item.id)"
        >
          {{ item.label }}
        </button>
      </nav>

      <div v-if="storageProblem" role="alert" class="alert alert-error mb-4 print:hidden">
        <span>{{ storageMessage }}</span>
        <button
          v-if="blocked"
          type="button"
          class="btn btn-sm"
          @click="download(createRawBackup())"
        >
          Rohdaten herunterladen
        </button>
      </div>

      <div v-show="view === 'entry'" class="grid items-start gap-4 lg:grid-cols-2">
        <div class="min-w-0 space-y-4">
          <EntryForm
            :date="date"
            :today="today"
            :mood="mood"
            :positive="positive"
            :event="event"
            :existing="hasStoredEntry"
            :dirty="dirty"
            :blocked="blocked"
            @update:date="selectDate"
            @today="selectToday"
            @update:mood="setMood"
            @update:positive="setPositive"
            @update:event="setEvent"
            @save="save"
            @delete="remove"
          />
          <!-- The live region stays in the page so that changes are announced. -->
          <div role="status" aria-live="polite">
            <div v-if="message" class="alert" :class="alertClass[message.type]">
              <span>{{ message.text }}</span>
            </div>
          </div>
        </div>

        <div class="min-w-0 space-y-4">
          <EntryList :entries="entries" :selected="date" @select="selectDate" />
          <BackupPanel
            :blocked="blocked"
            @export="download(createBackup())"
            @import="importFile"
          />
        </div>
      </div>

      <ReportView
        v-show="view === 'report'"
        :entries="entries"
        :today="today"
        :unsaved="dirty"
        :unreadable="storageProblem !== null && storageProblem !== 'write-failed'"
        @refresh="refreshReport"
      />
    </main>
    <ConfirmDialog ref="confirmDialog" />
  </div>
</template>
