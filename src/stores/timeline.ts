import { defineStore } from "pinia";
import type {
  TimelineState,
  TimelineMonth,
  TimelineEntry,
  EntryStatus,
} from "@/types/models";
import { dataService, type ImportResult } from "@/services/dataService";
import { notify } from '@/components/ui/feedback';

let saveFailureNotified = false;
let loadFailureNotified = false;

const getNextStatus = (status: EntryStatus): EntryStatus => {
  if (status === "not_started") {
    return "in_progress";
  }
  return "completed";
};

export const VISIBLE_WINDOW = 4;

export const useTimelineStore = defineStore("timeline", {
  state: (): TimelineState => ({
    months: [],
    unscheduledEntries: [],
    lastUpdated: null,
    visibleUp: 0,
    visibleDown: 0,
  }),
  getters: {
    count(): number {
      return this.months.length;
    },
    allMonths(): TimelineMonth[] {
      return [...this.months].sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return a.month - b.month;
      });
    },
    currentMonthIndex(): number {
      const now = new Date();
      const cy = now.getFullYear();
      const cm = now.getMonth() + 1;
      const idx = this.allMonths.findIndex(
        (m) => m.year === cy && m.month === cm,
      );
      return idx >= 0 ? idx : this.allMonths.length;
    },
    visibleMonths(): TimelineMonth[] {
      const all = this.allMonths;
      if (all.length === 0) return [];
      const ci = this.currentMonthIndex;
      const start = Math.max(0, ci - VISIBLE_WINDOW - this.visibleUp);
      const end = Math.min(
        all.length,
        ci + VISIBLE_WINDOW + 1 + this.visibleDown,
      );
      return all.slice(start, end);
    },
    canLoadUp(): boolean {
      const all = this.allMonths;
      if (all.length === 0) return false;
      const ci = this.currentMonthIndex;
      return ci - VISIBLE_WINDOW - this.visibleUp > 0;
    },
    canLoadDown(): boolean {
      const all = this.allMonths;
      if (all.length === 0) return false;
      const ci = this.currentMonthIndex;
      return ci + VISIBLE_WINDOW + 1 + this.visibleDown < all.length;
    },
    nextMonthUp(): { year: number; month: number } | null {
      const all = this.allMonths;
      if (all.length === 0) return null;
      const ci = this.currentMonthIndex;
      const idx = ci - VISIBLE_WINDOW - this.visibleUp - 1;
      if (idx < 0) return null;
      return { year: all[idx].year, month: all[idx].month };
    },
    nextMonthDown(): { year: number; month: number } | null {
      const all = this.allMonths;
      if (all.length === 0) return null;
      const ci = this.currentMonthIndex;
      const idx = ci + VISIBLE_WINDOW + 1 + this.visibleDown;
      if (idx >= all.length) return null;
      return { year: all[idx].year, month: all[idx].month };
    },
  },
  actions: {
    init() {
      this.loadLocal();
      this.addCurrentMonthIfMissing();
      this.resetVisible();
    },
    loadLocal(): boolean {
      try {
        const saved = localStorage.getItem("timeline");
        if (saved) {
          const timeline = dataService.validateTimelineData(JSON.parse(saved), {
            rejectLossy: true,
          });
          this.months = timeline.months;
          this.unscheduledEntries = timeline.unscheduledEntries;
          this.lastUpdated = timeline.lastUpdated
            ? new Date(timeline.lastUpdated)
            : null;
        }
        loadFailureNotified = false;
        return true;
      } catch (err) {
        console.error("Error loading local data:", err);
        if (!loadFailureNotified) {
          loadFailureNotified = true;
          notify.error("本地数据读取失败，原始数据已保留 / Local data could not be loaded; the original data was preserved.");
        }
        return false;
      }
    },
    _saveNow() {
      try {
        const data = dataService.exportDataFromState(this);
        localStorage.setItem(
          "timeline",
          JSON.stringify(data),
        );
        saveFailureNotified = false;
      } catch (err) {
        console.error("Save failed:", err);
        if (!saveFailureNotified) {
          saveFailureNotified = true;
          notify.error("本地保存失败，请导出备份后清理数据 / Local save failed. Export a backup and free storage.");
        }
      }
    },
    addCurrentMonthIfMissing() {
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const currentMonth = currentDate.getMonth() + 1;

      // 检查是否已存在当前月，如果不存在则创建
      const hasCurrentMonth = this.months.some(
        (m) => m.year === currentYear && m.month === currentMonth,
      );

      if (!hasCurrentMonth) {
        // 直接添加到 store 中，而不是返回时临时添加
        this.months.push({
          year: currentYear,
          month: currentMonth,
          entries: [],
        });
        this.sortMonths();
      }
    },
    saveLocal() {
      this._saveNow();
    },
    addEntry(
      monthYear: Omit<TimelineMonth, "entries">,
      entry: Omit<TimelineEntry, "id" | "orderIndex">,
    ) {
      const targetMonth = this.months.find(
        (m) => m.year === monthYear.year && m.month === monthYear.month,
      );
      const newEntry: TimelineEntry = {
        ...entry,
        id: crypto.randomUUID(),
      };
      if (targetMonth) {
        targetMonth.entries.push(newEntry);
      } else {
        this.months.push({ ...monthYear, entries: [newEntry] });
        this.sortMonths();
      }
      this.lastUpdated = new Date();
      this.saveLocal();
    },
    addUnscheduledEntry(entry: Omit<TimelineEntry, "id" | "orderIndex">) {
      const newEntry: TimelineEntry = {
        ...entry,
        id: crypto.randomUUID(),
      };
      this.unscheduledEntries.push(newEntry);
      this.lastUpdated = new Date();
      this.saveLocal();
    },
    deleteEntry(monthYear: Omit<TimelineMonth, "entries">, entryId: string) {
      const month = this.months.find(
        (m) => m.year === monthYear.year && m.month === monthYear.month,
      );
      if (month) {
        const existingEntry = month.entries.find((entry) => entry.id === entryId);
        if (existingEntry) {
          month.entries = month.entries.filter((entry) => entry.id !== entryId);
          this.lastUpdated = new Date();
          this.saveLocal();
        }
      }
    },
    deleteUnscheduledEntry(entryId: string) {
      const existingEntry = this.unscheduledEntries.find((entry) => entry.id === entryId);
      if (existingEntry) {
        this.unscheduledEntries = this.unscheduledEntries.filter((entry) => entry.id !== entryId);
        this.lastUpdated = new Date();
        this.saveLocal();
      }
    },
    updateEntry(
      monthYear: Omit<TimelineMonth, "entries">,
      newEntryData: Omit<TimelineEntry, "orderIndex">,
    ) {
      const month = this.months.find(
        (m) => m.year === monthYear.year && m.month === monthYear.month,
      );
      if (month) {
        month.entries.forEach((entry) => {
          if (entry.id === newEntryData.id) {
            entry.name = newEntryData.name;
            entry.status = newEntryData.status;
            entry.type = newEntryData.type;
            this.lastUpdated = new Date();
            this.saveLocal();
            return;
          }
        });
      }
    },
    updateUnscheduledEntry(newEntryData: Omit<TimelineEntry, "orderIndex">) {
      this.unscheduledEntries.forEach((entry) => {
        if (entry.id === newEntryData.id) {
          entry.name = newEntryData.name;
          entry.status = newEntryData.status;
          entry.type = newEntryData.type;
          this.lastUpdated = new Date();
          this.saveLocal();
          return;
        }
      });
    },
    moveUnscheduledToMonth(
      entryId: string,
      newMonth: Omit<TimelineMonth, "entries">,
    ) {
      const entryIndex = this.unscheduledEntries.findIndex((e) => e.id === entryId);
      if (entryIndex === -1) return false;

      const [entryToMove] = this.unscheduledEntries.splice(entryIndex, 1);

      let targetMonth = this.months.find(
        (m) => m.year === newMonth.year && m.month === newMonth.month,
      );
      if (!targetMonth) {
        targetMonth = { ...newMonth, entries: [] };
        this.months.push(targetMonth);
        this.sortMonths();
      }

      targetMonth.entries.push(entryToMove);
      this.lastUpdated = new Date();
      this.saveLocal();
      return true;
    },
    moveUnscheduledToCurrentMonth(entryId: string) {
      const now = new Date();
      return this.moveUnscheduledToMonth(entryId, {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
      });
    },
    batchMoveUnscheduled(plan: { entryId: string; targetYear: number; targetMonth: number }[]) {
      const entriesById = new Map(
        this.unscheduledEntries.map((entry) => [entry.id, entry]),
      );
      const seenEntryIds = new Set<string>();
      const now = new Date();

      for (const item of plan) {
        const targetIsPast = item.targetYear < now.getFullYear() || (
          item.targetYear === now.getFullYear() &&
          item.targetMonth < now.getMonth() + 1
        );
        if (
          !Number.isInteger(item.targetYear) ||
          !Number.isInteger(item.targetMonth) ||
          item.targetYear < 1900 ||
          item.targetYear > 9999 ||
          item.targetMonth < 1 ||
          item.targetMonth > 12 ||
          targetIsPast ||
          seenEntryIds.has(item.entryId) ||
          !entriesById.has(item.entryId)
        ) {
          return false;
        }
        seenEntryIds.add(item.entryId);
      }

      this.unscheduledEntries = this.unscheduledEntries.filter(
        (entry) => !seenEntryIds.has(entry.id),
      );
      for (const item of plan) {
        let targetMonth = this.months.find(
          (month) => month.year === item.targetYear && month.month === item.targetMonth,
        );
        if (!targetMonth) {
          targetMonth = {
            year: item.targetYear,
            month: item.targetMonth,
            entries: [],
          };
          this.months.push(targetMonth);
        }
        targetMonth.entries.push(entriesById.get(item.entryId)!);
      }

      this.sortMonths();
      this.lastUpdated = new Date();
      this.saveLocal();
      return true;
    },
    moveMonthEntryToUnscheduled(
      entryId: string,
      oldMonth: Omit<TimelineMonth, "entries">,
    ) {
      const sourceMonth = this.months.find(
        (m) => m.year === oldMonth.year && m.month === oldMonth.month,
      );
      if (!sourceMonth) return false;

      const entryIndex = sourceMonth.entries.findIndex((e) => e.id === entryId);
      if (entryIndex === -1) return false;

      const [entryToMove] = sourceMonth.entries.splice(entryIndex, 1);
      this.unscheduledEntries.push(entryToMove);
      this.lastUpdated = new Date();
      this.saveLocal();
      return true;
    },
    moveBetweenMonth(
      entryId: string,
      oldMonth: Omit<TimelineMonth, "entries">,
      newMonth: Omit<TimelineMonth, "entries">,
    ) {
      const sourceMonth = this.months.find(
        (m) => m.year === oldMonth.year && m.month === oldMonth.month,
      );
      if (!sourceMonth) return false;

      const entryIndex = sourceMonth.entries.findIndex((e) => e.id === entryId);
      if (entryIndex === -1) return false;

      const [entryToMove] = sourceMonth.entries.splice(entryIndex, 1);

      let targetMonth = this.months.find(
        (m) => m.year === newMonth.year && m.month === newMonth.month,
      );
      if (!targetMonth) {
        targetMonth = { ...newMonth, entries: [] };
        this.months.push(targetMonth);
        this.sortMonths();
      }

      targetMonth.entries.push(entryToMove);
      this.lastUpdated = new Date();
      this.saveLocal();
      return true;
    },
    toNextStatus(monthYear: Omit<TimelineMonth, "entries">, entryId: string) {
      const month = this.months.find(
        (m) => m.year === monthYear.year && m.month === monthYear.month,
      );
      if (month) {
        month.entries.forEach((entry) => {
          if (entry.id === entryId) {
            entry.status = getNextStatus(entry.status);
            this.lastUpdated = new Date();
            this.saveLocal();
            return;
          }
        });
      }
    },
    toNextStatusUnscheduled(entryId: string) {
      this.unscheduledEntries.forEach((entry) => {
        if (entry.id === entryId) {
          entry.status = getNextStatus(entry.status);
          this.lastUpdated = new Date();
          this.saveLocal();
          return;
        }
      });
    },
    sortMonths() {
      this.months.sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return a.month - b.month;
      });
    },
    clearEmptyMonths() {
      this.months = this.months.filter((month) => month.entries.length > 0);
      this.saveLocal();
    },
    loadMoreUp() {
      this.visibleUp += VISIBLE_WINDOW;
    },
    loadMoreDown() {
      this.visibleDown += VISIBLE_WINDOW;
    },
    loadAllUp() {
      const all = this.allMonths;
      const ci = this.currentMonthIndex;
      this.visibleUp = ci;
    },
    loadAllDown() {
      const all = this.allMonths;
      const ci = this.currentMonthIndex;
      this.visibleDown = all.length - ci - 1;
    },
    resetVisible() {
      this.visibleUp = 0;
      this.visibleDown = 0;
    },
    clearData() {
      this.months = [];
      this.unscheduledEntries = [];
      this.lastUpdated = new Date();
      this.saveLocal();
    },
    async exportJSON(): Promise<void> {
      await dataService.exportJSON(this);
    },
    async importJSON(file: File): Promise<ImportResult> {
      try {
        const importedData = await dataService.importJSON(file);
        const result = dataService.mergeImportData(this, importedData);
        this.lastUpdated = new Date();
        this.resetVisible();
        this.saveLocal();
        return result;
      } catch (error) {
        console.error("Import failed:", error);
        throw error;
      }
    },
  },
});
