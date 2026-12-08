import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { iphoneViewportKey, loadSimulateIPhone, saveSimulateIPhone } from "./iphoneViewport";
import { displaySettingsEvent, readDisplaySettings } from "./sands/displaySettings";
import { homeStatsScopeInputs, homeStatsScopesKey, readHomeStatsScopes, validateHomeStatsScopeInputs } from "./homeStatsScopes";
import { useLayoutEffect } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import {
  getNumberColor,
  getNumberColRows,
  getRowIndex,
  isRouletteNumber,
  type RouletteNumber,
} from "../core/roulette";
import { CircleUser, Home, Keyboard, List, Play, SkipBack, SkipForward, Square, Undo2 } from "lucide-react";
import {
  calculateColRowCompare,
  calculateColRowExplore,
  calculateColRowStats,
  colRowExploreRounds as colRowExploreRoundOptions,
  colRowLongLabels,
  colRowSummaryHeaders,
  loadColRowExploreSelections,
  saveColRowExploreSelections,
  type ColRowExploreResult,
  type ColRowWave,
} from "../core/colRowStats";
import { formatNumbers, parseNumbersText } from "../core/numberText";
import {
  calculateColRowDistances,
  calculateColumnDistances,
  calculateFinishedLongs,
  calculateSnapshotStats,
  filterColumnDistances,
} from "../core/stats";
import {
  calculateFrequencyStats,
  frequencyBandLabels,
  frequencyDetailKeys,
  frequencyScopes as classicFrequencyScopes,
  type FrequencyScope,
  type FrequencyStats,
} from "../core/frequencyStats";
import {
  addGameBet,
  calculateGameStats,
  deleteGameBets,
  formatGameBet,
  gameAcrOptions,
  gameRounds,
  isDefaultGameBet,
  loadGameBetSettings,
  loadGameBets,
  restoreDefaultGameBets,
  saveGameBetSettings,
  type GameSortDirection,
  type GameSortField,
} from "../core/gameStats";
import {
  calculateOtherLongStats,
  calculateOtherNumberStats,
  calculateOtherRoundBet,
  calculateOtherRoundSummary,
  otherLongBetCountOptions,
  otherLongRoundOptions,
  otherRoundFailedRounds,
  type OtherNumberItem,
  type OtherNumberSortField,
} from "../core/otherStats";
import { LocalStorageAdapter } from "../storage/localStorageAdapter";
import {
  checkSharedAccess,
  checkSharedLoginAvailability,
  deleteSharedSession,
  deleteTransferSession,
  isSharedServiceUnavailable,
  listSharedSessions,
  listTransferSessions,
  SharedRequestError,
  type SharedSession,
  type TransferSession,
  uploadTransferSession,
  upsertSharedSession,
} from "../storage/sharedStorage";
import { getSessionDataTms, getSessionUpdatedTms, type CasinoTable, type SavedSession } from "../storage/storage";
import { analyzePreferredNumber } from "../core/preferredNumber";
import { extractGaps } from "../core/wave";
import { analyzeChaseSixRolling, analyzeChaseSixSignalBreakdown, chaseSixWindowEnd, chaseSixWindowStart, isInChaseSixWindow, type ChaseSixBenchmarkRow, type ChaseSixBenchmarkRowId } from "../core/chaseSix";
import { CHASE6_HISTORY_BENCHMARK } from "../core/chaseSixHistoryBenchmark";
import { analyzeChaseThree, chaseThreeStreetEnd, chaseThreeStreetStart, streetOf } from "../core/chaseThree";
import { QUALITY_124_TIER_META, QUALITY_124_TIER_ORDER, analyzeQuality124, type Quality124Roi, type Quality124Tier } from "../core/quality124";
import { QUALITY_124_HISTORY_BENCHMARK } from "../core/quality124HistoryBenchmark";
import { analyzeHotNumbers, type HotNumberEnvironmentSample, type HotNumberRoi, type HotNumberSignal, type HotNumberSignalEvent } from "../core/hotNumbers";
import { HOT_HISTORY_BENCHMARK } from "../core/hotHistoryBenchmark";
import {
  buildHotTableCalibrationState,
  evaluateHotTableCalibration,
  hotTableCalibrationActionLabel,
  type HotTableCalibrationAction,
  type HotTableCalibrationDecision,
  type HotTableCalibrationState,
} from "../core/hotTableCalibration";
import {
  AUTO_TABLE_PREFIX,
  assignSessionToAutoTableProfileState,
  buildAutoTableProfileState,
  type TableAssignment,
} from "../core/autoTableProfile";
import {
  buildTableProfiles,
  evaluateHotNumberTableSupport,
  type HotTableSupport,
  matchTableProfile,
  type TableMatch,
  type TableProfile,
} from "../core/tableHotProfile";
import {
  analyzeNumberMergeV2,
  buildNumberMergeV2TolerantUnion,
  buildNumberMergeV2TolerantUnionWithChoices,
  buildNumberMergeV2Union,
  type NumberMergeConflictChoice,
  type NumberMergeEditIssue,
  type NumberMergeV2Result,
} from "../core/numberMergeV2";
import {
  REPEAT_INITIAL_ROUNDS,
  REPEAT_ENV_WINDOW,
  REPEAT_TIER_AGGRESSIVE,
  REPEAT_TIER_CORE,
  SHORT_REPEAT_ENV_WINDOW,
  analyzeRepeatNumber,
  analyzeShortRepeatNumber,
  type RepeatTier,
} from "../core/repeatNumber";

const storage = new LocalStorageAdapter();
const keyboardModeKey = "londoner.keyboardMode";
const currentRedoNumbersKey = "londoner.currentRedoNumbers";
const simulatorStateKey = "londoner.simulatorState";
const simulatorDesktopModeKey = "londoner.simulatorDesktopMode";
const simulatorDesktopGameRatioKey = "londoner.simulatorDesktopGameRatio";
const simulatorDesktopAnalysisAspectLegacyKey = "londoner.simulatorDesktopAnalysisAspect";
const simulatorDesktopAnalysisAspectKey = "londoner.simulatorDesktopAnalysisAspectV2";
const simulatorDesktopAnalysisZoomKey = "londoner.simulatorDesktopAnalysisZoom";
const simulatorAnimationSpeedKey = "londoner.simulatorAnimationSpeed";
const simulatorAutoCountdownSeconds = 50;
const simulatorDesktopDesignWidth = 1920;
const simulatorDesktopDesignHeight = 1080;
const simulatorDesktopViewportPadding = 16;
const simulatorDesktopAnalysisDesignWidth = 576;
const simulatorDesktopAnalysisDesignHeight = 1080;
const simulatorDesktopAnalysisLogicalHeight = 900;
const simulatorDesktopDefaultAnalysisAspect = simulatorDesktopAnalysisDesignWidth / simulatorDesktopAnalysisDesignHeight;
const simulatorDesktopMaximumAnalysisScaleAspect = 7 / 10;
const simulatorDesktopAnalysisLogicalWidth = simulatorDesktopDefaultAnalysisAspect * simulatorDesktopAnalysisLogicalHeight;
const simulatorDesktopMinimumDragGameWidth = 320;
const simulatorDesktopMinimumDragAnalysisWidth = 240;
const simulatorDesktopSplitterLayoutWidth = 3;
const simulatorDesktopAnalysisZoomMinimum = 0.75;
const simulatorDesktopAnalysisZoomMaximum = 1.25;
const simulatorDesktopAnalysisZoomStep = 0.05;
const currentSessionIdKey = "londoner.currentSessionId";
const currentAutoTableSessionId = "__current_auto_table__";
const colRowScopeKey = "londoner.colRowScope";
const refineScopeKey = "londoner.refineScope";
const otherScopeKey = "londoner.otherScope";
const windowModeKey = "londoner.windowMode";
const stateDetailTabKey = "londoner.stateDetailTab";
const repeatFilterOptions: RepeatTier[] = [REPEAT_TIER_CORE, REPEAT_TIER_AGGRESSIVE];
const tableTransferMagic = [36, 36, 35, 35, 34, 34, 33, 33] as const;

function getSimulatorViewportSize(): { width: number; height: number } {
  return {
    width: Math.max(1, window.visualViewport?.width ?? window.innerWidth),
    height: Math.max(1, window.visualViewport?.height ?? window.innerHeight),
  };
}

function detectDesktopDevice(): boolean {
  return window.innerWidth >= 900 && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

type MobilePortraitFallbackRotation = "clockwise" | "counterclockwise";

function detectMobilePortraitFallbackRotation(): MobilePortraitFallbackRotation | null {
  const orientation = screen.orientation;
  const orientationType = orientation?.type ?? "";
  const legacyAngle = (window as Window & { orientation?: number }).orientation;
  const normalizedLegacyAngle = Number.isFinite(legacyAngle)
    ? (((legacyAngle ?? 0) % 360) + 360) % 360
    : null;
  const normalizedScreenAngle = Number.isFinite(orientation?.angle)
    ? ((orientation.angle % 360) + 360) % 360
    : null;
  const normalizedAngle = normalizedLegacyAngle === 90 || normalizedLegacyAngle === 270
    ? normalizedLegacyAngle
    : normalizedScreenAngle;
  const isLandscape = orientationType.startsWith("landscape")
    || normalizedLegacyAngle === 90
    || normalizedLegacyAngle === 270
    || window.matchMedia("(orientation: landscape)").matches;
  if (!isLandscape) return null;

  return normalizedAngle === 90 ? "counterclockwise" : "clockwise";
}

function clampSimulatorDesktopAnalysisAspect(value: number, viewportWidth: number, viewportHeight: number): number {
  const safeHeight = Math.max(1, viewportHeight);
  const minimumAspect = simulatorDesktopMinimumDragAnalysisWidth / safeHeight;
  const maximumAspect = Math.max(
    minimumAspect,
    (Math.max(simulatorDesktopMinimumDragAnalysisWidth, viewportWidth - simulatorDesktopMinimumDragGameWidth - simulatorDesktopSplitterLayoutWidth)) / safeHeight,
  );
  const safeValue = Number.isFinite(value) && value > 0 ? value : simulatorDesktopDefaultAnalysisAspect;
  return Math.min(maximumAspect, Math.max(minimumAspect, safeValue));
}

function getSimulatorDesktopAnalysisWidth(
  viewportWidth: number,
  viewportHeight: number,
  aspect: number,
): number {
  const desiredWidth = Math.max(1, viewportHeight * aspect);
  const maximumWidth = Math.max(1, viewportWidth - simulatorDesktopMinimumDragGameWidth - simulatorDesktopSplitterLayoutWidth);
  return Math.min(desiredWidth, maximumWidth);
}

function encodeBase37(value: number, digits: number): RouletteNumber[] {
  const result: RouletteNumber[] = [];
  let rest = Math.max(0, Math.floor(value));
  for (let index = 0; index < digits; index += 1) {
    result.unshift((rest % 37) as RouletteNumber);
    rest = Math.floor(rest / 37);
  }
  return result;
}

function decodeBase37(values: readonly RouletteNumber[]): number {
  return values.reduce((sum, value) => sum * 37 + value, 0);
}

function normalizeCasinoTablePayload(items: unknown): CasinoTable[] | null {
  if (!Array.isArray(items)) return null;
  const result: CasinoTable[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (!item || typeof item !== "object") return null;
    const id = String((item as CasinoTable).id ?? "").trim();
    const name = String((item as CasinoTable).name ?? "").trim();
    const parentId = String((item as CasinoTable).parentId ?? "").trim();
    if (!id || !name || !parentId || seen.has(id)) return null;
    seen.add(id);
    result.push({ id, name, parentId });
  }
  return result;
}

function encodeTableTransferNumbers(tables: readonly CasinoTable[]): RouletteNumber[] {
  const bytes = Array.from(new TextEncoder().encode(JSON.stringify(tables)));
  const payload: RouletteNumber[] = [];
  for (const byte of bytes) {
    payload.push(Math.floor(byte / 37) as RouletteNumber, (byte % 37) as RouletteNumber);
  }
  return [...tableTransferMagic, ...encodeBase37(bytes.length, 4), ...payload];
}

function decodeTableTransferNumbers(numbers: readonly RouletteNumber[]): CasinoTable[] | null {
  if (numbers.length < tableTransferMagic.length + 4) return null;
  if (!tableTransferMagic.every((value, index) => numbers[index] === value)) return null;
  const byteLength = decodeBase37(numbers.slice(tableTransferMagic.length, tableTransferMagic.length + 4));
  const payload = numbers.slice(tableTransferMagic.length + 4);
  if (byteLength <= 0 || payload.length !== byteLength * 2) return null;
  const bytes: number[] = [];
  for (let index = 0; index < payload.length; index += 2) {
    const byte = payload[index] * 37 + payload[index + 1];
    if (byte < 0 || byte > 255) return null;
    bytes.push(byte);
  }
  try {
    return normalizeCasinoTablePayload(JSON.parse(new TextDecoder().decode(new Uint8Array(bytes))));
  } catch {
    return null;
  }
}

function sanitizeManualTableId(tableId: string | undefined): string | undefined {
  const trimmed = tableId?.trim();
  if (!trimmed || trimmed.startsWith(AUTO_TABLE_PREFIX)) return undefined;
  return trimmed;
}

type WindowMode = "classic" | "fibonacci";
type SimulatorDeviceMode = "auto" | "desktop" | "mobile";
type SimulatorAnimationSpeed = "slow" | "fast";

function loadSimulatorDeviceMode(): SimulatorDeviceMode {
  const stored = localStorage.getItem(simulatorDesktopModeKey);
  if (stored === "1") return "desktop";
  if (stored === "0") return "mobile";
  return "auto";
}

function loadSimulatorDesktopAnalysisZoom(): number {
  const stored = Number.parseFloat(localStorage.getItem(simulatorDesktopAnalysisZoomKey) ?? "");
  if (!Number.isFinite(stored)) return 1;
  return Math.min(simulatorDesktopAnalysisZoomMaximum, Math.max(simulatorDesktopAnalysisZoomMinimum, stored));
}
const classicStatScopes: readonly number[] = [8, 13, 21, 40, 60, 100, -1];
const fibonacciStatScopes: readonly number[] = [8, 13, 21, 34, 55, 89, 144, -1];
const classicColRowScopes: readonly number[] = [18, 36, 72, 144, 288, -1];
const fibonacciColRowScopes: readonly number[] = [21, 34, 55, 89, 144, 233, -1];
const fibonacciFrequencyScopes: readonly FrequencyScope[] = [21, 34, 55, 89, 144, 233, 377];
const columnMinimums = [3, 4, 5, 6, 7];
const boardRows: RouletteNumber[][] = [
  [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
  [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
  [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
];
const digitKeyboardKeys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;
const keypadRows: RouletteNumber[][] = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
  [21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
  [31, 32, 33, 34, 35, 36],
];
const simulatorChips = [10, 20, 50, 100, 500, 1000] as const;
type SimulatorBetKind =
  | "straight"
  | "split"
  | "street"
  | "corner"
  | "six"
  | "dozen"
  | "row"
  | "outside"
  | "zero-trio"
  | "first-four";

interface SimulatorBet {
  amount: number;
  id: number;
  key: string;
  kind: SimulatorBetKind;
  label: string;
  numbers: RouletteNumber[];
  payout: number;
}

interface SimulatorBetPlacement {
  actionId?: number;
  amount: number;
  key: string;
}

type SimulatorCallBetId = "tiers" | "zero" | "voisins" | "orphelins";

interface SimulatorCallBetPart {
  kind: SimulatorBetKind;
  label: string;
  numbers: readonly RouletteNumber[];
  payout: number;
  units: number;
}

interface SimulatorCallBetDefinition {
  alias: string;
  id: SimulatorCallBetId;
  label: string;
  numbers: readonly RouletteNumber[];
  parts: readonly SimulatorCallBetPart[];
  unitCount: number;
}

interface SimulatorLog {
  balanceBefore: number;
  balanceAfter: number;
  bets: SimulatorBet[];
  net: number;
  result: RouletteNumber;
  round: number;
  stake: number;
  winReturn: number;
}

interface PersistedSimulatorState {
  balance: number;
  bets: SimulatorBet[];
  betPlacements: SimulatorBetPlacement[];
  lastBets: SimulatorBet[];
  log: SimulatorLog[];
  selectedChip: number;
}

const simulatorDozenBets = [
  { label: "一组 1-12", numbers: rangeRouletteNumbers(1, 12), payout: 2 },
  { label: "二组 13-24", numbers: rangeRouletteNumbers(13, 24), payout: 2 },
  { label: "三组 25-36", numbers: rangeRouletteNumbers(25, 36), payout: 2 },
];
const simulatorRowBets = [
  { label: "1行", numbers: rangeRouletteNumbers(3, 36, 3), payout: 2 },
  { label: "2行", numbers: rangeRouletteNumbers(2, 35, 3), payout: 2 },
  { label: "3行", numbers: rangeRouletteNumbers(1, 34, 3), payout: 2 },
];
const simulatorStreetBets = Array.from({ length: 12 }, (_, index) => {
  const start = (index * 3 + 1) as RouletteNumber;
  return { label: `${start}-${start + 2}`, numbers: rangeRouletteNumbers(start, start + 2), payout: 11 };
});
const simulatorSixBets = Array.from({ length: 11 }, (_, index) => {
  const start = (index * 3 + 1) as RouletteNumber;
  return { label: `${start}-${start + 5}`, numbers: rangeRouletteNumbers(start, start + 5), payout: 5 };
});
const simulatorOutsideBets = [
  { label: "小 1-18", numbers: rangeRouletteNumbers(1, 18), payout: 1 },
  { label: "大 19-36", numbers: rangeRouletteNumbers(19, 36), payout: 1 },
  { label: "单", numbers: rangeRouletteNumbers(1, 36).filter((n) => n % 2 === 1), payout: 1 },
  { label: "双", numbers: rangeRouletteNumbers(1, 36).filter((n) => n % 2 === 0), payout: 1 },
  { label: "红", numbers: rangeRouletteNumbers(1, 36).filter((n) => getNumberColor(n) === "red"), payout: 1 },
  { label: "黑", numbers: rangeRouletteNumbers(1, 36).filter((n) => getNumberColor(n) === "black"), payout: 1 },
];
const simulatorZeroTrioBets = [
  { label: "0-1-2", numbers: [0, 1, 2] as RouletteNumber[], payout: 11 },
  { label: "0-2-3", numbers: [0, 2, 3] as RouletteNumber[], payout: 11 },
];
const simulatorFirstFourBet = { label: "0-1-2-3", numbers: [0, 1, 2, 3] as RouletteNumber[], payout: 8 };
const simulatorZeroThreeSplitBet = { label: "0/3", numbers: [0, 3] as RouletteNumber[], payout: 17 };
const simulatorCallBetDefinitions: readonly SimulatorCallBetDefinition[] = [
  {
    alias: "Serie 5/8",
    id: "tiers",
    label: "58区",
    numbers: [5, 8, 10, 11, 13, 16, 23, 24, 27, 30, 33, 36],
    parts: [
      { kind: "split", label: "58区 5/8", numbers: [5, 8], payout: 17, units: 1 },
      { kind: "split", label: "58区 10/11", numbers: [10, 11], payout: 17, units: 1 },
      { kind: "split", label: "58区 13/16", numbers: [13, 16], payout: 17, units: 1 },
      { kind: "split", label: "58区 23/24", numbers: [23, 24], payout: 17, units: 1 },
      { kind: "split", label: "58区 27/30", numbers: [27, 30], payout: 17, units: 1 },
      { kind: "split", label: "58区 33/36", numbers: [33, 36], payout: 17, units: 1 },
    ],
    unitCount: 6,
  },
  {
    alias: "Jeu Zero",
    id: "zero",
    label: "小零区",
    numbers: [0, 3, 12, 15, 26, 32, 35],
    parts: [
      { kind: "split", label: "小零区 0/3", numbers: [0, 3], payout: 17, units: 1 },
      { kind: "split", label: "小零区 12/15", numbers: [12, 15], payout: 17, units: 1 },
      { kind: "straight", label: "小零区 26", numbers: [26], payout: 35, units: 1 },
      { kind: "split", label: "小零区 32/35", numbers: [32, 35], payout: 17, units: 1 },
    ],
    unitCount: 4,
  },
  {
    alias: "Voisins",
    id: "voisins",
    label: "大零区",
    numbers: [0, 2, 3, 4, 7, 12, 15, 18, 19, 21, 22, 25, 26, 28, 29, 32, 35],
    parts: [
      { kind: "split", label: "大零区 4/7", numbers: [4, 7], payout: 17, units: 1 },
      { kind: "split", label: "大零区 12/15", numbers: [12, 15], payout: 17, units: 1 },
      { kind: "split", label: "大零区 18/21", numbers: [18, 21], payout: 17, units: 1 },
      { kind: "split", label: "大零区 19/22", numbers: [19, 22], payout: 17, units: 1 },
      { kind: "split", label: "大零区 32/35", numbers: [32, 35], payout: 17, units: 1 },
      { kind: "zero-trio", label: "大零区 0/2/3", numbers: [0, 2, 3], payout: 11, units: 2 },
      { kind: "corner", label: "大零区 25/26/28/29", numbers: [25, 26, 28, 29], payout: 8, units: 2 },
    ],
    unitCount: 9,
  },
  {
    alias: "Orphelins",
    id: "orphelins",
    label: "其它区",
    numbers: [1, 6, 9, 14, 17, 20, 31, 34],
    parts: [
      { kind: "straight", label: "其它区 1", numbers: [1], payout: 35, units: 1 },
      { kind: "split", label: "其它区 6/9", numbers: [6, 9], payout: 17, units: 1 },
      { kind: "split", label: "其它区 14/17", numbers: [14, 17], payout: 17, units: 1 },
      { kind: "split", label: "其它区 17/20", numbers: [17, 20], payout: 17, units: 1 },
      { kind: "split", label: "其它区 31/34", numbers: [31, 34], payout: 17, units: 1 },
    ],
    unitCount: 5,
  },
];
const simulatorEuropeanWheelOrder: readonly RouletteNumber[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];
const simulatorRacetrackGeometry = {
  centerY: 330,
  height: 660,
  leftCenter: 320,
  numberBandWidth: 72,
  radius: 234,
  rightCenter: 1080,
  sectorBandGap: 8,
  sectorBandWidth: 42,
  smallZeroBandWidth: 33,
  width: 1400,
} as const;
// Keep neighbour-five preview and betting available for a later racetrack mode.
const simulatorRacetrackNumberInteractionEnabled = false;

interface SimulatorRacetrackSectorSegment {
  betId: SimulatorCallBetId;
  endCell: number;
  label: string;
  labelCell: number;
  lane: "main" | "overlap";
  segmentId: string;
  startCell: number;
}

const simulatorRacetrackSectorSegments: readonly SimulatorRacetrackSectorSegment[] = [
  { betId: "voisins", endCell: 44.5, label: "大零区", labelCell: 30.5, lane: "main", segmentId: "voisins", startCell: 27.5 },
  { betId: "tiers", endCell: 22.5, label: "58区", labelCell: 12.5, lane: "main", segmentId: "tiers", startCell: 10.5 },
  { betId: "orphelins", endCell: 10.5, label: "其它区", labelCell: 9, lane: "main", segmentId: "orphelins-a", startCell: 7.5 },
  { betId: "orphelins", endCell: 27.5, label: "其它区", labelCell: 25, lane: "main", segmentId: "orphelins-b", startCell: 22.5 },
  { betId: "zero", endCell: 39.5, label: "小零区", labelCell: 36, lane: "overlap", segmentId: "zero", startCell: 32.5 },
];
const simulatorHorizontalSplitBets = boardRows.flatMap((row, rowIndex) =>
  row.slice(0, -1).map((value, colIndex) => {
    const next = row[colIndex + 1];
    return {
      label: `${value}/${next}`,
      left: ((colIndex + 1) / 12) * 100,
      numbers: [value, next] as RouletteNumber[],
      payout: 17,
      top: ((rowIndex + 0.5) / 3) * 100,
    };
  }),
);
const simulatorVerticalSplitBets = boardRows.slice(0, -1).flatMap((row, rowIndex) =>
  row.map((value, colIndex) => {
    const next = boardRows[rowIndex + 1][colIndex];
    return {
      label: `${value}/${next}`,
      left: ((colIndex + 0.5) / 12) * 100,
      numbers: [value, next] as RouletteNumber[],
      payout: 17,
      top: ((rowIndex + 1) / 3) * 100,
    };
  }),
);
const simulatorCornerBets = [0, 1].flatMap((rowIndex) =>
  Array.from({ length: 11 }, (_, colIndex) => {
    const numbers = [
      boardRows[rowIndex][colIndex],
      boardRows[rowIndex][colIndex + 1],
      boardRows[rowIndex + 1][colIndex],
      boardRows[rowIndex + 1][colIndex + 1],
    ] as RouletteNumber[];
    return {
      label: simulatorNumbersLabel(numbers),
      left: ((colIndex + 1) / 12) * 100,
      numbers,
      payout: 8,
      top: ((rowIndex + 1) / 3) * 100,
    };
  }),
);

type DialogName = "connect" | "import" | "save" | null;
type KeyboardMode = "keypad" | "board" | "digits";
type DataTab = "local" | "shared" | "transfer";
type TableTransferSession = TransferSession & { tables: CasinoTable[] };
type FrequencyDistanceTab = "frequency" | "distance";
type StateDetailTab = "current" | "condition";
type DataSortField = "name" | "count" | "time" | "sharedUploader" | "table";
type SortDirection = "asc" | "desc";
type ColRowTab = "detail" | "chart" | "summary" | "compare";
type RefineTab = "compare" | "detail";
type OtherTab = "longs" | "numbers" | "rounds";
type OtherRoundTab = "bet" | "summary";

interface HotCalibrationBreakdownRow {
  action: HotTableCalibrationAction;
  stats: HotNumberRoi;
}

interface HotRecent10Benchmark {
  rows: HotCalibrationBreakdownRow[];
  sessionCount: number;
  bettingSpins: number;
  calculatedAt: string;
  requirePaperHitAfterRoiStart: boolean;
}

interface Quality124BenchmarkRow {
  tier: Quality124Tier;
  stats: Quality124Roi;
}

interface Quality124SavedBenchmark {
  rows: Quality124BenchmarkRow[];
  total: Quality124Roi;
  sessionCount: number;
  bettingSpins: number;
  calculatedAt: string;
}

interface ChaseSixSavedBenchmark {
  rows: ChaseSixBenchmarkRow[];
  sessionCount: number;
  bettingSpins: number;
  calculatedAt: string;
}

interface WaveRhythmPoint {
  round: number;
  gapCount: number;
  q1: number | null;
  median: number | null;
  q3: number | null;
}

interface WaveRhythmSeries {
  label: string;
  points: WaveRhythmPoint[];
  hasData: boolean;
}

interface WaveTrendPoint {
  round: number;
  trend: number | null;
  weak: boolean;
}

interface WaveTrendSeries {
  label: string;
  points: WaveTrendPoint[];
  hasData: boolean;
}

interface WaveConcentrationSeries {
  label: string;
  points: WaveTrendPoint[];
  hasData: boolean;
}

interface CurrentStateRow {
  distance: number;
  distancePercentile: number | null;
  frequencyDelta: number | null;
  iqr: number | null;
  key: number;
  label: string;
  longFrequency: number | null;
  score: number;
  shortFrequency: number | null;
  status: string;
  trend: number | null;
  weak: boolean;
}

interface ConditionalStateHorizon {
  bets: number;
  hits: number;
  horizon: number;
  roi: number | null;
}

interface ConditionalStateRow {
  conditionKey: string;
  conditionLabel: string;
  horizons: ConditionalStateHorizon[];
  key: number;
  label: string;
  sampleCount: number;
}

interface StateMatchSnapshot extends ConditionalStateRow {
  lockedAt: number;
}

type HotBenchmarkTab = "current" | "history" | "recent10";
type Quality124BenchmarkTab = "current" | "history" | "recent10";
type ChaseSixBenchmarkTab = "current" | "history" | "recent10";

const waveRoundWindowOptions = [21, 34, 55, 89, 144] as const;
const defaultWaveRoundWindow = 34;
const waveDensityBandwidth = 0.9;
const waveDensityStep = 0.05;
const waveTrendFastPoints = 5;
const waveTrendSlowPoints = 18;
const stateRowKeys = [0, 1, 2, 4, 5, 6] as const;
const stateConditionalHorizons = [1, 2, 3, 5] as const;
const hotCalibrationActionOrder: HotTableCalibrationAction[] = ["enhance", "baseline", "observe", "hint", "block"];
const chaseSixLocalHistoryBenchmarkKey = "londoner.chaseSixLocalHistoryBenchmark";
const chaseSixRecent10BenchmarkKey = "londoner.chaseSixRecent10Benchmark";
const chaseSixHistoryDataBenchmarkArchiveKey = "londoner.chaseSixHistoryDataBenchmarkArchive";
const quality124LocalHistoryBenchmarkKey = "londoner.quality124LocalHistoryBenchmark";
const quality124Recent10BenchmarkKey = "londoner.quality124Recent10Benchmark";
const quality124HistoryDataBenchmarkArchiveKey = "londoner.quality124HistoryDataBenchmarkArchive";
const hotAlgorithmCacheVersion = "rawSafeOrCool7Switch50BaseSampleGateTierLinked";
const hotLocalHistoryBenchmarkKey = `londoner.hotLocalHistoryBenchmark.${hotAlgorithmCacheVersion}`;
const hotRecent10BenchmarkKey = `londoner.hotRecent10Benchmark.${hotAlgorithmCacheVersion}`;
const hotHistoryDataBenchmarkArchiveKey = `londoner.hotHistoryDataBenchmarkArchive.${hotAlgorithmCacheVersion}`;
const hotRequirePaperHitKey = "londoner.hotRequirePaperHit";
const hotLocalHistoryStartTime = Date.parse("2021-01-01T00:00:00.000+08:00");
const disabledRoi = { signals: 0, bet: 0, win: 0, hits: 0, roi: 0 };
const emptyColRowStats = {
  rawDistances: Array.from({ length: 8 }, () => [] as number[]),
  rows: [] as ColRowWave[],
};

function normalizeWaveRoundWindow(value: number) {
  return waveRoundWindowOptions.includes(value as (typeof waveRoundWindowOptions)[number])
    ? value
    : defaultWaveRoundWindow;
}

function densityQuantile(values: readonly number[], percentile: number) {
  if (values.length === 0) return 0;

  const min = Math.max(0, Math.min(...values) - waveDensityBandwidth);
  const max = Math.max(...values) + waveDensityBandwidth;
  let totalDensity = 0;
  const samples: Array<{ y: number; density: number }> = [];

  for (let y = min; y <= max + 1e-9; y += waveDensityStep) {
    let density = 0;
    for (const value of values) {
      const distance = Math.abs(y - value) / waveDensityBandwidth;
      if (distance < 1) density += 1 - distance;
    }
    samples.push({ y, density });
    totalDensity += density;
  }

  if (totalDensity <= 0) return values[Math.floor((values.length - 1) * percentile)] ?? 0;

  const target = totalDensity * percentile;
  let cumulative = 0;
  for (const sample of samples) {
    cumulative += sample.density;
    if (cumulative >= target) return sample.y;
  }
  return max;
}

function computeRoundWindowWavePoint(windowNumbers: readonly RouletteNumber[], ci: number) {
  const rawGaps = extractGaps(windowNumbers, ci);
  if (rawGaps.length === 0) return null;

  const sorted = [...rawGaps].sort((a, b) => a - b);
  const q1 = densityQuantile(sorted, 0.25);
  const median = densityQuantile(sorted, 0.5);
  const q3 = densityQuantile(sorted, 0.75);

  if (rawGaps.length < 3) {
    return {
      gapCount: rawGaps.length,
      median,
      q1,
      q3,
    };
  }

  const iqr = q3 - q1;
  const upper = q3 + 1.5 * iqr;
  const clean = rawGaps.filter((gap) => gap <= upper);
  if (clean.length < 3) {
    return {
      gapCount: rawGaps.length,
      median,
      q1,
      q3,
    };
  }

  const cleanSorted = [...clean].sort((a, b) => a - b);
  return {
    gapCount: rawGaps.length,
    median: densityQuantile(cleanSorted, 0.5),
    q1: densityQuantile(cleanSorted, 0.25),
    q3: densityQuantile(cleanSorted, 0.75),
  };
}

function clampNumber(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function latestSeriesNumber(values: readonly number[] | undefined): number | null {
  if (!values || values.length === 0) return null;
  const value = values[values.length - 1];
  return Number.isFinite(value) ? value : null;
}

function latestWaveTrend(points: readonly WaveTrendPoint[]): WaveTrendPoint | null {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    if (points[index].trend !== null) return points[index];
  }
  return null;
}

function latestWaveRhythm(points: readonly WaveRhythmPoint[]): WaveRhythmPoint | null {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    if (points[index].q1 !== null && points[index].q3 !== null) return points[index];
  }
  return null;
}

function formatNullablePercent(value: number | null, digits = 0) {
  return value === null ? "-" : `${(value * 100).toFixed(digits)}%`;
}

function formatNullableSignedPercent(value: number | null) {
  return value === null ? "-" : `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatNullableNumber(value: number | null, digits = 1) {
  return value === null ? "-" : value.toFixed(digits);
}

function currentStateStatus(score: number) {
  if (score >= 72) return "重点观察";
  if (score >= 62) return "偏强";
  if (score >= 52) return "普通偏热";
  if (score >= 42) return "中性";
  if (score >= 32) return "偏弱";
  return "暂不关注";
}

function rowKeyToBaseIndex(key: number) {
  return key > 3 ? key - 1 : key;
}

function buildStateCondition(row: CurrentStateRow) {
  const distance = row.distancePercentile === null
    ? "距离样本少"
    : row.distancePercentile >= 0.7
      ? "距离偏高"
      : row.distancePercentile <= 0.35
        ? "距离偏低"
        : "距离中位";
  const temperature = row.frequencyDelta !== null && row.frequencyDelta >= 10
    ? "短窗升温"
    : row.frequencyDelta !== null && row.frequencyDelta <= -10
      ? "短窗降温"
      : row.shortFrequency !== null && row.shortFrequency >= 20
        ? "短窗偏热"
        : row.shortFrequency !== null && row.shortFrequency <= -20
          ? "短窗偏冷"
          : "频率平稳";
  const trend = row.trend === null
    ? "节奏样本少"
    : row.trend >= 0.5
      ? "节奏加快"
      : row.trend <= -0.5
        ? "节奏放缓"
        : "节奏平稳";

  return {
    key: `${distance}|${temperature}|${trend}`,
    label: `${distance}/${temperature}/${trend}`,
  };
}

function describeCurrentStateRow(row: CurrentStateRow) {
  const frequencyText = row.shortFrequency === null
    ? "频率样本不足"
    : row.shortFrequency >= 20
      ? "短窗明显偏热"
      : row.shortFrequency >= 5
        ? "短窗略热"
        : row.shortFrequency <= -20
          ? "短窗明显偏冷"
          : row.shortFrequency <= -5
            ? "短窗略冷"
            : "短窗接近均衡";
  const deltaText = row.frequencyDelta === null
    ? ""
    : row.frequencyDelta >= 20
      ? "，而且比长窗明显升温"
      : row.frequencyDelta >= 5
        ? "，比长窗略有升温"
        : row.frequencyDelta <= -20
          ? "，并且比长窗明显转冷"
          : row.frequencyDelta <= -5
            ? "，比长窗略有降温"
            : "，短长变化不大";
  const distanceText = row.distancePercentile === null
    ? `当前距离 ${row.distance}，历史分位不足`
    : row.distancePercentile >= 0.7
      ? `当前距离 ${row.distance}，处在偏高分位`
      : row.distancePercentile <= 0.35
        ? `当前距离 ${row.distance}，距离位置偏低`
        : `当前距离 ${row.distance}，距离位置中等`;
  const trendText = row.trend === null
    ? "节奏趋势样本不足"
    : row.trend >= 0.5
      ? "节奏正在变快"
      : row.trend <= -0.5
        ? "节奏正在变慢"
        : "节奏变化不明显";
  const concentrationText = row.iqr === null
    ? "集中度样本不足"
    : row.iqr <= 2.5
      ? "集中度较好"
      : row.iqr >= 4
        ? "集中度偏散"
        : "集中度普通";
  return {
    label: row.label,
    text: `（${row.status}，${row.score}分）：${frequencyText}${deltaText}；${distanceText}；${trendText}，${concentrationText}。`,
  };
}

function calculateWaveStateForNumbers(numbers: readonly RouletteNumber[], baseIndex: number, roundWindow: number) {
  const visibleRounds = Math.min(numbers.length, Math.max(144, roundWindow * 2));
  const recentNumbers = numbers.slice(-visibleRounds);
  const pointCount = Math.max(0, recentNumbers.length - roundWindow + 1);
  const rhythmPoints: WaveRhythmPoint[] = [];

  for (let pointIndex = 0; pointIndex < pointCount; pointIndex += 1) {
    const end = pointIndex + roundWindow;
    const stats = computeRoundWindowWavePoint(recentNumbers.slice(pointIndex, end), baseIndex);
    rhythmPoints.push({
      round: numbers.length - recentNumbers.length + end,
      gapCount: stats?.gapCount ?? 0,
      median: stats?.median ?? null,
      q1: stats?.q1 ?? null,
      q3: stats?.q3 ?? null,
    });
  }

  const trendPoints = rhythmPoints.map((point, index): WaveTrendPoint => {
    if (point.median === null) return { round: point.round, trend: null, weak: true };

    const recent: WaveRhythmPoint[] = [];
    for (let cursor = index; cursor >= 0 && recent.length < waveTrendSlowPoints; cursor -= 1) {
      const candidate = rhythmPoints[cursor];
      if (candidate.median !== null) recent.unshift(candidate);
    }

    const fast = recent.slice(-waveTrendFastPoints);
    if (fast.length < 3 || recent.length < 8) return { round: point.round, trend: null, weak: true };

    const fastAverage = fast.reduce((sum, item) => sum + (item.median ?? 0), 0) / fast.length;
    const slowAverage = recent.reduce((sum, item) => sum + (item.median ?? 0), 0) / recent.length;
    return {
      round: point.round,
      trend: slowAverage - fastAverage,
      weak: point.gapCount < 3 || fast.some((item) => item.gapCount < 3),
    };
  });

  const rhythmPoint = latestWaveRhythm(rhythmPoints);
  const trendPoint = latestWaveTrend(trendPoints);
  return {
    iqr: rhythmPoint && rhythmPoint.q1 !== null && rhythmPoint.q3 !== null ? rhythmPoint.q3 - rhythmPoint.q1 : null,
    trend: trendPoint?.trend ?? null,
    weak: trendPoint?.weak ?? true,
  };
}

function buildCurrentStateRowsFromNumbers(
  numbers: readonly RouletteNumber[],
  scopes: readonly FrequencyScope[],
): CurrentStateRow[] {
  const colRows = calculateColRowStats(numbers, 144);
  const frequencies = calculateFrequencyStats(numbers, scopes);
  const shortScopeIndex = scopes.reduce((bestIndex, scope, index) => {
    const bestDistance = Math.abs(Number(scopes[bestIndex]) - 34);
    const distance = Math.abs(Number(scope) - 34);
    return distance < bestDistance ? index : bestIndex;
  }, 0);
  const longScopeIndex = scopes.reduce((bestIndex, scope, index) => {
    const bestDistance = Math.abs(Number(scopes[bestIndex]) - 144);
    const distance = Math.abs(Number(scope) - 144);
    return distance < bestDistance ? index : bestIndex;
  }, 0);

  return stateRowKeys.map((key) => {
    const row = colRows.rows.find((item) => item.key === key);
    const rawDistances = (colRows.rawDistances[key] ?? []).map((distance) => Math.max(distance - 1, 0));
    const distance = row?.current ?? 0;
    const distancePercentile = rawDistances.length > 0
      ? rawDistances.filter((item) => item <= distance).length / rawDistances.length
      : null;
    const shortFrequency = latestSeriesNumber(frequencies.frequencies[key]?.[shortScopeIndex]);
    const longFrequency = latestSeriesNumber(frequencies.frequencies[key]?.[longScopeIndex]);
    const frequencyDelta = shortFrequency !== null && longFrequency !== null ? shortFrequency - longFrequency : null;
    const wave = calculateWaveStateForNumbers(numbers, rowKeyToBaseIndex(key), defaultWaveRoundWindow);

    let score = 50;
    if (distancePercentile !== null) score += clampNumber((distancePercentile - 0.5) * 30, -15, 15);
    if (shortFrequency !== null) score += clampNumber(shortFrequency / 4, -12, 12);
    if (frequencyDelta !== null) score += clampNumber(frequencyDelta / 3, -16, 16);
    if (wave.trend !== null) score += clampNumber(wave.trend * 6, -18, 18);
    if (wave.iqr !== null) score += clampNumber((4 - wave.iqr) * 3, -12, 12);
    const roundedScore = Math.round(clampNumber(score, 0, 100));

    return {
      distance,
      distancePercentile,
      frequencyDelta,
      iqr: wave.iqr,
      key,
      label: row?.label ?? frequencyBandLabels[key] ?? "",
      longFrequency,
      score: roundedScore,
      shortFrequency,
      status: currentStateStatus(roundedScore),
      trend: wave.trend,
      weak: wave.weak ?? rawDistances.length < 8,
    };
  });
}

function isColRowHit(value: RouletteNumber, key: number) {
  if (value === 0) return false;
  return getNumberColRows(value).some((hit) => hit === rowKeyToBaseIndex(key));
}

function calculateConditionalStateRows(
  numbers: readonly RouletteNumber[],
  currentRows: readonly CurrentStateRow[],
  scopes: readonly FrequencyScope[],
): ConditionalStateRow[] {
  const currentConditions = new Map(currentRows.map((row) => {
    const condition = buildStateCondition(row);
    return [row.key, { row, condition }];
  }));
  const stats = new Map<number, { samples: number; hits: number[]; bets: number[]; net: number[] }>();
  for (const row of currentRows) {
    stats.set(row.key, {
      samples: 0,
      hits: Array(stateConditionalHorizons.length).fill(0),
      bets: Array(stateConditionalHorizons.length).fill(0),
      net: Array(stateConditionalHorizons.length).fill(0),
    });
  }

  const minPrefix = 72;
  const maxHorizon = Math.max(...stateConditionalHorizons);
  for (let position = minPrefix; position <= numbers.length - maxHorizon; position += 1) {
    const prefix = numbers.slice(0, position);
    const rows = buildCurrentStateRowsFromNumbers(prefix, scopes);
    for (const row of rows) {
      const current = currentConditions.get(row.key);
      const rowStats = stats.get(row.key);
      if (!current || !rowStats) continue;
      if (buildStateCondition(row).key !== current.condition.key) continue;

      rowStats.samples += 1;
      stateConditionalHorizons.forEach((horizon, horizonIndex) => {
        let hitAt = -1;
        for (let offset = 0; offset < horizon && position + offset < numbers.length; offset += 1) {
          if (isColRowHit(numbers[position + offset], row.key)) {
            hitAt = offset;
            break;
          }
        }

        if (hitAt >= 0) {
          rowStats.hits[horizonIndex] += 1;
          rowStats.bets[horizonIndex] += hitAt + 1;
          rowStats.net[horizonIndex] += 2 - hitAt;
        } else {
          const bets = Math.min(horizon, numbers.length - position);
          rowStats.bets[horizonIndex] += bets;
          rowStats.net[horizonIndex] -= bets;
        }
      });
    }
  }

  return currentRows.map((row) => {
    const condition = buildStateCondition(row);
    const rowStats = stats.get(row.key);
    return {
      conditionKey: condition.key,
      conditionLabel: condition.label,
      horizons: stateConditionalHorizons.map((horizon, horizonIndex) => {
        const bets = rowStats?.bets[horizonIndex] ?? 0;
        return {
          bets,
          hits: rowStats?.hits[horizonIndex] ?? 0,
          horizon,
          roi: bets > 0 ? ((rowStats?.net[horizonIndex] ?? 0) / bets) * 100 : null,
        };
      }),
      key: row.key,
      label: row.label,
      sampleCount: rowStats?.samples ?? 0,
    };
  });
}

const emptyFrequencyStats: FrequencyStats = { frequencies: [], nonZeroCount: 0, zScores: [] };
const emptyOtherNumberStats: ReturnType<typeof calculateOtherNumberStats> = { maxDistances: [], rows: [] };
const emptyOtherLongStats: ReturnType<typeof calculateOtherLongStats> = { misses: 0, percentages: [], rounds: [], total: 0, wins: [] };
const emptyNumberZoneData: Record<number, { value: number; isLatest: boolean; prevDistance: number | null }> = {};
const emptyNumberZoneTrends: Record<number, "up" | "down" | null> = {};
const emptyNumberZoneHotCold = { hot: new Set<number>(), cold: new Set<number>() };

function rangeRouletteNumbers(start: number, end: number, step = 1): RouletteNumber[] {
  const values: RouletteNumber[] = [];
  for (let value = start; value <= end; value += step) {
    if (isRouletteNumber(value)) values.push(value);
  }
  return values;
}

function simulatorBetKey(kind: SimulatorBetKind, numbers: readonly RouletteNumber[]): string {
  return `${kind}:${[...numbers].sort((a, b) => a - b).join("-")}`;
}

function simulatorWheelNeighbours(value: RouletteNumber, radius = 2): RouletteNumber[] {
  const center = simulatorEuropeanWheelOrder.indexOf(value);
  if (center < 0) return [value];
  const total = simulatorEuropeanWheelOrder.length;
  return Array.from({ length: radius * 2 + 1 }, (_, offset) => (
    simulatorEuropeanWheelOrder[(center - radius + offset + total) % total]
  ));
}

interface SimulatorStadiumPoint {
  angle: number;
  nx: number;
  ny: number;
  x: number;
  y: number;
}

function simulatorStadiumPoint(fraction: number, radius: number): SimulatorStadiumPoint {
  const { centerY, leftCenter, rightCenter } = simulatorRacetrackGeometry;
  const referenceRadius = simulatorRacetrackGeometry.radius;
  const straight = rightCenter - leftCenter;
  const quarterArc = Math.PI * referenceRadius / 2;
  const halfArc = Math.PI * referenceRadius;
  const perimeter = quarterArc * 2 + halfArc + straight * 2;
  const normalized = ((fraction % 1) + 1) % 1;
  let distance = normalized * perimeter;
  let nx: number;
  let ny: number;
  let tx: number;
  let ty: number;
  let x: number;
  let y: number;

  if (distance < quarterArc) {
    const angle = Math.PI + distance / referenceRadius;
    nx = Math.cos(angle);
    ny = Math.sin(angle);
    tx = -Math.sin(angle);
    ty = Math.cos(angle);
    x = leftCenter + nx * radius;
    y = centerY + ny * radius;
  } else if ((distance -= quarterArc) < straight) {
    nx = 0;
    ny = -1;
    tx = 1;
    ty = 0;
    x = leftCenter + distance;
    y = centerY - radius;
  } else if ((distance -= straight) < halfArc) {
    const angle = -Math.PI / 2 + distance / referenceRadius;
    nx = Math.cos(angle);
    ny = Math.sin(angle);
    tx = -Math.sin(angle);
    ty = Math.cos(angle);
    x = rightCenter + nx * radius;
    y = centerY + ny * radius;
  } else if ((distance -= halfArc) < straight) {
    nx = 0;
    ny = 1;
    tx = -1;
    ty = 0;
    x = rightCenter - distance;
    y = centerY + radius;
  } else {
    distance -= straight;
    const angle = Math.PI / 2 + distance / referenceRadius;
    nx = Math.cos(angle);
    ny = Math.sin(angle);
    tx = -Math.sin(angle);
    ty = Math.cos(angle);
    x = leftCenter + nx * radius;
    y = centerY + ny * radius;
  }

  let angle = Math.atan2(ty, tx) * 180 / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle < -90) angle += 180;
  return { angle, nx, ny, x, y };
}

function simulatorStadiumBandPath(
  startFraction: number,
  endFraction: number,
  radius: number,
  width: number,
): string {
  const span = endFraction - startFraction;
  const samples = Math.max(8, Math.ceil(Math.abs(span) * simulatorEuropeanWheelOrder.length * 5));
  const outer: Array<{ x: number; y: number }> = [];
  const inner: Array<{ x: number; y: number }> = [];

  for (let index = 0; index <= samples; index += 1) {
    const fraction = startFraction + span * index / samples;
    const point = simulatorStadiumPoint(fraction, radius);
    outer.push({ x: point.x + point.nx * width / 2, y: point.y + point.ny * width / 2 });
    inner.push({ x: point.x - point.nx * width / 2, y: point.y - point.ny * width / 2 });
  }

  const points = [...outer, ...inner.reverse()];
  return `${points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ")} Z`;
}

function simulatorNumbersLabel(numbers: readonly RouletteNumber[]): string {
  return [...numbers].sort((a, b) => a - b).join("/");
}

function simulatorEncodeNumbers(numbers: readonly RouletteNumber[]): string {
  return numbers.join(",");
}

function simulatorDecodeNumbers(value: string | undefined): RouletteNumber[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => Number.parseInt(item, 10))
    .filter(isRouletteNumber);
}

function isSimulatorBetKind(value: unknown): value is SimulatorBetKind {
  return value === "straight"
    || value === "split"
    || value === "corner"
    || value === "street"
    || value === "six"
    || value === "dozen"
    || value === "row"
    || value === "outside"
    || value === "zero-trio"
    || value === "first-four";
}

function normalizeSimulatorBet(value: unknown): SimulatorBet | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const amount = typeof item.amount === "number" && Number.isFinite(item.amount) ? item.amount : null;
  const id = typeof item.id === "number" && Number.isFinite(item.id) ? item.id : null;
  const key = typeof item.key === "string" ? item.key : "";
  const kind = isSimulatorBetKind(item.kind) ? item.kind : null;
  const label = typeof item.label === "string" ? item.label : "";
  const numbers = Array.isArray(item.numbers) ? item.numbers.filter(isRouletteNumber) : [];
  const payout = typeof item.payout === "number" && Number.isFinite(item.payout) ? item.payout : null;
  if (amount === null || id === null || !key || kind === null || !label || numbers.length === 0 || payout === null) return null;
  return { amount, id, key, kind, label, numbers, payout };
}

function normalizeSimulatorBetPlacement(value: unknown): SimulatorBetPlacement | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const actionId = typeof item.actionId === "number" && Number.isFinite(item.actionId) ? item.actionId : undefined;
  const amount = typeof item.amount === "number" && Number.isFinite(item.amount) ? item.amount : null;
  const key = typeof item.key === "string" ? item.key : "";
  return amount !== null && key ? { actionId, amount, key } : null;
}

function normalizeSimulatorLog(value: unknown): SimulatorLog | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const balanceBefore = typeof item.balanceBefore === "number" && Number.isFinite(item.balanceBefore) ? item.balanceBefore : null;
  const balanceAfter = typeof item.balanceAfter === "number" && Number.isFinite(item.balanceAfter) ? item.balanceAfter : null;
  const net = typeof item.net === "number" && Number.isFinite(item.net) ? item.net : null;
  const result = typeof item.result === "number" && isRouletteNumber(item.result) ? item.result : null;
  const round = typeof item.round === "number" && Number.isFinite(item.round) ? item.round : null;
  const stake = typeof item.stake === "number" && Number.isFinite(item.stake) ? item.stake : null;
  const winReturn = typeof item.winReturn === "number" && Number.isFinite(item.winReturn) ? item.winReturn : null;
  if (balanceBefore === null || balanceAfter === null || net === null || result === null || round === null || stake === null || winReturn === null) return null;
  const bets = Array.isArray(item.bets)
    ? item.bets.map(normalizeSimulatorBet).filter((bet): bet is SimulatorBet => bet !== null)
    : [];
  return { balanceBefore, balanceAfter, bets, net, result, round, stake, winReturn };
}

function loadSimulatorAnimationSpeed(): SimulatorAnimationSpeed {
  return localStorage.getItem(simulatorAnimationSpeedKey) === "fast" ? "fast" : "slow";
}

function replaceSimulatorLogRound(items: readonly SimulatorLog[], next: SimulatorLog): SimulatorLog[] {
  const previous = items.find((item) => item.round === next.round);
  const balanceDelta = previous ? next.balanceAfter - previous.balanceAfter : 0;
  return [
    next,
    ...items
      .filter((item) => item.round !== next.round)
      .map((item) => (
        balanceDelta !== 0 && item.round > next.round
          ? {
              ...item,
              balanceAfter: item.balanceAfter + balanceDelta,
              balanceBefore: item.balanceBefore + balanceDelta,
            }
          : item
      )),
  ].sort((left, right) => right.round - left.round);
}

function loadSimulatorState(): PersistedSimulatorState {
  const fallback: PersistedSimulatorState = { balance: 0, bets: [], betPlacements: [], lastBets: [], log: [], selectedChip: 100 };
  const raw = localStorage.getItem(simulatorStateKey);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const balance = typeof parsed.balance === "number" && Number.isFinite(parsed.balance) ? parsed.balance : fallback.balance;
    const selectedChip = typeof parsed.selectedChip === "number" && (simulatorChips as readonly number[]).includes(parsed.selectedChip) ? parsed.selectedChip : fallback.selectedChip;
    const bets = Array.isArray(parsed.bets) ? parsed.bets.map(normalizeSimulatorBet).filter((item): item is SimulatorBet => item !== null) : [];
    const betPlacements = Array.isArray(parsed.betPlacements)
      ? parsed.betPlacements.map(normalizeSimulatorBetPlacement).filter((item): item is SimulatorBetPlacement => item !== null)
      : [];
    const lastBets = Array.isArray(parsed.lastBets) ? parsed.lastBets.map(normalizeSimulatorBet).filter((item): item is SimulatorBet => item !== null) : [];
    const normalizedLog = Array.isArray(parsed.log)
      ? parsed.log.map(normalizeSimulatorLog).filter((item): item is SimulatorLog => item !== null)
      : [];
    const logByRound = new Map<number, SimulatorLog>();
    for (const item of normalizedLog.sort((left, right) => right.round - left.round)) {
      if (!logByRound.has(item.round)) logByRound.set(item.round, item);
    }
    const log = Array.from(logByRound.values());
    return { balance, bets, betPlacements, lastBets, log, selectedChip };
  } catch {
    return fallback;
  }
}

function loadCurrentRedoNumbers(): RouletteNumber[] {
  const raw = localStorage.getItem(currentRedoNumbersKey);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isRouletteNumber) : [];
  } catch {
    return [];
  }
}

function loadRequireHotPaperHit(): boolean {
  return localStorage.getItem(hotRequirePaperHitKey) === "1";
}

function normalizeHotRecent10Benchmark(
  value: unknown,
  expectedRequirePaperHitAfterRoiStart?: boolean,
): HotRecent10Benchmark | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const sessionCount = typeof item.sessionCount === "number" && Number.isFinite(item.sessionCount) ? item.sessionCount : null;
  const bettingSpins = typeof item.bettingSpins === "number" && Number.isFinite(item.bettingSpins) ? item.bettingSpins : null;
  const calculatedAt = typeof item.calculatedAt === "string" ? item.calculatedAt : "";
  const requirePaperHitAfterRoiStart = typeof item.requirePaperHitAfterRoiStart === "boolean"
    ? item.requirePaperHitAfterRoiStart
    : false;
  if (sessionCount === null || bettingSpins === null || !calculatedAt || !Array.isArray(item.rows)) return null;
  if (
    typeof expectedRequirePaperHitAfterRoiStart === "boolean"
    && requirePaperHitAfterRoiStart !== expectedRequirePaperHitAfterRoiStart
  ) {
    return null;
  }

  const statsByAction = new Map<HotTableCalibrationAction, HotNumberRoi>();
  for (const row of item.rows) {
    if (!row || typeof row !== "object") continue;
    const source = row as Record<string, unknown>;
    const action = source.action;
    const stats = source.stats;
    if (!hotCalibrationActionOrder.includes(action as HotTableCalibrationAction) || !stats || typeof stats !== "object") continue;
    const sourceStats = stats as Record<string, unknown>;
    const signals = typeof sourceStats.signals === "number" && Number.isFinite(sourceStats.signals) ? sourceStats.signals : null;
    const bet = typeof sourceStats.bet === "number" && Number.isFinite(sourceStats.bet) ? sourceStats.bet : null;
    const win = typeof sourceStats.win === "number" && Number.isFinite(sourceStats.win) ? sourceStats.win : null;
    const hits = typeof sourceStats.hits === "number" && Number.isFinite(sourceStats.hits) ? sourceStats.hits : null;
    const roi = typeof sourceStats.roi === "number" && Number.isFinite(sourceStats.roi) ? sourceStats.roi : null;
    if (signals === null || bet === null || win === null || hits === null || roi === null) continue;
    statsByAction.set(action as HotTableCalibrationAction, { signals, bet, win, hits, roi });
  }

  return {
    rows: hotCalibrationActionOrder.map((action) => ({ action, stats: statsByAction.get(action) ?? emptyHotRoi() })),
    sessionCount,
    bettingSpins,
    calculatedAt,
    requirePaperHitAfterRoiStart,
  };
}

function loadHotBenchmark(key: string, expectedRequirePaperHitAfterRoiStart = loadRequireHotPaperHit()): HotRecent10Benchmark | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return normalizeHotRecent10Benchmark(JSON.parse(raw), expectedRequirePaperHitAfterRoiStart);
  } catch {
    return null;
  }
}

function loadHotRecent10Benchmark(expectedRequirePaperHitAfterRoiStart = loadRequireHotPaperHit()): HotRecent10Benchmark | null {
  return loadHotBenchmark(hotRecent10BenchmarkKey, expectedRequirePaperHitAfterRoiStart);
}

function loadHotLocalHistoryBenchmark(expectedRequirePaperHitAfterRoiStart = loadRequireHotPaperHit()): HotRecent10Benchmark | null {
  return loadHotBenchmark(hotLocalHistoryBenchmarkKey, expectedRequirePaperHitAfterRoiStart);
}

function hotHistoryDataArchiveBenchmark(): HotRecent10Benchmark {
  return {
    rows: HOT_HISTORY_BENCHMARK.rows.map((row) => ({
      action: row.action,
      stats: {
        signals: row.signals,
        bet: row.bet,
        win: row.win,
        hits: row.hits,
        roi: row.roi,
      },
    })),
    sessionCount: HOT_HISTORY_BENCHMARK.sessions,
    bettingSpins: HOT_HISTORY_BENCHMARK.bettingSpins,
    calculatedAt: "2026-06-29T00:00:00.000+08:00",
    requirePaperHitAfterRoiStart: false,
  };
}

function normalizeQuality124Roi(value: unknown): Quality124Roi | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const signals = typeof item.signals === "number" && Number.isFinite(item.signals) ? item.signals : null;
  const bet = typeof item.bet === "number" && Number.isFinite(item.bet) ? item.bet : null;
  const win = typeof item.win === "number" && Number.isFinite(item.win) ? item.win : null;
  const hits = typeof item.hits === "number" && Number.isFinite(item.hits) ? item.hits : null;
  const roi = typeof item.roi === "number" && Number.isFinite(item.roi) ? item.roi : null;
  return signals === null || bet === null || win === null || hits === null || roi === null
    ? null
    : { signals, bet, win, hits, roi };
}

function normalizeQuality124SavedBenchmark(value: unknown): Quality124SavedBenchmark | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const sessionCount = typeof item.sessionCount === "number" && Number.isFinite(item.sessionCount) ? item.sessionCount : null;
  const bettingSpins = typeof item.bettingSpins === "number" && Number.isFinite(item.bettingSpins) ? item.bettingSpins : null;
  const calculatedAt = typeof item.calculatedAt === "string" ? item.calculatedAt : "";
  const total = normalizeQuality124Roi(item.total);
  if (sessionCount === null || bettingSpins === null || !calculatedAt || !total || !Array.isArray(item.rows)) return null;

  const statsByTier = new Map<Quality124Tier, Quality124Roi>();
  for (const row of item.rows) {
    if (!row || typeof row !== "object") continue;
    const source = row as Record<string, unknown>;
    const tier = source.tier;
    const stats = normalizeQuality124Roi(source.stats);
    if (!QUALITY_124_TIER_ORDER.includes(tier as Quality124Tier) || !stats) continue;
    statsByTier.set(tier as Quality124Tier, stats);
  }

  return {
    rows: QUALITY_124_TIER_ORDER.map((tier) => ({ tier, stats: statsByTier.get(tier) ?? emptyQuality124Roi() })),
    total,
    sessionCount,
    bettingSpins,
    calculatedAt,
  };
}

function loadQuality124Benchmark(key: string): Quality124SavedBenchmark | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return normalizeQuality124SavedBenchmark(JSON.parse(raw));
  } catch {
    return null;
  }
}

function quality124HistoryDataArchiveBenchmark(): Quality124SavedBenchmark {
  return {
    rows: QUALITY_124_HISTORY_BENCHMARK.rows.map((row) => ({
      tier: row.tier,
      stats: {
        signals: row.signals,
        bet: row.bet,
        win: row.win,
        hits: row.hits,
        roi: row.roi,
      },
    })),
    total: { ...QUALITY_124_HISTORY_BENCHMARK.total },
    sessionCount: QUALITY_124_HISTORY_BENCHMARK.sessions,
    bettingSpins: QUALITY_124_HISTORY_BENCHMARK.bettingSpins,
    calculatedAt: "2026-06-24T00:00:00.000+08:00",
  };
}

const chaseSixBenchmarkRowIds: ChaseSixBenchmarkRowId[] = ["total", "group1", "group2", "group3", "strong", "waveStrong", "waveFiltered"];
const chaseSixVisibleBenchmarkRowIds: ChaseSixBenchmarkRowId[] = ["total", "strong", "waveStrong"];

function emptyChaseSixBenchmarkRow(id: ChaseSixBenchmarkRowId): ChaseSixBenchmarkRow {
  const source = CHASE6_HISTORY_BENCHMARK.rows.find((row) => row.id === id);
  return { id, label: source?.label ?? id, signals: 0, bet: 0, win: 0, hits: 0, roi: 0 };
}

function chaseSixDisplayLabel(row: Pick<ChaseSixBenchmarkRow, "id" | "label">): string {
  if (row.id === "strong") return "强(包括波浪强)";
  if (row.id === "waveStrong") return "波浪强";
  return row.label;
}

function normalizeChaseSixFilter(value: string | null): string {
  if (value === "TOP2" || value === "强信号") return "强";
  if (value === "TOP1") return "波浪强";
  if (value === "全部" || value === "强" || value === "波浪强" || value === "全关") return value;
  return "全部";
}

function normalizeChaseSixBenchmarkRow(value: unknown): ChaseSixBenchmarkRow | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const id = item.id;
  if (!chaseSixBenchmarkRowIds.includes(id as ChaseSixBenchmarkRowId)) return null;
  const signals = typeof item.signals === "number" && Number.isFinite(item.signals) ? item.signals : null;
  const bet = typeof item.bet === "number" && Number.isFinite(item.bet) ? item.bet : null;
  const win = typeof item.win === "number" && Number.isFinite(item.win) ? item.win : null;
  const hits = typeof item.hits === "number" && Number.isFinite(item.hits) ? item.hits : null;
  const roi = typeof item.roi === "number" && Number.isFinite(item.roi) ? item.roi : null;
  if (signals === null || bet === null || win === null || hits === null || roi === null) return null;
  return {
    id: id as ChaseSixBenchmarkRowId,
    label: typeof item.label === "string" ? item.label : emptyChaseSixBenchmarkRow(id as ChaseSixBenchmarkRowId).label,
    signals,
    bet,
    win,
    hits,
    roi,
  };
}

function normalizeChaseSixSavedBenchmark(value: unknown): ChaseSixSavedBenchmark | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const sessionCount = typeof item.sessionCount === "number" && Number.isFinite(item.sessionCount) ? item.sessionCount : null;
  const bettingSpins = typeof item.bettingSpins === "number" && Number.isFinite(item.bettingSpins) ? item.bettingSpins : null;
  const calculatedAt = typeof item.calculatedAt === "string" ? item.calculatedAt : "";
  if (sessionCount === null || bettingSpins === null || !calculatedAt || !Array.isArray(item.rows)) return null;
  const rowsById = new Map<ChaseSixBenchmarkRowId, ChaseSixBenchmarkRow>();
  for (const row of item.rows) {
    const parsed = normalizeChaseSixBenchmarkRow(row);
    if (parsed) rowsById.set(parsed.id, parsed);
  }
  return {
    rows: chaseSixBenchmarkRowIds.map((id) => rowsById.get(id) ?? emptyChaseSixBenchmarkRow(id)),
    sessionCount,
    bettingSpins,
    calculatedAt,
  };
}

function loadChaseSixBenchmark(key: string): ChaseSixSavedBenchmark | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return normalizeChaseSixSavedBenchmark(JSON.parse(raw));
  } catch {
    return null;
  }
}

function chaseSixHistoryDataArchiveBenchmark(): ChaseSixSavedBenchmark {
  return {
    rows: CHASE6_HISTORY_BENCHMARK.rows.map((row) => ({
      id: row.id,
      label: row.label,
      signals: row.signals,
      bet: row.bet,
      win: row.win,
      hits: row.hits,
      roi: row.roi,
    })),
    sessionCount: CHASE6_HISTORY_BENCHMARK.sessions,
    bettingSpins: CHASE6_HISTORY_BENCHMARK.bettingSpins,
    calculatedAt: "2026-06-24T00:00:00.000+08:00",
  };
}

function loadQuality124TierVisibility(): Record<Quality124Tier, boolean> {
  const fallback = Object.fromEntries(QUALITY_124_TIER_ORDER.map((tier) => [tier, true])) as Record<Quality124Tier, boolean>;
  const raw = localStorage.getItem("londoner.quality124TierVisibility");
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(QUALITY_124_TIER_ORDER.map((tier) => [tier, parsed[tier] !== false])) as Record<Quality124Tier, boolean>;
  } catch {
    return fallback;
  }
}

function normalizeRepeatTier(value: string | null): RepeatTier {
  if (value === REPEAT_TIER_CORE || value === "精选信号") return REPEAT_TIER_CORE;
  if (value === REPEAT_TIER_AGGRESSIVE || value === "全部信号") return REPEAT_TIER_AGGRESSIVE;
  return REPEAT_TIER_AGGRESSIVE;
}
type RefineSortField = "name" | "succeeded" | "failureRate";

interface NoticeDialog {
  message: string;
  title: string;
}

interface ConfirmDialog extends NoticeDialog {
  appearance?: "simulator-game";
  confirmFirst?: boolean;
  confirmText?: string;
  onConfirm: () => Promise<void> | void;
  cancelText?: string;
  onCancel?: () => Promise<void> | void;
}

interface PromptDialog {
  confirmText?: string;
  defaultValue: string;
  message: string;
  onConfirm: (value: string) => Promise<void> | void;
  title: string;
}

interface SessionMergeDialog {
  conflictChoice: NumberMergeConflictChoice;
  issueChoices: NumberMergeConflictChoice[];
  left: SavedSession;
  result: NumberMergeV2Result;
  right: SavedSession;
  targetId: string;
}

interface ConnectIncomingData {
  label: string;
  numbers: RouletteNumber[];
}

interface ConnectDialog {
  conflictChoice: NumberMergeConflictChoice;
  incoming: ConnectIncomingData;
  issueChoices: NumberMergeConflictChoice[];
  result: NumberMergeV2Result;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to the legacy selection command below.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  textarea.style.fontSize = "16px";

  const selection = document.getSelection();
  const selectedRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  document.body.removeChild(textarea);
  if (selection && selectedRange) {
    selection.removeAllRanges();
    selection.addRange(selectedRange);
  }

  return copied;
}

const savedLoginKey = "londoner.sharedLogin";
const emergencyUsers = new Set(["ww", "wzs", "sxr", "ybh"]);
type SharedCredentials = { u: string; p: string };
type SharedLogin = { mode: "online"; credentials: SharedCredentials } | { mode: "emergency"; username: string };

function readSavedSharedCredentials(): SharedCredentials | null {
  try {
    const value = JSON.parse(localStorage.getItem(savedLoginKey) ?? "null");
    return typeof value?.u === "string" && value.u.trim() && typeof value.p === "string" && value.p
      ? { u: value.u.trim(), p: value.p } : null;
  } catch {
    return null;
  }
}

function saveSharedCredentials(credentials?: SharedCredentials) {
  try {
    if (credentials) localStorage.setItem(savedLoginKey, JSON.stringify(credentials));
    else localStorage.removeItem(savedLoginKey);
  } catch {
    // Login still works when the browser disables persistent storage.
  }
}
const onlySupportedKeyboardMode: KeyboardMode = "digits";

export function App({ active = true, onReturnToLobby }: { active?: boolean; onReturnToLobby?: () => void } = {}) {
  const [numbers, setNumbers] = useState<RouletteNumber[]>([]);
  const [redoNumbers, setRedoNumbers] = useState<RouletteNumber[]>([]);
  const [lastSavedNumbers, setLastSavedNumbers] = useState<RouletteNumber[]>([]);
  const [keyboardMode, setKeyboardMode] = useState<KeyboardMode>(() => {
    const stored = localStorage.getItem(keyboardModeKey);
    if (stored !== onlySupportedKeyboardMode) {
      localStorage.setItem(keyboardModeKey, onlySupportedKeyboardMode);
    }
    return onlySupportedKeyboardMode;
  });
  const [digitInput, setDigitInput] = useState("");
  const [themeMode, setThemeMode] = useState<"soft" | "color" | "dark">("dark");
  const [keyboardVisible, setKeyboardVisible] = useState(true);
  const [separateColRows, setSeparateColRows] = useState(() => localStorage.getItem("londoner.separateColRows") !== "0");
  const [queueExpanded, setQueueExpanded] = useState(false);
  const [queueExpandedMaxHeight, setQueueExpandedMaxHeight] = useState<number | null>(null);
  const queuePanelRef = useRef<HTMLElement>(null);
  const [windowMode, setWindowMode] = useState<WindowMode>(() =>
    localStorage.getItem(windowModeKey) === "fibonacci" ? "fibonacci" : "classic",
  );
  const [statsScope, setStatsScope] = useState(21);
  const [homeStatsScopes, setHomeStatsScopes] = useState(() => {
    try { return readHomeStatsScopes(localStorage.getItem(homeStatsScopesKey)); }
    catch { return readHomeStatsScopes(null); }
  });
  const [colRowScope, setColRowScope] = useState(() => {
    const stored = Number.parseInt(localStorage.getItem(colRowScopeKey) ?? "", 10);
    return classicColRowScopes.includes(stored) ? stored : 72;
  });
  const [columnMinimum, setColumnMinimum] = useState(5);
  const [loaded, setLoaded] = useState(false);
  const [activeDialog, setActiveDialog] = useState<DialogName>(null);
  const [dataViewOpen, setDataViewOpen] = useState(false);
  const [dataTab, setDataTab] = useState<DataTab>("local");
  const [gameViewOpen, setGameViewOpen] = useState(false);
  const [colRowViewOpen, setColRowViewOpen] = useState(false);
  const [frequencyViewOpen, setFrequencyViewOpen] = useState(false);
  const [distanceViewOpen, setDistanceViewOpen] = useState(false);
  const [refineViewOpen, setRefineViewOpen] = useState(false);
  const [otherViewOpen, setOtherViewOpen] = useState(false);
  const [statsViewOpen, setStatsViewOpen] = useState(false);
  const [sixNumberViewOpen, setSixNumberViewOpen] = useState(false);
  const [numberZoneOpen, setNumberZoneOpen] = useState(false);
  const [numberZoneSubTab, setNumberZoneSubTab] = useState<"snapshot" | "zone">("zone");
  const [numberZoneMode, setNumberZoneMode] = useState(() => localStorage.getItem("londoner.numberZoneMode") || "distance");
  const [sixStatsPanelCollapsed, setSixStatsPanelCollapsed] = useState(() => localStorage.getItem("londoner.sixStatsPanelCollapsed") === "1");
  const [threeStatsPanelCollapsed, setThreeStatsPanelCollapsed] = useState(() => localStorage.getItem("londoner.threeStatsPanelCollapsed") === "1");
  const [threeNumberDimCount, setThreeNumberDimCount] = useState<3 | 4 | 5 | 6 | 7 | 8 | null>(() => {
    const saved = localStorage.getItem("londoner.threeNumberDimCount");
    return saved === "3" || saved === "4" || saved === "5" || saved === "6" || saved === "7" || saved === "8"
      ? Number(saved) as 3 | 4 | 5 | 6 | 7 | 8
      : null;
  });
  const [threeNumberHighlightMode, setThreeNumberHighlightMode] = useState<"dim" | "highlight">(() =>
    localStorage.getItem("londoner.threeNumberHighlightMode") === "dim" ? "dim" : "highlight",
  );
  const [snapshotSortMode, setSnapshotSortMode] = useState<"number" | "group" | "three">(() => {
    const saved = localStorage.getItem("londoner.snapshotSortMode");
    return saved === "group" || saved === "three" ? saved : "number";
  });
  const [columnsPanelCollapsed, setColumnsPanelCollapsed] = useState(() => localStorage.getItem("londoner.columnsPanelCollapsed") === "1");
  const [summaryGridCollapsed, setSummaryGridCollapsed] = useState(() => localStorage.getItem("londoner.summaryGridCollapsed") === "1");
  const [hotStatusCollapsed, setHotStatusCollapsed] = useState(() => localStorage.getItem("londoner.hotStatusCollapsed") === "1");
  const [statsTab, setStatsTab] = useState("game");
  const [statsGroupTab, setStatsGroupTab] = useState(() => {
    const saved = localStorage.getItem("londoner.statsGroupTab");
    return saved === "dist" ? "freq" : saved || "colrow";
  });
  const [frequencyDistanceTab, setFrequencyDistanceTab] = useState<FrequencyDistanceTab>("frequency");
  const [stateDetailTab, setStateDetailTab] = useState<StateDetailTab>(() =>
    localStorage.getItem(stateDetailTabKey) === "condition" ? "condition" : "current",
  );
  const [stateMatchSnapshot, setStateMatchSnapshot] = useState<StateMatchSnapshot | null>(null);
  const [predictionWindowOpen, setPredictionWindowOpen] = useState(false);
  const [predictionTab, setPredictionTab] = useState(() => {
    const saved = localStorage.getItem("londoner.predictionTab");
    return saved && saved !== "overview" ? saved : "hotNumber";
  });
  const [hotBenchmarkTab, setHotBenchmarkTab] = useState<HotBenchmarkTab>(() => {
    const saved = localStorage.getItem("londoner.hotBenchmarkTab");
    return saved === "history" || saved === "recent10" ? saved : "current";
  });
  const [quality124BenchmarkTab, setQuality124BenchmarkTab] = useState<Quality124BenchmarkTab>(() => {
    const saved = localStorage.getItem("londoner.quality124BenchmarkTab");
    return saved === "history" || saved === "recent10" ? saved : "current";
  });
  const [chaseSixBenchmarkTab, setChaseSixBenchmarkTab] = useState<ChaseSixBenchmarkTab>(() => {
    const saved = localStorage.getItem("londoner.chaseSixBenchmarkTab");
    return saved === "history" || saved === "recent10" ? saved : "current";
  });
  const [show124, setShow124] = useState(() => localStorage.getItem("londoner.show124") !== "0");
  const [showQuality124, setShowQuality124] = useState(() => localStorage.getItem("londoner.showQuality124") !== "0");
  const [quality124TierVisibility, setQuality124TierVisibility] = useState<Record<Quality124Tier, boolean>>(() => loadQuality124TierVisibility());
  const [showHotNumber, setShowHotNumber] = useState(() => localStorage.getItem("londoner.showHotNumber") !== "0");
  const [requireHotPaperHit, setRequireHotPaperHit] = useState(() => loadRequireHotPaperHit());
  const [showHotCalibrationEnhance, setShowHotCalibrationEnhance] = useState(() => localStorage.getItem("londoner.showHotCalibrationEnhance") !== "0");
  const [showHotCalibrationBaseline, setShowHotCalibrationBaseline] = useState(() => localStorage.getItem("londoner.showHotCalibrationBaseline") !== "0");
  const [showHotCalibrationObserve, setShowHotCalibrationObserve] = useState(() => localStorage.getItem("londoner.showHotCalibrationObserve") !== "0");
  const [showHotCalibrationHint, setShowHotCalibrationHint] = useState(() => localStorage.getItem("londoner.showHotCalibrationHint") === "1");
  const [showHotCalibrationBlock, setShowHotCalibrationBlock] = useState(() => localStorage.getItem("londoner.showHotCalibrationBlock") === "1");
  const [quality124LocalHistoryBenchmark, setQuality124LocalHistoryBenchmark] = useState<Quality124SavedBenchmark | null>(() => loadQuality124Benchmark(quality124LocalHistoryBenchmarkKey));
  const [quality124LocalHistoryLoading, setQuality124LocalHistoryLoading] = useState(false);
  const [quality124LocalHistoryError, setQuality124LocalHistoryError] = useState("");
  const [quality124Recent10Benchmark, setQuality124Recent10Benchmark] = useState<Quality124SavedBenchmark | null>(() => loadQuality124Benchmark(quality124Recent10BenchmarkKey));
  const [quality124Recent10Loading, setQuality124Recent10Loading] = useState(false);
  const [quality124Recent10Error, setQuality124Recent10Error] = useState("");
  const [chaseSixLocalHistoryBenchmark, setChaseSixLocalHistoryBenchmark] = useState<ChaseSixSavedBenchmark | null>(() => loadChaseSixBenchmark(chaseSixLocalHistoryBenchmarkKey));
  const [chaseSixLocalHistoryLoading, setChaseSixLocalHistoryLoading] = useState(false);
  const [chaseSixLocalHistoryError, setChaseSixLocalHistoryError] = useState("");
  const [chaseSixRecent10Benchmark, setChaseSixRecent10Benchmark] = useState<ChaseSixSavedBenchmark | null>(() => loadChaseSixBenchmark(chaseSixRecent10BenchmarkKey));
  const [chaseSixRecent10Loading, setChaseSixRecent10Loading] = useState(false);
  const [chaseSixRecent10Error, setChaseSixRecent10Error] = useState("");
  const [hotLocalHistoryBenchmark, setHotLocalHistoryBenchmark] = useState<HotRecent10Benchmark | null>(() => loadHotLocalHistoryBenchmark(requireHotPaperHit));
  const [hotLocalHistoryLoading, setHotLocalHistoryLoading] = useState(false);
  const [hotLocalHistoryError, setHotLocalHistoryError] = useState("");
  const [hotRecent10Benchmark, setHotRecent10Benchmark] = useState<HotRecent10Benchmark | null>(() => loadHotRecent10Benchmark(requireHotPaperHit));
  const [hotRecent10Loading, setHotRecent10Loading] = useState(false);
  const [hotRecent10Error, setHotRecent10Error] = useState("");
  const [chase6Filter, setChase6Filter] = useState(() => normalizeChaseSixFilter(localStorage.getItem("londoner.chase6Filter")));
  const [chase3Filter, setChase3Filter] = useState(() => localStorage.getItem("londoner.chase3Filter") || "全部");
  const [showPreferredNumber, setShowPreferredNumber] = useState(() => localStorage.getItem("londoner.showPreferredNumber") !== "0");
  const [showRepeat, setShowRepeat] = useState(() => localStorage.getItem("londoner.showRepeat") !== "0");
  const [repeatFilter, setRepeatFilter] = useState<RepeatTier>(() => normalizeRepeatTier(localStorage.getItem("londoner.repeatFilter")));
  const [entryMode200, setEntryMode200] = useState(() => localStorage.getItem("londoner.entryMode200") !== "0");
  const [showShortRepeat, setShowShortRepeat] = useState(() => localStorage.getItem("londoner.showShortRepeat") !== "0");
  const [colRowTab, setColRowTab] = useState<ColRowTab>("detail");
  const [waveTab, setWaveTab] = useState<"rhythm" | "trend" | "concentration">("rhythm");
  const [waveDetailLabel, setWaveDetailLabel] = useState<string | null>(null);
  const [waveWindow, setWaveWindow] = useState(() => normalizeWaveRoundWindow(Number(localStorage.getItem("londoner.waveWindow")) || defaultWaveRoundWindow));
  const [waveVisibility, setWaveVisibility] = useState<Record<"rhythm" | "trend" | "concentration", { groups: boolean; rows: boolean }>>(() => ({
    rhythm: {
      groups: localStorage.getItem("londoner.wave.rhythm.groups") !== "0",
      rows: localStorage.getItem("londoner.wave.rhythm.rows") !== "0",
    },
    trend: {
      groups: localStorage.getItem("londoner.wave.trend.groups") !== "0",
      rows: localStorage.getItem("londoner.wave.trend.rows") !== "0",
    },
    concentration: {
      groups: localStorage.getItem("londoner.wave.concentration.groups") !== "0",
      rows: localStorage.getItem("londoner.wave.concentration.rows") !== "0",
    },
  }));
  const [refineTab, setRefineTab] = useState<RefineTab>("compare");
  const [otherTab, setOtherTab] = useState<OtherTab>("longs");
  const [otherRoundTab, setOtherRoundTab] = useState<OtherRoundTab>("bet");
  const [otherLongBetCount, setOtherLongBetCount] = useState(4);
  const [otherLongRound, setOtherLongRound] = useState(5);
  const [otherNumberSortField, setOtherNumberSortField] = useState<OtherNumberSortField>("number");
  const [otherNumberSortDirection, setOtherNumberSortDirection] = useState<SortDirection>("desc");
  const fileInputRef = useRef<HTMLInputElement>(null);  const [keyPops, setKeyPops] = useState<Array<{ id: number; value: RouletteNumber }>>([]);
  const keyPopIdRef = useRef(0);
  const [refineRoundStart, setRefineRoundStart] = useState(0);
  const [refineRoundBet, setRefineRoundBet] = useState(1);
  const [refineSortField, setRefineSortField] = useState<RefineSortField>("succeeded");
  const [refineSortDirection, setRefineSortDirection] = useState<SortDirection>("desc");
  const [refineScope, setRefineScope] = useState(() => {
    const stored = Number.parseInt(localStorage.getItem(refineScopeKey) ?? "", 10);
    return classicColRowScopes.includes(stored) ? stored : 72;
  });
  const [otherScope, setOtherScope] = useState(() => {
    const stored = Number.parseInt(localStorage.getItem(otherScopeKey) ?? "", 10);
    return classicColRowScopes.includes(stored) ? stored : 72;
  });
  const [frequencyScopeIndex, setFrequencyScopeIndex] = useState(0);
  const [frequencyDetailKey, setFrequencyDetailKey] = useState<number | null>(null);
  const [distanceDetailKey, setDistanceDetailKey] = useState<number | null>(null);
  const [colRowExploreRows, setColRowExploreRows] = useState<number[]>(() => loadColRowExploreSelections().rows);
  const [colRowExploreRounds, setColRowExploreRounds] = useState<number[]>(() => loadColRowExploreSelections().rounds);
  const [configViewOpen, setConfigViewOpen] = useState(false);
  const [shotViewOpen, setShotViewOpen] = useState(false);
  const [shotStatus, setShotStatus] = useState("Camera is off.");
  const [shotBusy, setShotBusy] = useState(false);
  const [shotCount, setShotCount] = useState(0);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [simulatorDeviceMode, setSimulatorDeviceMode] = useState<SimulatorDeviceMode>(loadSimulatorDeviceMode);
  const [draftSimulatorDeviceMode, setDraftSimulatorDeviceMode] = useState<SimulatorDeviceMode>(simulatorDeviceMode);
  const [simulateIPhone, setSimulateIPhone] = useState(loadSimulateIPhone);
  const [draftSimulateIPhone, setDraftSimulateIPhone] = useState(simulateIPhone);
  const [simulatorDesktopAnalysisZoom, setSimulatorDesktopAnalysisZoom] = useState(loadSimulatorDesktopAnalysisZoom);
  const [draftSimulatorDesktopAnalysisZoom, setDraftSimulatorDesktopAnalysisZoom] = useState(simulatorDesktopAnalysisZoom);
  const [simulatorAnimationSpeed, setSimulatorAnimationSpeed] = useState<SimulatorAnimationSpeed>(loadSimulatorAnimationSpeed);
  const [draftSimulatorAnimationSpeed, setDraftSimulatorAnimationSpeed] = useState<SimulatorAnimationSpeed>(simulatorAnimationSpeed);
  const [simulatorDesktopScale, setSimulatorDesktopScale] = useState(1);
  const [simulatorDesktopViewportSize, setSimulatorDesktopViewportSize] = useState(getSimulatorViewportSize);
  const [simulatorDesktopAnalysisOpen, setSimulatorDesktopAnalysisOpen] = useState(true);
  const [simulatorMobileRecentCount, setSimulatorMobileRecentCount] = useState(10);
  const [mobilePortraitFallbackRotation, setMobilePortraitFallbackRotation] = useState<MobilePortraitFallbackRotation | null>(null);
  const [simulatorDesktopAnalysisAspect, setSimulatorDesktopAnalysisAspect] = useState(() => {
    const viewport = getSimulatorViewportSize();
    const storedAspect = Number.parseFloat(localStorage.getItem(simulatorDesktopAnalysisAspectKey) ?? "");
    if (Number.isFinite(storedAspect) && storedAspect > 0) {
      return clampSimulatorDesktopAnalysisAspect(storedAspect, viewport.width, viewport.height);
    }
    const legacyAspect = Number.parseFloat(localStorage.getItem(simulatorDesktopAnalysisAspectLegacyKey) ?? "");
    if (Number.isFinite(legacyAspect) && legacyAspect > 0) {
      return clampSimulatorDesktopAnalysisAspect(
        legacyAspect * simulatorDesktopAnalysisZoom,
        viewport.width,
        viewport.height,
      );
    }
    const storedGameRatio = Number.parseFloat(localStorage.getItem(simulatorDesktopGameRatioKey) ?? "");
    const migratedAspect = Number.isFinite(storedGameRatio)
      ? ((1 - storedGameRatio) * viewport.width - simulatorDesktopSplitterLayoutWidth) / viewport.height
      : simulatorDesktopDefaultAnalysisAspect;
    return clampSimulatorDesktopAnalysisAspect(migratedAspect, viewport.width, viewport.height);
  });
  const simulatorDesktopSplitterDraggingRef = useRef(false);
  const simulatorBottomFeedRef = useRef<HTMLDivElement>(null);
  const initialSimulatorState = useMemo(loadSimulatorState, []);
  const [simulatorBalance, setSimulatorBalance] = useState(initialSimulatorState.balance);
  const [simulatorSelectedChip, setSimulatorSelectedChip] = useState<number>(initialSimulatorState.selectedChip);
  const [simulatorBets, setSimulatorBets] = useState<SimulatorBet[]>(initialSimulatorState.bets);
  const [simulatorBetPlacements, setSimulatorBetPlacements] = useState<SimulatorBetPlacement[]>(initialSimulatorState.betPlacements);
  const [simulatorLastBets, setSimulatorLastBets] = useState<SimulatorBet[]>(initialSimulatorState.lastBets);
  const [simulatorLog, setSimulatorLog] = useState<SimulatorLog[]>(initialSimulatorState.log);
  const [simulatorAutoRunning, setSimulatorAutoRunning] = useState(false);
  const [simulatorAutoCountdown, setSimulatorAutoCountdown] = useState(simulatorAutoCountdownSeconds);
  const [simulatorDetailOpen, setSimulatorDetailOpen] = useState(false);
  const [simulatorRecentOpen, setSimulatorRecentOpen] = useState(false);
  const [simulatorRacetrackOpen, setSimulatorRacetrackOpen] = useState(false);
  const [simulatorRacetrackHighlight, setSimulatorRacetrackHighlight] = useState<readonly RouletteNumber[] | null>(null);
  const [simulatorRoundPop, setSimulatorRoundPop] = useState<{
    balanceBeforePayout: number;
    bets: SimulatorBet[];
    id: number;
    net: number;
    previousRoundStake: number;
    previousRoundWinReturn: number;
    result: RouletteNumber;
    stake: number;
    totalBetAmountBeforeSettle: number;
    winReturn: number;
  } | null>(null);
  const simulatorBetIdRef = useRef(Math.max(0, ...initialSimulatorState.bets.map((bet) => bet.id), ...initialSimulatorState.lastBets.map((bet) => bet.id)));
  const simulatorBetActionIdRef = useRef(Math.max(0, ...initialSimulatorState.betPlacements.map((placement) => placement.actionId ?? 0)));
  const simulatorProgressRef = useRef(0);
  const simulatorStatusTapRef = useRef<{ at: number; key: string } | null>(null);
  const simulatorRoundPopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const simulatorAutoCountdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simulatorAutoRunningRef = useRef(false);
  const simulatorAutoSettleRef = useRef<() => boolean>(() => false);
  const shotVideoRef = useRef<HTMLVideoElement>(null);
  const shotStreamRef = useRef<MediaStream | null>(null);
  const [configTab, setConfigTab] = useState<"game" | "interval" | "other" | "table">("game");
  const [configTableTab, setConfigTableTab] = useState<"local" | "shared">("local");
  const [rhythmRowsOnly, setRhythmRowsOnly] = useState(() => localStorage.getItem("londoner.rhythmRowsOnly") !== "false");
  const [rhythmMode, setRhythmMode] = useState(() => localStorage.getItem("londoner.rhythmMode") || (rhythmRowsOnly ? "仅行" : "全部"));
  const [draftWindowMode, setDraftWindowMode] = useState<WindowMode>(windowMode);
  const [draftHomeStatsUseDefault, setDraftHomeStatsUseDefault] = useState(homeStatsScopes.useDefault);
  const [draftHomeStatsValues, setDraftHomeStatsValues] = useState(() => homeStatsScopeInputs(homeStatsScopes.values));
  const [draftThreeNumberHighlightMode, setDraftThreeNumberHighlightMode] = useState<"dim" | "highlight">(threeNumberHighlightMode);
  const [draftCasinoTables, setDraftCasinoTables] = useState<CasinoTable[]>([]);
  const [draftSelectedCasinoId, setDraftSelectedCasinoId] = useState("");
  const [draftSelectedTableId, setDraftSelectedTableId] = useState("");
  const [casinoTables, setCasinoTables] = useState<CasinoTable[]>([]);
  const [allSavedSessions, setAllSavedSessions] = useState<SavedSession[]>([]);
  const [betsManageOpen, setBetsManageOpen] = useState(false);
  const [dataText, setDataText] = useState("");
  const [sharedLogin, setSharedLogin] = useState<SharedLogin | null>(null);
  const sharedConnected = sharedLogin?.mode === "online";
  const sharedEmergency = sharedLogin?.mode === "emergency";
  const sharedUsername = sharedLogin?.mode === "online" ? sharedLogin.credentials.u : sharedLogin?.username ?? "";
  const sharedPassword = sharedLogin?.mode === "online" ? sharedLogin.credentials.p : "";
  const [draftSharedUsername, setDraftSharedUsername] = useState("");
  const [draftSharedPassword, setDraftSharedPassword] = useState("");
  const [sharedLoginPending, setSharedLoginPending] = useState(false);
  const [sharedLoginOpen, setSharedLoginOpen] = useState(false);
  const sharedLoginAttempt = useRef(0);
  const autoLoginRequest = useRef<Promise<SharedCredentials | null> | null>(null);
  const postLoginAction = useRef<((u: string, p: string) => void) | null>(null);
  const [sharedLoading, setSharedLoading] = useState(false);
  const [sharedSessions, setSharedSessions] = useState<SharedSession[]>([]);
  const [selectedSharedSessionIds, setSelectedSharedSessionIds] = useState<string[]>([]);
  const [transferSessions, setTransferSessions] = useState<TransferSession[]>([]);
  const [tableTransferSession, setTableTransferSession] = useState<TableTransferSession | null>(null);
  const [tableTransferSelected, setTableTransferSelected] = useState(false);
  const [selectedTransferIds, setSelectedTransferIds] = useState<string[]>([]);
  const [sharedSortField, setSharedSortField] = useState<"name" | "count" | "user" | "time">("time");
  const [sharedSortDirection, setSharedSortDirection] = useState<SortDirection>("desc");
  // 优选号算法逻辑保留用于研究/回测，但当前 UI 暂时隐藏，不对任何用户开放。
  const canUsePreferredNumber = false;
  const sharedUsernameNormalized = sharedUsername.trim().toLowerCase();
  const canUseSmartSignals = sharedLogin !== null;
  const canUseQuality124 = canUseSmartSignals && ["ww", "wzs"].includes(sharedUsernameNormalized);
  const canUseSimulator = canUseSmartSignals && ["ww", "wzs", "srx", "sxr", "ybh"].includes(sharedUsernameNormalized);
  const simulatorDesktopMode = !simulateIPhone && (simulatorDeviceMode === "desktop" || (simulatorDeviceMode === "auto" && detectDesktopDevice()));
  const simulatorUsesDesktopLayout = simulatorDesktopMode;
  const simulatorDesktopWorkspaceActive = canUseSimulator && simulatorOpen && simulatorUsesDesktopLayout;
  const simulatorDesktopAnalysisZoomMultiplier = simulatorDeviceMode === "desktop" ? simulatorDesktopAnalysisZoom : 1;
  const simulatorDesktopAnalysisWidth = simulatorDesktopAnalysisOpen
    ? simulatorDesktopWorkspaceActive
        ? getSimulatorDesktopAnalysisWidth(
            simulatorDesktopViewportSize.width,
            simulatorDesktopViewportSize.height,
            simulatorDesktopAnalysisAspect,
          )
      : simulatorDesktopViewportSize.width
    : 0;
  const simulatorDesktopGameWidth = simulatorDesktopWorkspaceActive
    ? simulatorDesktopAnalysisOpen
      ? Math.max(0, simulatorDesktopViewportSize.width - simulatorDesktopAnalysisWidth - simulatorDesktopSplitterLayoutWidth)
      : simulatorDesktopViewportSize.width
    : 0;
  const simulatorDesktopGameRatio = simulatorDesktopWorkspaceActive
    ? simulatorDesktopGameWidth / simulatorDesktopViewportSize.width
    : 0;
  const simulatorDesktopGameAspect = simulatorDesktopGameWidth > 0
    ? simulatorDesktopViewportSize.height / simulatorDesktopGameWidth
    : Number.POSITIVE_INFINITY;
  const simulatorDesktopGameBrandVisible = simulatorDesktopGameAspect >= 0.64;
  const simulatorDesktopFreeVerticalSpace = Math.max(
    0,
    simulatorDesktopViewportSize.height - simulatorDesktopDesignHeight * simulatorDesktopScale,
  );
  const simulatorDesktopGameTopPadding = simulatorDesktopAnalysisOpen
    ? Math.min(18, simulatorDesktopFreeVerticalSpace)
    : 0;
  const simulatorDesktopRatioVerticalSpace = simulatorDesktopFreeVerticalSpace - simulatorDesktopGameTopPadding;
  const simulatorDesktopGameTop = simulatorDesktopAnalysisOpen
    ? simulatorDesktopGameTopPadding + simulatorDesktopRatioVerticalSpace * (73 / 93)
    : simulatorDesktopFreeVerticalSpace * (7 / 9);
  const simulatorDesktopGameBottom = simulatorDesktopAnalysisOpen
    ? simulatorDesktopRatioVerticalSpace * (20 / 93)
    : simulatorDesktopFreeVerticalSpace * (2 / 9);
  const simulatorDesktopGameVerticalOffset = (simulatorDesktopGameTop - simulatorDesktopGameBottom) / 2;
  const simulatorDesktopGameBrandHeight = simulatorDesktopGameTop * 1.06;
  const simulatorDesktopAnalysisCanvasWidth = simulatorDesktopAnalysisOpen
    ? Math.min(
        simulatorDesktopAnalysisWidth,
        simulatorDesktopViewportSize.height * simulatorDesktopMaximumAnalysisScaleAspect,
      )
    : simulatorDesktopViewportSize.height * simulatorDesktopDefaultAnalysisAspect;
  const simulatorDesktopAnalysisBaseRenderScale = simulatorDesktopAnalysisCanvasWidth / simulatorDesktopAnalysisLogicalWidth;
  const simulatorDesktopAnalysisRenderScale = simulatorDesktopAnalysisBaseRenderScale * simulatorDesktopAnalysisZoomMultiplier;
  const simulatorDesktopAnalysisLogicalCanvasWidth = simulatorDesktopAnalysisCanvasWidth / simulatorDesktopAnalysisRenderScale;
  const simulatorDesktopAnalysisLogicalCanvasHeight = simulatorDesktopViewportSize.height / simulatorDesktopAnalysisRenderScale;
  const simulatorDesktopAnalysisOffset = simulatorDesktopAnalysisOpen
    ? Math.max(0, (simulatorDesktopAnalysisWidth - simulatorDesktopAnalysisCanvasWidth) / 2)
    : 0;
  const simulatorDesktopAnalysisOriginLeft =
    (simulatorDesktopWorkspaceActive ? simulatorDesktopGameWidth + simulatorDesktopSplitterLayoutWidth : 0) +
    simulatorDesktopAnalysisOffset;
  const simulatorDesktopWorkspaceStyle = simulatorUsesDesktopLayout
    ? ({
        "--desktop-analysis-design-width": `${simulatorDesktopAnalysisLogicalCanvasWidth}px`,
        "--desktop-analysis-design-height": `${simulatorDesktopAnalysisLogicalCanvasHeight}px`,
        "--desktop-analysis-offset": `${simulatorDesktopAnalysisOffset}px`,
        "--desktop-analysis-origin-left": `${simulatorDesktopAnalysisOriginLeft}px`,
        "--desktop-analysis-scale": simulatorDesktopAnalysisRenderScale,
        "--desktop-game-width": `${simulatorDesktopGameWidth}px`,
      } as CSSProperties & Record<
        "--desktop-analysis-design-width" | "--desktop-analysis-design-height" | "--desktop-analysis-offset" | "--desktop-analysis-origin-left" | "--desktop-analysis-scale" | "--desktop-game-width",
        string | number
      >)
    : undefined;
  const homeButtonLabels = {
    pass: "传递",
    input: "输入",
    concat: "接上",
    data: "数据",
    save: "保存",
    output: "输出",
    config: "配置",
    table: "桌子",
    find: "Sands",
  };
  const canViewSixStatsPanel = canUseSmartSignals;
  const simulatorNumbers = useMemo(
    () => [...numbers, ...redoNumbers.slice().reverse()],
    [numbers, redoNumbers],
  );
  const simulatorIndex = numbers.length;
  const simulatorNextNumber = redoNumbers.at(-1) ?? null;
  const simulatorLastNumber = numbers.at(-1) ?? null;
  const simulatorActiveLog = useMemo(
    () => simulatorLog.filter((item) => item.round <= simulatorIndex).sort((left, right) => right.round - left.round),
    [simulatorIndex, simulatorLog],
  );
  const simulatorCurrentRoundLog = simulatorActiveLog.find((item) => item.round === simulatorIndex) ?? null;
  const simulatorVisibleLog = simulatorActiveLog.slice(0, 18);
  const simulatorTotalStake = simulatorBets.reduce((sum, bet) => sum + bet.amount, 0);
  const simulatorTotalBetAmount = simulatorActiveLog.reduce((sum, item) => sum + item.stake, 0) + simulatorTotalStake;
  const simulatorDisplayedStake = simulatorRoundPop?.stake ?? simulatorTotalStake;
  const simulatorDisplayedTotalBetAmount = simulatorRoundPop?.totalBetAmountBeforeSettle ?? simulatorTotalBetAmount;
  const simulatorDisplayedBalance = simulatorRoundPop?.balanceBeforePayout ?? simulatorBalance;
  const simulatorDisplayedPreviousRoundStake = simulatorRoundPop?.previousRoundStake ?? simulatorCurrentRoundLog?.stake ?? 0;
  const simulatorDisplayedPreviousRoundWinReturn = simulatorRoundPop?.previousRoundWinReturn ?? simulatorCurrentRoundLog?.winReturn ?? 0;
  const simulatorProgressCurrent = Math.min(simulatorIndex, simulatorNumbers.length);
  const simulatorSettlementDurationMs = simulatorAnimationSpeed === "slow" ? 5000 : 3000;
  const tableSelectOptions = useMemo(() => {
    const casinoById = new Map(casinoTables.filter((item) => item.parentId === "0").map((item) => [item.id, item.name]));
    return casinoTables
      .filter((item) => item.parentId !== "0" && !item.id.startsWith("t_unknown_"))
      .map((table) => ({
        id: table.id,
        label: `${casinoById.get(table.parentId) ?? "未知"} / ${table.name}`,
      }))
      .sort((left, right) => left.label.localeCompare(right.label, "zh-Hans-CN"));
  }, [casinoTables]);
  const tableLabelById = useMemo(
    () => new Map(tableSelectOptions.map((option) => [option.id, option.label])),
    [tableSelectOptions],
  );
  const sortedSharedSessions = useMemo(() => {
    const sorted = [...sharedSessions];
    sorted.sort((a, b) => {
      let va: string | number, vb: string | number;
      switch (sharedSortField) {
        case "name": va = a.name; vb = b.name; break;
        case "count": va = a.numbers.length; vb = b.numbers.length; break;
        case "user": va = a.uploader; vb = b.uploader; break;
        default: va = a.updatedAt; vb = b.updatedAt;
      }
      if (va < vb) return sharedSortDirection === "asc" ? -1 : 1;
      if (va > vb) return sharedSortDirection === "asc" ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [sharedSessions, sharedSortField, sharedSortDirection]);

  function sortSharedView(field: "name" | "count" | "user" | "time") {
    if (sharedSortField === field) {
      setSharedSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSharedSortField(field);
      setSharedSortDirection(field === "time" ? "desc" : "asc");
    }
  }
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsText, setToolsText] = useState("");
  const [toolsKeepBreaks, setToolsKeepBreaks] = useState(false);
  const [importMode, setImportMode] = useState<"current" | "files">("current");
  const [dialogMessage, setDialogMessage] = useState("");
  const [noticeDialog, setNoticeDialog] = useState<NoticeDialog | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialog | null>(null);
  const [promptDialog, setPromptDialog] = useState<PromptDialog | null>(null);
  const [sessionMergeDialog, setSessionMergeDialog] = useState<SessionMergeDialog | null>(null);
  const [transferConnectDialog, setTransferConnectDialog] = useState<ConnectDialog | null>(null);
  const [promptValue, setPromptValue] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editSessionId, setEditSessionId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editUploader, setEditUploader] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editTableId, setEditTableId] = useState("");
  const [currentTableOverrideId, setCurrentTableOverrideId] = useState("");
  const [tableCalibrationOpen, setTableCalibrationOpen] = useState(false);
  const [tableCalibrationValue, setTableCalibrationValue] = useState("");
  const [selectedSessionIds, setSelectedSessionIds] = useState<string[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(() => {
    return localStorage.getItem(currentSessionIdKey);
  });
  const [currentSourceName, setCurrentSourceName] = useState("");
  const [saveName, setSaveName] = useState("");
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const autoTableState = useMemo(
    () => buildAutoTableProfileState(allSavedSessions, casinoTables),
    [allSavedSessions, casinoTables],
  );
  const tableNameById = useMemo(
    () => new Map(autoTableState.tables.map((table) => [table.id, table.name])),
    [autoTableState.tables],
  );
  const tableProfiles = useMemo(
    () => buildTableProfiles(
      autoTableState.profileSessions.filter((session) => session.id !== currentSessionId),
      autoTableState.tables,
    ),
    [autoTableState.profileSessions, autoTableState.tables, currentSessionId],
  );
  const hotTableCalibrationSessions = useMemo(
    () => allSavedSessions
      .filter((session) => session.id !== currentSessionId)
      .map((session) => ({
        id: session.id,
        name: session.name,
        numbers: session.numbers,
        updatedTms: session.updatedTms,
        dataTms: getSessionDataTms(session),
        importIndex: session.importIndex,
        tableId: autoTableState.assignmentsById.get(session.id)?.effectiveTableId ?? session.tableId,
      })),
    [allSavedSessions, autoTableState.assignmentsById, currentSessionId],
  );
  const hotTableCalibrationState = useMemo(
    () => buildHotTableCalibrationState(
      hotTableCalibrationSessions,
      autoTableState.tables,
      { requirePaperHitAfterRoiStart: requireHotPaperHit },
    ),
    [hotTableCalibrationSessions, autoTableState.tables, requireHotPaperHit],
  );
  const currentSessionAssignment = useMemo(
    () => {
      if (currentSessionId) return autoTableState.assignmentsById.get(currentSessionId);
      if (numbers.length === 0) return undefined;
      return assignSessionToAutoTableProfileState({
        id: currentAutoTableSessionId,
        name: currentSourceName || "current-auto-table",
        numbers,
        updatedTms: 253402300799999,
      }, autoTableState);
    },
    [autoTableState, currentSessionId, currentSourceName, numbers],
  );
  const currentManualTableId = !currentSessionId && currentTableOverrideId
    ? currentTableOverrideId
    : currentSessionAssignment?.manualTableId;
  // Saved and unsaved current sessions both read formal auto-table assignment
  // from buildAutoTableProfileState; realtime matching below is only explanatory.
  const currentAutoTableId = currentSessionAssignment?.source === "auto"
    ? currentSessionAssignment.effectiveTableId
    : undefined;
  const currentResolvedTableId = currentManualTableId ?? currentAutoTableId;
  const hotCalibrationVisibility = useMemo<Record<HotTableCalibrationAction, boolean>>(() => ({
    enhance: showHotCalibrationEnhance,
    baseline: showHotCalibrationBaseline,
    observe: showHotCalibrationObserve,
    hint: showHotCalibrationHint,
    block: showHotCalibrationBlock,
  }), [
    showHotCalibrationBaseline,
    showHotCalibrationBlock,
    showHotCalibrationEnhance,
    showHotCalibrationHint,
    showHotCalibrationObserve,
  ]);
  const [allGameBets, setAllGameBets] = useState<number[][]>([]);
  const [selectedBetKeys, setSelectedBetKeys] = useState<string[]>([]);
  const [selectedRounds, setSelectedRounds] = useState<number[]>([]);
  const [selectedAcrModes, setSelectedAcrModes] = useState<string[]>([]);
  const [selectedManageBetKeys, setSelectedManageBetKeys] = useState<string[]>([]);
  const [sessionSortField, setSessionSortField] = useState<DataSortField>("time");
  const [sessionSortDirection, setSessionSortDirection] = useState<SortDirection>("desc");
  const [gameSortField, setGameSortField] = useState<GameSortField>("won");
  const [gameSortDirection, setGameSortDirection] = useState<GameSortDirection>("desc");
  const [gameSettingsRevision, setGameSettingsRevision] = useState(0);

  const statScopes = useMemo(
    () => homeStatsScopes.useDefault
      ? (windowMode === "fibonacci" ? fibonacciStatScopes : classicStatScopes)
      : [...homeStatsScopes.values, -1],
    [windowMode, homeStatsScopes],
  );
  const draftHomeStatsValidation = validateHomeStatsScopeInputs(draftHomeStatsValues);
  const colRowScopes = useMemo(
    () => (windowMode === "fibonacci" ? fibonacciColRowScopes : classicColRowScopes),
    [windowMode],
  );
  const frequencyScopes = useMemo(
    () => (windowMode === "fibonacci" ? fibonacciFrequencyScopes : classicFrequencyScopes),
    [windowMode],
  );

  // [PERF] 124 (rhythm) temporarily disabled — see AGENTS.md "Hot path perf budget"
  const quality124 = useMemo(() => analyzeQuality124(numbers), [numbers]);
  const quality124Signals = quality124.activeSignals;
  const visibleQuality124Signals = useMemo(
    () => quality124Signals.filter((item) => quality124TierVisibility[item.tier]),
    [quality124Signals, quality124TierVisibility],
  );
  const quality124Roi = quality124.totalRoi;
  const quality124From201 = useMemo(() => analyzeQuality124(numbers, REPEAT_INITIAL_ROUNDS), [numbers]);
  const quality124RoiFrom201 = quality124From201.totalRoi;
  const quality124CurrentBettingSpins = Math.max(0, numbers.length - REPEAT_INITIAL_ROUNDS);
  const visibleQuality124From201Summary = useMemo(
    () => summarizeSelectedQuality124Rows(
      QUALITY_124_TIER_ORDER.map((tier) => ({ tier, stats: quality124From201.tierRois[tier] })),
      quality124TierVisibility,
    ),
    [quality124From201.tierRois, quality124TierVisibility],
  );
  const allHotCalibrationActionsVisible = hotCalibrationActionOrder.every((action) => hotCalibrationVisibility[action]);
  const hotEnvironmentSampleFilter = useMemo<((sample: HotNumberEnvironmentSample) => boolean) | undefined>(
    () => {
      if (allHotCalibrationActionsVisible) return undefined;
      return (sample) => isHotEnvironmentSampleVisible(
        numbers,
        sample,
        tableProfiles,
        hotTableCalibrationState,
        currentResolvedTableId,
        hotCalibrationVisibility,
      );
    },
    [
      allHotCalibrationActionsVisible,
      currentResolvedTableId,
      hotCalibrationVisibility,
      hotTableCalibrationState,
      numbers,
      tableProfiles,
    ],
  );
  const hotNumber = useMemo(
    () => analyzeHotNumbers(numbers, REPEAT_INITIAL_ROUNDS, {
      requirePaperHitAfterRoiStart: requireHotPaperHit,
      environmentSampleFilter: hotEnvironmentSampleFilter,
    }),
    [hotEnvironmentSampleFilter, numbers, requireHotPaperHit],
  );
  const hotNumberAllCalibrationActions = useMemo(
    () => allHotCalibrationActionsVisible
      ? hotNumber
      : analyzeHotNumbers(numbers, REPEAT_INITIAL_ROUNDS, { requirePaperHitAfterRoiStart: requireHotPaperHit }),
    [allHotCalibrationActionsVisible, hotNumber, numbers, requireHotPaperHit],
  );
  const hotNumberSignal = hotNumber.activeNumber;
  const hotNumberRoi = hotNumber.totalRoi;
  const hotNumberRoiFrom201 = hotNumber.totalRoiFrom201;
  const hotCurrentBettingSpins = Math.max(0, numbers.length - REPEAT_INITIAL_ROUNDS);
  const hotEnvironmentHistory = [...hotNumber.environmentHistory].reverse();
  const autoHotTableSupport = useMemo(
    () => evaluateHotNumberTableSupport(numbers, hotNumberSignal?.number, tableProfiles),
    [hotNumberSignal?.number, numbers, tableProfiles],
  );
  const hotTableSupport = useMemo(
    () => currentResolvedTableId
      ? evaluateHotNumberTableSupport(numbers, hotNumberSignal?.number, tableProfiles, currentResolvedTableId)
      : autoHotTableSupport,
    [autoHotTableSupport, currentResolvedTableId, hotNumberSignal?.number, numbers, tableProfiles],
  );
  const hotTableMatch = useMemo(
    () => matchTableProfile(numbers, tableProfiles, currentResolvedTableId),
    [currentResolvedTableId, numbers, tableProfiles],
  );
  const hotTableCalibration = useMemo(
    () => evaluateHotTableCalibration(hotTableSupport, hotTableCalibrationState),
    [hotTableCalibrationState, hotTableSupport],
  );
  const currentManualTableLabel = currentManualTableId
    ? tableLabelById.get(currentManualTableId) ?? tableNameById.get(currentManualTableId) ?? currentManualTableId
    : "";
  const currentResolvedTableLabel = currentResolvedTableId
    ? tableLabelById.get(currentResolvedTableId) ?? tableNameById.get(currentResolvedTableId) ?? currentResolvedTableId
    : "";
  const currentTableUsageLabel = currentManualTableId
    ? `${currentManualTableLabel} · 人工指定`
    : currentAutoTableId
      ? `${currentResolvedTableLabel} · 自动归桌`
      : hotTableSupport.match.profile
        ? `${hotTableSupport.match.profile.tableName} · 实时匹配`
        : "未识别 · 实时匹配";
  const autoTableSuggestionLabel = autoHotTableSupport.match.profile
    ? `${autoHotTableSupport.match.profile.tableName} · ${formatTableMatchLevel(autoHotTableSupport.match.level)}`
    : "未识别";
  const hotTableFeatureLabel = currentManualTableId
    ? `${currentManualTableLabel} · 人工指定`
    : currentAutoTableId
      ? `${currentResolvedTableLabel} · 自动归桌`
      : hotTableMatch.profile
        ? `${hotTableMatch.profile.tableName} · 实时匹配`
        : "未识别 · 实时匹配";
  const hotTableFeatureShortLabel = hotTableFeatureLabel.split(" · ")[0] || hotTableFeatureLabel;
  const hotNumberSignalVisible = shouldShowHotTableSignal(
    hotTableCalibration,
    hotCalibrationVisibility,
  );
  const hotNumberHiddenByCalibration = hotNumberSignal !== null && !hotNumberSignalVisible;
  const hotSignalStatusClass = !showHotNumber
    ? "off"
    : hotNumber.paperHitPending
      ? "pending"
      : hotNumber.environmentOpen
        ? "open"
        : "closed";
  const hotSignalStatusLabel = !showHotNumber
    ? "热门关闭"
    : hotNumber.paperHitPending
      ? "热门等待命中确认"
      : hotNumber.environmentOpen
        ? hotNumberHiddenByCalibration
          ? "热门自动开启（当前档位隐藏）"
          : "热门开启"
        : "热门关闭";
  const hotStatusPanelClass = hotSignalStatusClass === "off" ? "manual-off" : hotSignalStatusClass;
  const shouldComputeHotDetailStats = predictionWindowOpen && predictionTab === "hotNumber";
  const hotCalibrationBreakdown = useMemo(
    () => shouldComputeHotDetailStats
      ? summarizeHotCalibrationEvents(
        {
          id: currentSessionId ?? "current",
          name: "current",
          numbers,
          updatedTms: Date.now(),
          dataTms: currentSessionId
            ? getSessionDataTms(sessions.find((session) => session.id === currentSessionId) ?? { updatedTms: Date.now() })
            : Date.now(),
        },
        numbers,
        hotNumberAllCalibrationActions.events,
        null,
        tableProfiles,
        hotTableCalibrationState,
        currentResolvedTableId,
        REPEAT_INITIAL_ROUNDS,
      )
      : emptyHotCalibrationBreakdown(),
    [
      currentResolvedTableId,
      hotNumberAllCalibrationActions.events,
      hotTableCalibrationState,
      numbers,
      shouldComputeHotDetailStats,
      tableProfiles,
    ],
  );
  const hotSelectedCurrentSummary = useMemo(
    () => summarizeSelectedHotRows(hotCalibrationBreakdown, hotCalibrationVisibility),
    [hotCalibrationBreakdown, hotCalibrationVisibility],
  );
  const anyHotCalibrationActionVisible = hotCalibrationActionOrder.some((action) => hotCalibrationVisibility[action]);
  const hotVisibleRoi = useMemo(
    () => {
      if (!anyHotCalibrationActionVisible) return emptyHotRoi();
      if (allHotCalibrationActionsVisible) return hotNumberRoi;
      return summarizeVisibleHotEvents(
        numbers,
        hotNumber.events,
        tableProfiles,
        hotTableCalibrationState,
        currentResolvedTableId,
        hotCalibrationVisibility,
        0,
      );
    },
    [
      allHotCalibrationActionsVisible,
      anyHotCalibrationActionVisible,
      currentResolvedTableId,
      hotCalibrationVisibility,
      hotNumber.events,
      hotNumberRoi,
      hotTableCalibrationState,
      numbers,
      tableProfiles,
    ],
  );
  const hotVisibleRoiFrom201 = useMemo(
    () => {
      if (!anyHotCalibrationActionVisible) return emptyHotRoi();
      if (allHotCalibrationActionsVisible) return hotNumberRoiFrom201;
      return summarizeVisibleHotEvents(
        numbers,
        hotNumber.events,
        tableProfiles,
        hotTableCalibrationState,
        currentResolvedTableId,
        hotCalibrationVisibility,
        REPEAT_INITIAL_ROUNDS,
      );
    },
    [
      allHotCalibrationActionsVisible,
      anyHotCalibrationActionVisible,
      currentResolvedTableId,
      hotCalibrationVisibility,
      hotNumber.events,
      hotNumberRoiFrom201,
      hotTableCalibrationState,
      numbers,
      tableProfiles,
    ],
  );
  const currentSessionName = useMemo(() => {
    if (currentSessionId) {
      const found = allSavedSessions.find((s) => s.id === currentSessionId);
      if (found) return found.name;
    }
    return "";
  }, [currentSessionId, allSavedSessions]);

  const shouldComputeWaveStats = statsViewOpen && (statsTab === "wave" || statsTab === "state");
  const waveRhythmData = useMemo<WaveRhythmSeries[]>(() => {
    if (!shouldComputeWaveStats) return [];
    const labels = ["一组", "二组", "三组", "1行", "2行", "3行"];
    const roundWindow = normalizeWaveRoundWindow(waveWindow);
    const visibleRounds = Math.min(numbers.length, Math.max(144, roundWindow * 2));
    const recentNumbers = numbers.slice(-visibleRounds);
    const pointCount = Math.max(0, recentNumbers.length - roundWindow + 1);

    return labels.map((label, ci) => {
      const points: WaveRhythmPoint[] = [];
      for (let pointIndex = 0; pointIndex < pointCount; pointIndex += 1) {
        const end = pointIndex + roundWindow;
        const stats = computeRoundWindowWavePoint(recentNumbers.slice(pointIndex, end), ci);
        points.push({
          round: numbers.length - recentNumbers.length + end,
          gapCount: stats?.gapCount ?? 0,
          median: stats?.median ?? null,
          q1: stats?.q1 ?? null,
          q3: stats?.q3 ?? null,
        });
      }
      return { label, points, hasData: points.some((point) => point.median !== null) };
    });
  }, [numbers, shouldComputeWaveStats, waveWindow]);

  const waveTrendData = useMemo<WaveTrendSeries[]>(() => {
    if (!shouldComputeWaveStats) return [];
    return waveRhythmData.map((series) => {
      const points = series.points.map((point, index): WaveTrendPoint => {
        if (point.median === null) return { round: point.round, trend: null, weak: true };

        const recent: WaveRhythmPoint[] = [];
        for (let cursor = index; cursor >= 0 && recent.length < waveTrendSlowPoints; cursor -= 1) {
          const candidate = series.points[cursor];
          if (candidate.median !== null) recent.unshift(candidate);
        }

        const fast = recent.slice(-waveTrendFastPoints);
        if (fast.length < 3 || recent.length < 8) {
          return { round: point.round, trend: null, weak: true };
        }

        const fastAverage = fast.reduce((sum, item) => sum + (item.median ?? 0), 0) / fast.length;
        const slowAverage = recent.reduce((sum, item) => sum + (item.median ?? 0), 0) / recent.length;
        return {
          round: point.round,
          trend: slowAverage - fastAverage,
          weak: point.gapCount < 3 || fast.some((item) => item.gapCount < 3),
        };
      });
      return { label: series.label, points, hasData: points.some((point) => point.trend !== null) };
    });
  }, [shouldComputeWaveStats, waveRhythmData]);
  const waveConcentrationData = useMemo<WaveConcentrationSeries[]>(() => {
    if (!shouldComputeWaveStats) return [];
    return waveRhythmData.map((series) => {
      const points = series.points.map((point, index): WaveTrendPoint => {
        if (point.q1 === null || point.q3 === null) return { round: point.round, trend: null, weak: true };

        const recent: WaveRhythmPoint[] = [];
        for (let cursor = index; cursor >= 0 && recent.length < waveTrendSlowPoints; cursor -= 1) {
          const candidate = series.points[cursor];
          if (candidate.q1 !== null && candidate.q3 !== null) recent.unshift(candidate);
        }

        const fast = recent.slice(-waveTrendFastPoints);
        if (fast.length < 3 || recent.length < 8) {
          return { round: point.round, trend: null, weak: true };
        }

        const iqrOf = (item: WaveRhythmPoint) => (item.q3 ?? 0) - (item.q1 ?? 0);
        const fastAverage = fast.reduce((sum, item) => sum + iqrOf(item), 0) / fast.length;
        const slowAverage = recent.reduce((sum, item) => sum + iqrOf(item), 0) / recent.length;
        return {
          round: point.round,
          trend: slowAverage - fastAverage,
          weak: point.gapCount < 3 || fast.some((item) => item.gapCount < 3),
        };
      });
      return { label: series.label, points, hasData: points.some((point) => point.trend !== null) };
    });
  }, [shouldComputeWaveStats, waveRhythmData]);
  // 追6 分析（信号 + ROI + 波浪特征），单次遍历替代原 computeChaseSixRoi + chaseSixSignals
  const cs = useMemo(() => analyzeChaseSixRolling(numbers, 200), [numbers]);
  const chaseSixFrom201 = useMemo(() => analyzeChaseSixRolling(numbers, 200, REPEAT_INITIAL_ROUNDS), [numbers]);
  const chaseSixSignals = cs.activeSignals;
  const chaseSixRoi = cs.totalRoi;
  const chaseSixRoiFrom201 = chaseSixFrom201.totalRoi;
  const chaseSixG1Roi = cs.group1Roi;
  const chaseSixG2Roi = cs.group2Roi;
  const chaseSixG3Roi = cs.group3Roi;
  const shouldComputeChaseSixBenchmarkStats = predictionWindowOpen && predictionTab === "chase6";
  const chaseSixCurrentBettingSpins = Math.max(0, numbers.length - REPEAT_INITIAL_ROUNDS);
  const chaseSixBenchmarkRows = useMemo(
    () => shouldComputeChaseSixBenchmarkStats
      ? analyzeChaseSixSignalBreakdown(numbers, 200, REPEAT_INITIAL_ROUNDS).rows
      : [],
    [numbers, shouldComputeChaseSixBenchmarkStats],
  );
  const chaseSixCurrentTotalSummary = useMemo(
    () => summarizeChaseSixRowsForFilter(chaseSixBenchmarkRows, "全部"),
    [chaseSixBenchmarkRows],
  );

  // [PERF] 追3 temporarily disabled — see AGENTS.md "Hot path perf budget"
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chaseThreeSignals: any[] = [];
  const chaseThreeRoi = disabledRoi;
  const chaseThreeG1Roi = chaseThreeRoi;
  const chaseThreeG2Roi = chaseThreeRoi;
  const chaseThreeG3Roi = chaseThreeRoi;
  const c3 = { star1Roi: chaseThreeRoi, star2Roi: chaseThreeRoi };

  const preferredNumber = useMemo(() => analyzePreferredNumber(numbers), [numbers]);
  const preferredNumberSignals = preferredNumber.activeSignals;
  const preferredNumberRoi = preferredNumber.totalRoi;
  const preferredNumberFrom201 = useMemo(() => analyzePreferredNumber(numbers, REPEAT_INITIAL_ROUNDS), [numbers]);
  const preferredNumberRoiFrom201 = preferredNumberFrom201.totalRoi;

  // [PERF] 长重号/短重号 temporarily disabled — see AGENTS.md "Hot path perf budget"
  const repeatFilteredRoi = disabledRoi;
  const repeatFilteredRoiFrom201 = disabledRoi;
  const shortRepeatRoi = disabledRoi;
  const shortRepeatRoiFrom201 = disabledRoi;

  // 综合ROI: 按智能开关配置汇总所有已启用策略
  const combinedRoi = useMemo(() => {
    if (!canUseSmartSignals) {
      return { bet: 0, win: 0, net: 0 };
    }
    let bet = 0, win = 0;
    // [PERF] show124 disabled — see AGENTS.md
    // if (show124) { const r = ...; bet += r.bet; win += r.win; }
    if (canUseQuality124 && showQuality124) {
      bet += quality124Roi.bet; win += quality124Roi.win;
    }
    if (chase6Filter !== "全关") {
      bet += chaseSixRoi.bet; win += chaseSixRoi.win;
    }
    if (chase3Filter !== "全关") {
      bet += chaseThreeRoi.bet; win += chaseThreeRoi.win;
    }
    if (canUsePreferredNumber && showPreferredNumber) {
      bet += preferredNumberRoi.bet; win += preferredNumberRoi.win;
    }
    if (showRepeat) {
      bet += repeatFilteredRoi.bet; win += repeatFilteredRoi.win;
    }
    if (showShortRepeat) {
      bet += shortRepeatRoi.bet; win += shortRepeatRoi.win;
    }
    if (showHotNumber) {
      bet += hotVisibleRoi.bet; win += hotVisibleRoi.win;
    }
    return { bet, win, net: win - bet };
  }, [canUseSmartSignals, canUseQuality124, showQuality124, quality124Roi, chase6Filter, chaseSixRoi, chase3Filter, chaseThreeRoi, canUsePreferredNumber, showPreferredNumber, preferredNumberRoi, showRepeat, repeatFilteredRoi, showShortRepeat, shortRepeatRoi, showHotNumber, hotVisibleRoi]);

  // 从第201轮开始投注的综合ROI，numbers.length <= 200 时为空
  const combinedRoiFrom201 = useMemo(() => {
    if (!canUseSmartSignals) return null;
    if (numbers.length <= 200) return null;
    // [PERF] const rhs = ... computeRhythmRoi ... — see AGENTS.md
    const c6 = analyzeChaseSixRolling(numbers, 200, 200);
    const c3f = { totalRoi: { signals:0, bet:0, win:0, hits:0, roi:0 } }; // [PERF] analyzeChaseThree numbers.slice(200) — see AGENTS.md
    let bet = 0, win = 0;
    // [PERF] show124 disabled
    // if (show124) { bet += rhs.bet; win += rhs.win; }
    if (canUseQuality124 && showQuality124) { bet += quality124RoiFrom201.bet; win += quality124RoiFrom201.win; }
    if (chase6Filter !== "全关") { bet += c6.totalRoi.bet; win += c6.totalRoi.win; }
    if (chase3Filter !== "全关") { bet += c3f.totalRoi.bet; win += c3f.totalRoi.win; }
    if (canUsePreferredNumber && showPreferredNumber) { bet += preferredNumberRoiFrom201.bet; win += preferredNumberRoiFrom201.win; }
    if (showRepeat) {
      bet += repeatFilteredRoiFrom201.bet; win += repeatFilteredRoiFrom201.win;
    }
    if (showShortRepeat) { bet += shortRepeatRoiFrom201.bet; win += shortRepeatRoiFrom201.win; }
    if (showHotNumber) { bet += hotVisibleRoiFrom201.bet; win += hotVisibleRoiFrom201.win; }
    return { bet, win, net: win - bet };
  }, [numbers, canUseSmartSignals, canUseQuality124, showQuality124, quality124RoiFrom201, chase6Filter, chase3Filter, canUsePreferredNumber, showPreferredNumber, preferredNumberRoiFrom201, showRepeat, repeatFilteredRoiFrom201, showShortRepeat, shortRepeatRoiFrom201, showHotNumber, hotVisibleRoiFrom201]);

  const effectiveStatsScope = statsScope < 0 ? numbers.length : statsScope;
  const effectiveColRowScope = colRowScope < 0 ? numbers.length : colRowScope;
  const effectiveOtherScope = otherScope < 0 ? numbers.length : otherScope;
  const stats = useMemo(
    () => calculateSnapshotStats(numbers, effectiveStatsScope),
    [effectiveStatsScope, numbers],
  );
  const colRowDistances = useMemo(() => calculateColRowDistances(numbers), [numbers]);
  const topColRows = useMemo(() => {
    if (!separateColRows) return colRowDistances;

    return [
      ...colRowDistances.filter((item) => item.index < 3),
      ...colRowDistances.filter((item) => item.index >= 3),
    ];
  }, [colRowDistances, separateColRows]);
  const columnStats = useMemo(
    () => filterColumnDistances(calculateColumnDistances(numbers), columnMinimum),
    [columnMinimum, numbers],
  );
  const finishedLongs = useMemo(() => calculateFinishedLongs(numbers), [numbers]);
  const queueItems = useMemo(() => numbers.slice(-105).reverse(), [numbers]);
  const latestNumber = numbers.length > 0 ? numbers[numbers.length - 1] : null;
  const sixNumberSnapshot = useMemo(() => {
    const getMissDistanceBefore = (wi: number, startIndex: number) => {
      let distance = 0;
      for (let index = startIndex; index >= 0; index -= 1) {
        const value = numbers[index];
        if (isInChaseSixWindow(wi, value)) break;
        distance += 1;
      }
      return distance;
    };
    return Array.from({ length: 11 }, (_, wi) => {
      const start = chaseSixWindowStart(wi);
      const end = chaseSixWindowEnd(wi);
      const highlighted = latestNumber !== null && isInChaseSixWindow(wi, latestNumber);
      return {
        distance: getMissDistanceBefore(wi, numbers.length - 1),
        end,
        highlighted,
        label: `${start}-${end}`,
        previousDistance: highlighted ? getMissDistanceBefore(wi, numbers.length - 2) : null,
        start,
        wi,
      };
    });
  }, [latestNumber, numbers]);
  const threeNumberSnapshot = useMemo(() => {
    const latestStreet = latestNumber !== null ? streetOf(latestNumber) : -1;
    const getMissDistanceBefore = (wi: number, startIndex: number) => {
      let distance = 0;
      for (let index = startIndex; index >= 0; index -= 1) {
        if (streetOf(numbers[index]) === wi) break;
        distance += 1;
      }
      return distance;
    };
    return Array.from({ length: 12 }, (_, wi) => {
      const highlighted = latestStreet === wi;
      const start = chaseThreeStreetStart(wi);
      const end = chaseThreeStreetEnd(wi);
      return {
        distance: getMissDistanceBefore(wi, numbers.length - 1),
        end,
        highlighted,
        label: `${start}-${end}`,
        previousDistance: highlighted ? getMissDistanceBefore(wi, numbers.length - 2) : null,
        start,
        wi,
      };
    });
  }, [latestNumber, numbers]);
  const threeNumberDimmedSet = useMemo(() => {
    if (threeNumberDimCount === null) return new Set<number>();
    return new Set(
      [...threeNumberSnapshot]
        .sort((left, right) => right.distance - left.distance || left.wi - right.wi)
        .slice(0, threeNumberDimCount)
        .map((item) => item.wi),
    );
  }, [threeNumberDimCount, threeNumberSnapshot]);
  const groupBlockSnapshot = useMemo(() => {
    const groupOfNumber = (value: number) => value === 0 ? -1 : Math.floor((value - 1) / 12);
    const latestGroup = latestNumber !== null ? groupOfNumber(latestNumber) : -1;
    const getMissDistanceBefore = (gi: number, startIndex: number) => {
      let distance = 0;
      for (let index = startIndex; index >= 0; index -= 1) {
        if (groupOfNumber(numbers[index]) === gi) break;
        distance += 1;
      }
      return distance;
    };
    return Array.from({ length: 3 }, (_, gi) => {
      const highlighted = latestGroup === gi;
      const start = gi * 12 + 1;
      return {
        distance: getMissDistanceBefore(gi, numbers.length - 1),
        highlighted,
        label: `${start}-${start + 11}`,
        previousDistance: highlighted ? getMissDistanceBefore(gi, numbers.length - 2) : null,
        gi,
      };
    });
  }, [latestNumber, numbers]);
  const orderedSnapshotGroups = useMemo(() => {
    if (snapshotSortMode !== "group") return groupBlockSnapshot;
    return [...groupBlockSnapshot].sort((left, right) => left.distance - right.distance || left.gi - right.gi);
  }, [groupBlockSnapshot, snapshotSortMode]);
  const orderedSnapshotStreets = useMemo(() => {
    if (snapshotSortMode === "three") {
      return [...threeNumberSnapshot].sort((left, right) => left.distance - right.distance || left.wi - right.wi);
    }
    if (snapshotSortMode === "group") {
      return orderedSnapshotGroups.flatMap((group) =>
        threeNumberSnapshot.filter((street) => Math.floor(street.wi / 4) === group.gi),
      );
    }
    return threeNumberSnapshot;
  }, [orderedSnapshotGroups, snapshotSortMode, threeNumberSnapshot]);
  const rowBlockSnapshot = useMemo(() => {
    const latestRow = latestNumber !== null ? getRowIndex(latestNumber) : null;
    const getMissDistanceBefore = (ri: number, startIndex: number) => {
      let distance = 0;
      for (let index = startIndex; index >= 0; index -= 1) {
        if (getRowIndex(numbers[index]) === ri) break;
        distance += 1;
      }
      return distance;
    };
    return [2, 1, 0].map((ri) => {
      const highlighted = latestRow === ri;
      return {
        distance: getMissDistanceBefore(ri, numbers.length - 1),
        highlighted,
        label: `${ri + 1}行`,
        previousDistance: highlighted ? getMissDistanceBefore(ri, numbers.length - 2) : null,
        ri,
      };
    });
  }, [latestNumber, numbers]);
  const numberZoneData = useMemo(() => {
    if (!numberZoneOpen && !(statsViewOpen && statsTab === "numberZone")) return emptyNumberZoneData;
    const ONE_CIRCLE = 37;
    const circles: Record<string, number> = {
      "1": ONE_CIRCLE,
      "2": ONE_CIRCLE * 2,
      "3": ONE_CIRCLE * 3,
      "4": ONE_CIRCLE * 4,
      "5": ONE_CIRCLE * 5,
      "6": ONE_CIRCLE * 6,
    };

    const data: Record<number, { value: number; isLatest: boolean; prevDistance: number | null }> = {};

    for (let n = 0; n <= 36; n++) {
      let value: number;
      let prevDistance: number | null = null;

      if (numberZoneMode === "distance") {
        let dist = 0;
        let foundIdx = -1;
        for (let i = numbers.length - 1; i >= 0; i--) {
          if (numbers[i] === n) { foundIdx = i; break; }
          dist++;
        }
        value = dist;
        // For latest number: compute previous distance before this appearance
        if (n === latestNumber && foundIdx >= 0) {
          let prevDist = 0;
          for (let i = foundIdx - 1; i >= 0; i--) {
            if (numbers[i] === n) break;
            prevDist++;
          }
          prevDistance = prevDist;
        }
      } else if (numberZoneMode === "all") {
        value = numbers.filter((x) => x === n).length;
      } else {
        const windowSize = circles[numberZoneMode] || ONE_CIRCLE;
        const start = Math.max(0, numbers.length - windowSize);
        value = 0;
        for (let i = start; i < numbers.length; i++) {
          if (numbers[i] === n) value++;
        }
      }

      data[n] = { value, isLatest: latestNumber === n, prevDistance };
    }
    return data;
  }, [numbers, latestNumber, numberZoneMode, numberZoneOpen, statsViewOpen, statsTab]);

  // Compute trends FIRST (before hot/cold, used for tie-breaking)
  const numberZoneTrends = useMemo(() => {
    if (!numberZoneOpen && !(statsViewOpen && statsTab === "numberZone")) return emptyNumberZoneTrends;
    const ONE_CIRCLE = 37;
    const trends: Record<number, "up" | "down" | null> = {};

    for (let n = 0; n <= 36; n++) {
      if (numberZoneMode === "distance") {
        let currDist = 0;
        for (let i = numbers.length - 1; i >= 0; i--) {
          if (numbers[i] === n) break;
          currDist++;
        }
        const pastEnd = Math.max(0, numbers.length - 19);
        let pastDist = 0;
        for (let i = pastEnd; i >= 0; i--) {
          if (numbers[i] === n) break;
          pastDist++;
        }
        if (currDist < pastDist - 3) trends[n] = "up";
        else if (currDist > pastDist + 3) trends[n] = "down";
        else trends[n] = null;
      } else if (numberZoneMode === "all") {
        trends[n] = null;
      } else {
        const circles: Record<string, number> = { "1": ONE_CIRCLE, "2": ONE_CIRCLE * 2, "3": ONE_CIRCLE * 3, "5": ONE_CIRCLE * 5 };
        const ws = circles[numberZoneMode] || ONE_CIRCLE;
        const start = Math.max(0, numbers.length - ws);
        const isShort = ws <= 74; // 1圈、2圈用半劈算法

        if (isShort) {
          // Short window: split in half, compare second half vs first half
          const mid = start + Math.floor(ws / 2);
          let firstHalf = 0, secondHalf = 0;
          for (let i = start; i < mid; i++) { if (numbers[i] === n) firstHalf++; }
          for (let i = mid; i < numbers.length; i++) { if (numbers[i] === n) secondHalf++; }
          const diff = secondHalf - firstHalf;
          if (diff >= 2) {
            trends[n] = "up";
          } else if (diff <= -2) {
            trends[n] = "down";
          } else {
            trends[n] = null;
          }
        } else {
          // Long window: compare recent 1/3 vs earlier 2/3 by rate
          const recentLen = Math.min(Math.floor(ws / 3), 40);
          const recentStart = numbers.length - recentLen;
          let recentCount = 0, earlierCount = 0;
          for (let i = recentStart; i < numbers.length; i++) { if (numbers[i] === n) recentCount++; }
          for (let i = start; i < recentStart; i++) { if (numbers[i] === n) earlierCount++; }
          const recentRate = recentCount / recentLen;
          const earlierRate = earlierCount / Math.max(1, ws - recentLen);
          const ratio = earlierRate > 0 ? recentRate / earlierRate : (recentRate > 0 ? 999 : 1);
          if (ratio >= 1.5 && recentCount >= 2) {
            trends[n] = "up";
          } else if (ratio <= 0.5 && earlierCount >= 2) {
            trends[n] = "down";
          } else {
            trends[n] = null;
          }
        }
      }
    }
    return trends;
  }, [numbers, numberZoneMode, numberZoneOpen, statsViewOpen, statsTab]);

  const numberZoneHotCold = useMemo(() => {
    if (!numberZoneOpen && !(statsViewOpen && statsTab === "numberZone")) return emptyNumberZoneHotCold;
    const entries = Object.entries(numberZoneData)
      .map(([num, d]) => ({ num: Number(num), value: d.value }))
      .filter((e) => e.num !== 0);

    const asc = numberZoneMode === "distance";
    const sorted = [...entries].sort((a, b) => asc ? a.value - b.value : b.value - a.value);

    const hotNums = new Set<number>();
    const coldNums = new Set<number>();

    // Hot: pick top 5. If ties at position 5, prefer trending-up numbers.
    const hotPicked: Array<{ num: number; value: number; trend: string | null }> = [];
    for (let i = 0; i < sorted.length; i++) {
      const e = sorted[i];
      if (hotPicked.length < 5) {
        hotPicked.push({ ...e, trend: numberZoneTrends[e.num] });
      } else if (e.value === hotPicked[4].value) {
        // Tie at cutoff — only add if trending up AND we can swap out a non-trending-up
        const trend = numberZoneTrends[e.num];
        if (trend === "up") {
          // Check if any of the tied picks at cutoff are NOT trending up
          const tiedAtCutoff = hotPicked.filter(p => p.value === hotPicked[4].value);
          const nonUp = tiedAtCutoff.find(p => p.trend !== "up");
          if (nonUp) {
            hotPicked.splice(hotPicked.indexOf(nonUp), 1);
            hotPicked.push({ ...e, trend });
          }
        }
      } else {
        break;
      }
    }
    for (const p of hotPicked) hotNums.add(p.num);

    // Cold: pick bottom 5. If ties at position 5, exclude trending-up numbers.
    const coldPicked: Array<{ num: number; value: number; trend: string | null }> = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
      const e = sorted[i];
      if (coldPicked.length < 5) {
        coldPicked.push({ ...e, trend: numberZoneTrends[e.num] });
      } else if (e.value === coldPicked[4].value) {
        const trend = numberZoneTrends[e.num];
        // Only add if NOT trending up (keep only the truly cold)
        if (trend !== "up") {
          const tiedAtCutoff = coldPicked.filter(p => p.value === coldPicked[4].value);
          const upOne = tiedAtCutoff.find(p => p.trend === "up");
          if (upOne) {
            coldPicked.splice(coldPicked.indexOf(upOne), 1);
            coldPicked.push({ ...e, trend });
          }
        }
      } else {
        break;
      }
    }
    for (const p of coldPicked) coldNums.add(p.num);

    return { hot: hotNums, cold: coldNums };
  }, [numberZoneData, numberZoneMode, numberZoneOpen, numberZoneTrends, statsViewOpen, statsTab]);

  const renderGroupBlockDistance = (item: { distance: number; highlighted: boolean; previousDistance: number | null }) =>
    item.highlighted && item.previousDistance !== null ? (
      <span className="group-block-distance">({item.previousDistance})</span>
    ) : (
      <span className="group-block-distance">{item.distance}</span>
    );
  useEffect(() => {
    storage.loadCurrent().then(async (storedNumbers) => {
      const loadedNumbers = storedNumbers.filter(isRouletteNumber);
      const loadedRedoNumbers = loadCurrentRedoNumbers();
      let savedNumbers = loadedNumbers;
      if (currentSessionId) {
        const openedSession = (await storage.listSessions()).find((session) => session.id === currentSessionId);
        if (openedSession) {
          savedNumbers = openedSession.numbers.filter(isRouletteNumber);
        }
      }
      setNumbers(loadedNumbers);
      setRedoNumbers(loadedRedoNumbers);
      setLastSavedNumbers(savedNumbers);
      simulatorProgressRef.current = loadedNumbers.length;
      setLoaded(true);
    });
    storage.listSessions().then(setAllSavedSessions);
    storage.listCasinoTables().then(setCasinoTables);
    if (!localStorage.getItem(hotHistoryDataBenchmarkArchiveKey)) {
      localStorage.setItem(hotHistoryDataBenchmarkArchiveKey, JSON.stringify(hotHistoryDataArchiveBenchmark()));
    }
    if (!localStorage.getItem(quality124HistoryDataBenchmarkArchiveKey)) {
      localStorage.setItem(quality124HistoryDataBenchmarkArchiveKey, JSON.stringify(quality124HistoryDataArchiveBenchmark()));
    }
    if (!localStorage.getItem(chaseSixHistoryDataBenchmarkArchiveKey)) {
      localStorage.setItem(chaseSixHistoryDataBenchmarkArchiveKey, JSON.stringify(chaseSixHistoryDataArchiveBenchmark()));
    }
  }, []);

  useEffect(() => {
    if (loaded) {
      void storage.saveCurrent(numbers);
    }
  }, [loaded, numbers]);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem(currentRedoNumbersKey, JSON.stringify(redoNumbers));
    }
  }, [loaded, redoNumbers]);

  useEffect(() => {
    if (!loaded) return;
    const state: PersistedSimulatorState = {
      balance: simulatorBalance,
      bets: simulatorBets,
      betPlacements: simulatorBetPlacements,
      lastBets: simulatorLastBets,
      log: simulatorLog,
      selectedChip: simulatorSelectedChip,
    };
    localStorage.setItem(simulatorStateKey, JSON.stringify(state));
  }, [loaded, simulatorBalance, simulatorBetPlacements, simulatorBets, simulatorLastBets, simulatorLog, simulatorSelectedChip]);

  useEffect(() => {
    const updateDesktopViewport = () => setSimulatorDesktopViewportSize(getSimulatorViewportSize());
    const readSharedDisplay = () => {
      const shared = readDisplaySettings();
      setSimulateIPhone(shared.iphone);
      setSimulatorDeviceMode(shared.mode);
      setSimulatorAnimationSpeed(shared.speed);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === iphoneViewportKey || event.key === null) setSimulateIPhone(loadSimulateIPhone());
    };

    updateDesktopViewport();
    window.addEventListener("resize", updateDesktopViewport);
    window.addEventListener("storage", onStorage);
    window.addEventListener(displaySettingsEvent, readSharedDisplay);
    window.visualViewport?.addEventListener("resize", updateDesktopViewport);
    return () => {
      window.removeEventListener("resize", updateDesktopViewport);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(displaySettingsEvent, readSharedDisplay);
      window.visualViewport?.removeEventListener("resize", updateDesktopViewport);
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("android", !simulateIPhone && /android/i.test(navigator.userAgent));
    root.classList.toggle("iphone", simulateIPhone || /iphone/i.test(navigator.userAgent));
  }, [simulateIPhone]);

  useEffect(() => {
    const orientation = screen.orientation as (ScreenOrientation & {
      lock?: (mode: "portrait-primary") => Promise<void>;
    }) | undefined;

    if (!active || simulateIPhone || simulatorUsesDesktopLayout || typeof orientation?.lock !== "function") return;

    const lockPortrait = () => {
      void orientation.lock?.("portrait-primary").catch(() => undefined);
    };
    const lockWhenVisible = () => {
      if (document.visibilityState === "visible") lockPortrait();
    };

    lockPortrait();
    window.addEventListener("pointerdown", lockPortrait, { capture: true, once: true });
    document.addEventListener("visibilitychange", lockWhenVisible);
    return () => {
      window.removeEventListener("pointerdown", lockPortrait, { capture: true });
      document.removeEventListener("visibilitychange", lockWhenVisible);
    };
  }, [active, simulateIPhone, simulatorUsesDesktopLayout]);

  useEffect(() => {
    if (!active || simulateIPhone || simulatorUsesDesktopLayout) {
      setMobilePortraitFallbackRotation(null);
      return undefined;
    }

    const updateFallbackRotation = () => {
      setMobilePortraitFallbackRotation(detectMobilePortraitFallbackRotation());
    };
    const orientation = screen.orientation;

    updateFallbackRotation();
    window.addEventListener("orientationchange", updateFallbackRotation);
    window.addEventListener("resize", updateFallbackRotation);
    window.visualViewport?.addEventListener("resize", updateFallbackRotation);
    orientation?.addEventListener("change", updateFallbackRotation);
    return () => {
      window.removeEventListener("orientationchange", updateFallbackRotation);
      window.removeEventListener("resize", updateFallbackRotation);
      window.visualViewport?.removeEventListener("resize", updateFallbackRotation);
      orientation?.removeEventListener("change", updateFallbackRotation);
    };
  }, [active, simulateIPhone, simulatorUsesDesktopLayout]);

  useEffect(() => {
    const className = "mobile-portrait-fallback-active";
    const active = mobilePortraitFallbackRotation !== null;
    document.documentElement.classList.toggle(className, active);
    return () => document.documentElement.classList.remove(className);
  }, [mobilePortraitFallbackRotation]);

  useLayoutEffect(() => {
    if (!simulatorOpen || simulatorUsesDesktopLayout) {
      setSimulatorMobileRecentCount(10);
      return undefined;
    }

    const feed = simulatorBottomFeedRef.current;
    if (!feed) return undefined;

    const updateRecentCount = () => {
      const style = window.getComputedStyle(feed);
      const padding = (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0);
      const availableWidth = Math.max(0, feed.clientWidth - padding);
      const regularSize = Number.parseFloat(style.getPropertyValue("--sim-mobile-recent-size")) || 24;
      const latestSize = Number.parseFloat(style.getPropertyValue("--sim-mobile-latest-size")) || 32;
      const gap = Number.parseFloat(style.getPropertyValue("--sim-mobile-feed-gap")) || 0;
      const capacity = availableWidth >= latestSize
        ? 1 + Math.floor((availableWidth - latestSize) / (regularSize + gap))
        : 1;
      const nextCount = Math.max(1, capacity);
      setSimulatorMobileRecentCount((current) => current === nextCount ? current : nextCount);
    };

    updateRecentCount();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateRecentCount);
    observer?.observe(feed);
    window.addEventListener("resize", updateRecentCount);
    window.visualViewport?.addEventListener("resize", updateRecentCount);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateRecentCount);
      window.visualViewport?.removeEventListener("resize", updateRecentCount);
    };
  }, [mobilePortraitFallbackRotation, simulatorOpen, simulatorUsesDesktopLayout]);

  useLayoutEffect(() => {
    if (!queueExpanded) {
      setQueueExpandedMaxHeight(null);
      return;
    }

    const panel = queuePanelRef.current;
    const row = panel?.querySelector<HTMLElement>(".queue-row");
    if (!panel || !row) return;

    const panelStyle = window.getComputedStyle(panel);
    const rowStyle = window.getComputedStyle(row);
    const targetHeight = Number.parseFloat(panelStyle.getPropertyValue("--queue-expanded-target-height"));
    const rowHeight = Number.parseFloat(rowStyle.gridAutoRows);
    const rowGap = Number.parseFloat(rowStyle.rowGap) || 0;
    const verticalFrame =
      (Number.parseFloat(panelStyle.paddingTop) || 0) +
      (Number.parseFloat(panelStyle.paddingBottom) || 0) +
      (Number.parseFloat(panelStyle.borderTopWidth) || 0) +
      (Number.parseFloat(panelStyle.borderBottomWidth) || 0);

    if (!Number.isFinite(targetHeight) || !Number.isFinite(rowHeight) || rowHeight <= 0) {
      setQueueExpandedMaxHeight(null);
      return;
    }

    const fullRowCount = Math.max(1, Math.floor((targetHeight - verticalFrame + rowGap) / (rowHeight + rowGap)));
    const exactHeight = verticalFrame + fullRowCount * rowHeight + Math.max(0, fullRowCount - 1) * rowGap;
    setQueueExpandedMaxHeight((current) =>
      current !== null && Math.abs(current - exactHeight) < 0.1 ? current : exactHeight,
    );
  }, [queueExpanded, simulatorDesktopViewportSize.height, simulatorDesktopViewportSize.width, simulatorUsesDesktopLayout]);

  useEffect(() => {
    localStorage.setItem(simulatorDesktopAnalysisAspectKey, simulatorDesktopAnalysisAspect.toFixed(6));
  }, [simulatorDesktopAnalysisAspect]);

  useEffect(() => {
    if (!simulatorOpen || !simulatorUsesDesktopLayout) {
      setSimulatorDesktopScale(1);
      return undefined;
    }

    const updateScale = () => {
      const viewport = getSimulatorViewportSize();
      const analysisWidth = simulatorDesktopAnalysisOpen
          ? getSimulatorDesktopAnalysisWidth(
              viewport.width,
              viewport.height,
              simulatorDesktopAnalysisAspect,
            )
        : 0;
      const gamePaneWidth = simulatorDesktopAnalysisOpen
        ? Math.max(0, viewport.width - analysisWidth - simulatorDesktopSplitterLayoutWidth)
        : viewport.width;
      const availableWidth = Math.max(1, gamePaneWidth - simulatorDesktopViewportPadding);
      const availableHeight = Math.max(1, viewport.height - simulatorDesktopViewportPadding);
      const nextScale = Math.min(
        availableWidth / simulatorDesktopDesignWidth,
        availableHeight / simulatorDesktopDesignHeight,
      );
      setSimulatorDesktopScale(Number.isFinite(nextScale) && nextScale > 0 ? nextScale : 1);
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    window.addEventListener("orientationchange", updateScale);
    window.visualViewport?.addEventListener("resize", updateScale);
    return () => {
      window.removeEventListener("resize", updateScale);
      window.removeEventListener("orientationchange", updateScale);
      window.visualViewport?.removeEventListener("resize", updateScale);
    };
  }, [simulatorDesktopAnalysisAspect, simulatorDesktopAnalysisOpen, simulatorOpen, simulatorUsesDesktopLayout]);

  useEffect(() => {
    if (keyboardMode !== onlySupportedKeyboardMode) {
      setKeyboardMode(onlySupportedKeyboardMode);
      return;
    }
    localStorage.setItem(keyboardModeKey, keyboardMode);
  }, [keyboardMode]);

  useEffect(() => {
    void tryAutoLogin();
  }, []);

  useEffect(() => {
    localStorage.setItem(windowModeKey, windowMode);
    setStatsScope((current) => (statScopes.includes(current) ? current : statScopes[0]));
    setColRowScope((current) => (colRowScopes.includes(current) ? current : colRowScopes[0]));
    setRefineScope((current) => (colRowScopes.includes(current) ? current : colRowScopes[0]));
    setOtherScope((current) => (colRowScopes.includes(current) ? current : colRowScopes[0]));
    setFrequencyScopeIndex((current) => (current < frequencyScopes.length ? current : 0));
  }, [colRowScopes, frequencyScopes.length, statScopes, windowMode]);

  useEffect(() => {
    localStorage.setItem(colRowScopeKey, String(colRowScope));
  }, [colRowScope]);

  useEffect(() => {
    localStorage.setItem(refineScopeKey, String(refineScope));
  }, [refineScope]);

  useEffect(() => {
    localStorage.setItem(otherScopeKey, String(otherScope));
  }, [otherScope]);

  useEffect(() => {
    if (currentSessionId) {
      localStorage.setItem(currentSessionIdKey, currentSessionId);
    } else {
      localStorage.removeItem(currentSessionIdKey);
    }
  }, [currentSessionId]);

  useEffect(() => {
    const previousIndex = simulatorProgressRef.current;
    const nextIndex = numbers.length;
    if (previousIndex === nextIndex) return;
    simulatorProgressRef.current = nextIndex;

    const advancedBySimulatorPlay = simulatorRoundPop !== null
      && nextIndex === previousIndex + 1
      && numbers.at(-1) === simulatorRoundPop.result;
    if (!advancedBySimulatorPlay) {
      if (simulatorRoundPopTimerRef.current) {
        clearTimeout(simulatorRoundPopTimerRef.current);
        simulatorRoundPopTimerRef.current = null;
      }
      setSimulatorRoundPop(null);
    }
    setSimulatorBets([]);
    setSimulatorBetPlacements([]);

    const currentRoundLog = simulatorLog.find((item) => item.round === nextIndex);
    const latestCompletedLog = simulatorLog
      .filter((item) => item.round <= nextIndex)
      .sort((left, right) => right.round - left.round)[0];
    setSimulatorBalance(latestCompletedLog?.balanceAfter ?? 0);
    setSimulatorLastBets(currentRoundLog?.bets.map((bet) => ({ ...bet, numbers: [...bet.numbers] })) ?? []);
  }, [numbers.length, simulatorBets.length, simulatorLog, simulatorTotalStake]);

  useEffect(() => {
    if (simulatorAutoCountdownTimerRef.current) {
      clearInterval(simulatorAutoCountdownTimerRef.current);
      simulatorAutoCountdownTimerRef.current = null;
    }

    if (!simulatorAutoRunning) {
      simulatorAutoRunningRef.current = false;
      setSimulatorAutoCountdown(simulatorAutoCountdownSeconds);
      return undefined;
    }

    if (simulatorRoundPop) {
      setSimulatorAutoCountdown(0);
      return undefined;
    }

    if (simulatorNextNumber === null) {
      simulatorAutoRunningRef.current = false;
      setSimulatorAutoRunning(false);
      setSimulatorAutoCountdown(simulatorAutoCountdownSeconds);
      return undefined;
    }

    const deadline = Date.now() + simulatorAutoCountdownSeconds * 1000;
    setSimulatorAutoCountdown(simulatorAutoCountdownSeconds);
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSimulatorAutoCountdown(remaining);
      if (remaining > 0) return;

      clearInterval(timer);
      if (simulatorAutoCountdownTimerRef.current === timer) {
        simulatorAutoCountdownTimerRef.current = null;
      }
      if (!simulatorAutoRunningRef.current) return;
      if (!simulatorAutoSettleRef.current()) {
        simulatorAutoRunningRef.current = false;
        setSimulatorAutoRunning(false);
        setSimulatorAutoCountdown(simulatorAutoCountdownSeconds);
      }
    }, 250);
    simulatorAutoCountdownTimerRef.current = timer;

    return () => {
      clearInterval(timer);
      if (simulatorAutoCountdownTimerRef.current === timer) {
        simulatorAutoCountdownTimerRef.current = null;
      }
    };
  }, [simulatorAutoRunning, simulatorIndex, simulatorNextNumber, simulatorRoundPop]);

  useEffect(() => {
    if (predictionTab === "cold" || predictionTab === "overview") {
      setPredictionTab("hotNumber");
      localStorage.setItem("londoner.predictionTab", "hotNumber");
    }
  }, [predictionTab]);

  useEffect(() => {
    if (!canUsePreferredNumber && predictionTab === "preferredNumber") {
      setPredictionTab("hotNumber");
      localStorage.setItem("londoner.predictionTab", "hotNumber");
    }
  }, [canUsePreferredNumber, predictionTab]);

  useEffect(() => {
    if (!canUseQuality124 && predictionTab === "quality124") {
      setPredictionTab("hotNumber");
      localStorage.setItem("londoner.predictionTab", "hotNumber");
    }
  }, [canUseQuality124, predictionTab]);

  useEffect(() => {
    if (!canUseSmartSignals && predictionWindowOpen) {
      setPredictionWindowOpen(false);
    }
  }, [canUseSmartSignals, predictionWindowOpen]);

  useEffect(() => {
    if (!canUseSimulator && simulatorOpen) {
      setSimulatorOpen(false);
    }
  }, [canUseSimulator, simulatorOpen]);

  useEffect(() => {
    const handleSimulatorShortcut = (event: KeyboardEvent) => {
      if (!active || !canUseSimulator || event.key !== "F12") return;
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
        return;
      }
      event.preventDefault();
      if (simulatorOpen) {
        if (simulatorUsesDesktopLayout && !simulatorDesktopAnalysisOpen) {
          setSimulatorDesktopAnalysisOpen(true);
        }
        setSimulatorOpen(false);
      } else {
        setSimulatorDesktopAnalysisOpen(true);
        setSimulatorOpen(true);
      }
    };

    window.addEventListener("keydown", handleSimulatorShortcut);
    return () => window.removeEventListener("keydown", handleSimulatorShortcut);
  }, [active, canUseSimulator, simulatorDesktopAnalysisOpen, simulatorOpen, simulatorUsesDesktopLayout]);

  useEffect(() => {
    if (!active) stopSimulatorAutoPlay();
  }, [active]);

  useEffect(() => () => {
    if (simulatorRoundPopTimerRef.current) {
      clearTimeout(simulatorRoundPopTimerRef.current);
    }
    if (simulatorAutoCountdownTimerRef.current) {
      clearInterval(simulatorAutoCountdownTimerRef.current);
    }
  }, []);

  useEffect(() => {
    if (!shotViewOpen) {
      stopShotCamera();
      return undefined;
    }
    void startShotCamera();
    return () => stopShotCamera();
  }, [shotViewOpen]);

  function stopShotCamera() {
    if (shotStreamRef.current) {
      shotStreamRef.current.getTracks().forEach((track) => track.stop());
      shotStreamRef.current = null;
    }
    if (shotVideoRef.current) {
      shotVideoRef.current.srcObject = null;
    }
  }

  async function startShotCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setShotStatus("Finding function is not ready.");
      return;
    }
    setShotBusy(true);
    setShotStatus("Requesting permission...");
    try {
      stopShotCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          aspectRatio: { ideal: 16 / 9 },
          facingMode: { ideal: "environment" },
          height: { min: 1080, ideal: 2160 },
          width: { min: 1920, ideal: 3840 },
        },
      });
      shotStreamRef.current = stream;
      const video = shotVideoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }
      setShotStatus("Camera is active. Preview is hidden.");
    } catch (error) {
      stopShotCamera();
      const message = error instanceof Error ? error.message : "Unknown error";
      setShotStatus(`Camera failed: ${message}`);
    } finally {
      setShotBusy(false);
    }
  }

  function closeShotView() {
    stopShotCamera();
    setShotViewOpen(false);
    setShotBusy(false);
  }

  function captureShot() {
    const video = shotVideoRef.current;
    if (!video || !shotStreamRef.current || video.readyState < 2) {
      setShotStatus("Camera is not ready.");
      return;
    }
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setShotStatus("Unable to create capture canvas.");
      return;
    }
    ctx.drawImage(video, 0, 0, width, height);
    setShotBusy(true);
    canvas.toBlob((blob) => {
      setShotBusy(false);
      if (!blob) {
        setShotStatus("Image generation failed.");
        return;
      }
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `shot-${timestamp}.jpg`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setShotCount((value) => value + 1);
      setShotStatus(`Saved: ${filename}`);
    }, "image/jpeg", 0.92);
  }

  function openPredictionWindow() {
    if (!canUseSmartSignals) return;
    if (predictionTab === "overview") {
      setPredictionTab("hotNumber");
      localStorage.setItem("londoner.predictionTab", "hotNumber");
    }
    setPredictionWindowOpen(true);
  }

  function openSnapshotFromDock() {
    setStatsTab("numberZone");
    setNumberZoneSubTab("snapshot");
    setStatsViewOpen(true);
  }

  function getSimulatorBetAmount(kind: SimulatorBetKind, betNumbers: readonly RouletteNumber[]) {
    const key = simulatorBetKey(kind, betNumbers);
    const visibleBets = simulatorRoundPop?.bets ?? simulatorBets;
    return visibleBets.find((item) => item.key === key)?.amount ?? 0;
  }

  function getSimulatorTableChipClass(amount: number) {
    for (let index = simulatorChips.length - 1; index >= 0; index -= 1) {
      const denomination = simulatorChips[index];
      if (amount >= denomination) return `sim-table-chip-${denomination}`;
    }
    return `sim-table-chip-${simulatorChips[0]}`;
  }

  function renderSimulatorTableChip(amount: number, betNumbers: readonly RouletteNumber[]) {
    const roundClass = simulatorRoundPop
      ? betNumbers.includes(simulatorRoundPop.result)
        ? " sim-table-chip-round-hit"
        : " sim-table-chip-round-miss"
      : "";
    return amount > 0 ? (
      <span className={`sim-table-chip ${getSimulatorTableChipClass(amount)}${roundClass}`}>
        <span className="sim-table-chip-text">{amount}</span>
      </span>
    ) : null;
  }

  function renderSimulatorChip(kind: SimulatorBetKind, betNumbers: readonly RouletteNumber[]) {
    return renderSimulatorTableChip(getSimulatorBetAmount(kind, betNumbers), betNumbers);
  }

  function clearSimulatorAutoCountdownTimer() {
    if (!simulatorAutoCountdownTimerRef.current) return;
    clearInterval(simulatorAutoCountdownTimerRef.current);
    simulatorAutoCountdownTimerRef.current = null;
  }

  function startSimulatorAutoPlay() {
    if (simulatorAutoRunningRef.current || simulatorAutoRunning || simulatorRoundPop) return;
    if (simulatorNextNumber === null) {
      setNoticeDialog({ title: "模拟", message: "当前数据已经回放结束。" });
      return;
    }
    simulatorAutoRunningRef.current = true;
    setSimulatorAutoCountdown(simulatorAutoCountdownSeconds);
    setSimulatorAutoRunning(true);
  }

  function stopSimulatorAutoPlay() {
    if (!simulatorAutoRunningRef.current && !simulatorAutoRunning) return;
    simulatorAutoRunningRef.current = false;
    clearSimulatorAutoCountdownTimer();
    setSimulatorAutoRunning(false);
    setSimulatorAutoCountdown(simulatorAutoCountdownSeconds);
  }

  function clearSimulatorRoundState(nextProgress = numbers.length) {
    simulatorAutoRunningRef.current = false;
    clearSimulatorAutoCountdownTimer();
    setSimulatorAutoRunning(false);
    setSimulatorAutoCountdown(simulatorAutoCountdownSeconds);
    if (simulatorRoundPopTimerRef.current) {
      clearTimeout(simulatorRoundPopTimerRef.current);
      simulatorRoundPopTimerRef.current = null;
    }
    simulatorProgressRef.current = nextProgress;
    setSimulatorBalance(0);
    setSimulatorBets([]);
    setSimulatorBetPlacements([]);
    setSimulatorLastBets([]);
    setSimulatorLog([]);
    setSimulatorRoundPop(null);
    setSimulatorDetailOpen(false);
    setSimulatorRecentOpen(false);
    localStorage.removeItem(simulatorStateKey);
  }

  function resetSimulator() {
    clearSimulatorRoundState(0);
    if (numbers.length > 0) {
      setRedoNumbers([...redoNumbers, ...numbers.slice().reverse()]);
      setNumbers([]);
    }
  }

  function confirmSimulatorBettingReset() {
    if (simulatorAutoRunning) return;
    setConfirmDialog({
      appearance: "simulator-game",
      title: "请确认",
      message: "是否要重置投注？",
      confirmFirst: true,
      confirmText: "是",
      cancelText: "否",
      onConfirm: () => clearSimulatorRoundState(numbers.length),
    });
  }

  function handleSimulatorStatusPointerUp(key: string, event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    const now = Date.now();
    const previous = simulatorStatusTapRef.current;
    if (previous?.key === key && now - previous.at <= 420) {
      simulatorStatusTapRef.current = null;
      confirmSimulatorBettingReset();
      return;
    }
    simulatorStatusTapRef.current = { at: now, key };
  }

  function addSimulatorBetBatch(bets: readonly Omit<SimulatorBet, "id">[]) {
    if (simulatorRoundPop) return;
    const additions = bets.filter((bet) => bet.amount > 0 && bet.numbers.length > 0);
    if (additions.length === 0) return;
    simulatorBetActionIdRef.current += 1;
    const actionId = simulatorBetActionIdRef.current;
    const total = additions.reduce((sum, bet) => sum + bet.amount, 0);
    setSimulatorBalance((value) => value - total);
    setSimulatorBetPlacements((items) => [
      ...items,
      ...additions.map((bet) => ({ actionId, amount: bet.amount, key: bet.key })),
    ]);
    setSimulatorBets((items) => {
      let next = items;
      additions.forEach((bet) => {
        const existingIndex = next.findIndex((item) => item.key === bet.key);
        if (existingIndex >= 0) {
          next = next.map((item, index) =>
            index === existingIndex ? { ...item, amount: item.amount + bet.amount } : item,
          );
          return;
        }
        simulatorBetIdRef.current += 1;
        next = [
          ...next,
          {
            ...bet,
            id: simulatorBetIdRef.current,
            numbers: [...bet.numbers],
          },
        ];
      });
      return next;
    });
  }

  function placeSimulatorBet(kind: SimulatorBetKind, label: string, betNumbers: readonly RouletteNumber[], payout: number) {
    if (betNumbers.length === 0) return;
    const key = simulatorBetKey(kind, betNumbers);
    addSimulatorBetBatch([{
      amount: simulatorSelectedChip,
      key,
      kind,
      label,
      numbers: [...betNumbers],
      payout,
    }]);
  }

  function placeSimulatorCallBet(definition: SimulatorCallBetDefinition) {
    addSimulatorBetBatch(definition.parts.flatMap((part) => (
      Array.from({ length: part.units }, () => ({
        amount: simulatorSelectedChip,
        key: simulatorBetKey(part.kind, part.numbers),
        kind: part.kind,
        label: part.label,
        numbers: [...part.numbers],
        payout: part.payout,
      }))
    )));
  }

  function placeSimulatorNeighbourBet(value: RouletteNumber) {
    const neighbours = simulatorWheelNeighbours(value);
    addSimulatorBetBatch(neighbours.map((number) => ({
      amount: simulatorSelectedChip,
      key: simulatorBetKey("straight", [number]),
      kind: "straight",
      label: `邻号 ${value} / ${number}`,
      numbers: [number],
      payout: 35,
    })));
  }

  function repeatSimulatorLastBets() {
    if (simulatorLastBets.length === 0) return;
    addSimulatorBetBatch(simulatorLastBets.map((bet) => ({
      amount: bet.amount,
      key: bet.key,
      kind: bet.kind,
      label: bet.label,
      numbers: [...bet.numbers],
      payout: bet.payout,
    })));
  }

  function doubleSimulatorBets() {
    if (simulatorBets.length === 0) return;
    addSimulatorBetBatch(simulatorBets.map((bet) => ({
      amount: bet.amount,
      key: bet.key,
      kind: bet.kind,
      label: bet.label,
      numbers: [...bet.numbers],
      payout: bet.payout,
    })));
  }

  function handleSimulatorNumberClick(value: RouletteNumber) {
    placeSimulatorBet("straight", `单号 ${value}`, [value], 35);
  }

  function handleSimulatorTableClick(event: {
    clientX: number;
    clientY: number;
    currentTarget: HTMLDivElement;
    preventDefault: () => void;
    stopPropagation: () => void;
    target: EventTarget | null;
  }) {
    const targetElement = event.target instanceof Element ? event.target : null;
    if (targetElement?.closest(".sim-table-side-action")) {
      return;
    }
    if (targetElement?.closest(".simulator-no-bet-zone")) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const x = event.clientX;
    const y = event.clientY;
    const isNoBetZoneClick = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(".simulator-no-bet-zone")).some((element) => {
      const rect = element.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    });
    if (isNoBetZoneClick) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const directBetElement = targetElement?.closest<HTMLElement>("[data-sim-kind]");
    const directKind = directBetElement?.dataset.simKind as SimulatorBetKind | undefined;
    const directHotspot = targetElement?.closest<HTMLElement>(".sim-hotspot, .sim-zero-trio-spot, .sim-zero-first-four-spot");
    if (directBetElement && directHotspot === directBetElement && (directKind === "street" || directKind === "six")) {
      const label = directBetElement.dataset.simLabel;
      const payout = Number.parseInt(directBetElement.dataset.simPayout ?? "", 10);
      const betNumbers = simulatorDecodeNumbers(directBetElement.dataset.simNumbers);
      if (label && Number.isFinite(payout) && betNumbers.length > 0) {
        event.preventDefault();
        event.stopPropagation();
        placeSimulatorBet(directKind, label, betNumbers, payout);
        return;
      }
    }

    let allowDozenLineOnly = false;
    const largeBetHit = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-sim-kind="dozen"], [data-sim-kind="outside"]')).find((element) => {
      const rect = element.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    });
    if (largeBetHit) {
      const kind = largeBetHit.dataset.simKind as SimulatorBetKind | undefined;
      const rect = largeBetHit.getBoundingClientRect();
      const localX = (x - rect.left) / rect.width;
      const localY = (y - rect.top) / rect.height;
      const label = largeBetHit.dataset.simLabel;
      const payout = Number.parseInt(largeBetHit.dataset.simPayout ?? "", 10);
      const betNumbers = simulatorDecodeNumbers(largeBetHit.dataset.simNumbers);
      const isDozen = kind === "dozen";
      const inDozenLineReserve = isDozen && localY <= 0.4;
      const inCenter =
        localX >= 0.18 &&
        localX <= 0.82 &&
        (isDozen ? localY >= 0.42 && localY <= 0.82 : localY >= 0.22 && localY <= 0.78);

      if (inCenter && kind && label && Number.isFinite(payout) && betNumbers.length > 0) {
        event.preventDefault();
        event.stopPropagation();
        placeSimulatorBet(kind, label, betNumbers, payout);
        return;
      }

      if (inDozenLineReserve) {
        allowDozenLineOnly = true;
      } else {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    }

    if (directBetElement && directKind === "row") {
      const label = directBetElement.dataset.simLabel;
      const payout = Number.parseInt(directBetElement.dataset.simPayout ?? "", 10);
      const betNumbers = simulatorDecodeNumbers(directBetElement.dataset.simNumbers);
      if (label && Number.isFinite(payout) && betNumbers.length > 0) {
        event.preventDefault();
        event.stopPropagation();
        placeSimulatorBet(directKind, label, betNumbers, payout);
        return;
      }
    }
    type Candidate = {
      kind: SimulatorBetKind;
      label: string;
      numbers: RouletteNumber[];
      payout: number;
      weight: number;
      x: number;
      y: number;
    };
    const attractionByKind: Record<SimulatorBetKind, number> = {
      straight: 1,
      split: 1.26,
      corner: 1.42,
      street: 1.5,
      six: 1.5,
      "first-four": 1.62,
      "zero-trio": 1.45,
      dozen: 1.12,
      row: 1.12,
      outside: 1.12,
    };
    const candidates = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-sim-kind]")).flatMap<Candidate>((element) => {
      const kind = element.dataset.simKind as SimulatorBetKind | undefined;
      const label = element.dataset.simLabel;
      const payout = Number.parseInt(element.dataset.simPayout ?? "", 10);
      const numbers = simulatorDecodeNumbers(element.dataset.simNumbers);
      const rect = element.getBoundingClientRect();
      if (!kind || !label || !Number.isFinite(payout) || numbers.length === 0 || rect.width <= 0 || rect.height <= 0) {
        return [];
      }
      return [{
        kind,
        label,
        numbers,
        payout,
        weight: attractionByKind[kind] ?? 1,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      }];
    });

    const streetLine = candidates.filter((item) => item.kind === "street");
    if (streetLine.length >= 2) {
      const firstStreet = streetLine[0];
      const lastStreet = streetLine[streetLine.length - 1];
      const axisX = lastStreet.x - firstStreet.x;
      const axisY = lastStreet.y - firstStreet.y;
      const axisLength = Math.hypot(axisX, axisY);
      if (axisLength > 1) {
        const unitX = axisX / axisLength;
        const unitY = axisY / axisLength;
        const projectedStreets = streetLine
          .map((item) => ({ item, t: (item.x - firstStreet.x) * unitX + (item.y - firstStreet.y) * unitY }))
          .sort((left, right) => left.t - right.t);
        const projectedSixes = candidates
          .filter((item) => item.kind === "six")
          .map((item) => ({ item, t: (item.x - firstStreet.x) * unitX + (item.y - firstStreet.y) * unitY }))
          .sort((left, right) => left.t - right.t);
        const gaps = projectedStreets.slice(1).map((item, index) => item.t - projectedStreets[index].t).filter((gap) => gap > 1);
        const spacing = gaps.sort((left, right) => left - right)[Math.floor(gaps.length / 2)] ?? 0;
        if (spacing > 1) {
          const baseT = projectedStreets[0].t;
          const clickT = (x - firstStreet.x) * unitX + (y - firstStreet.y) * unitY;
          const clickP = Math.abs((x - firstStreet.x) * -unitY + (y - firstStreet.y) * unitX);
          const bottomBand = allowDozenLineOnly
            ? Math.max(28, Math.min(64, spacing * 0.48))
            : Math.max(18, Math.min(42, spacing * 0.32));
          if (clickP <= bottomBand) {
            const normalized = (clickT - baseT) / spacing;
            const firstFourCandidate = candidates.find((item) => item.kind === "first-four");
            let bottomChoice: Candidate | null = null;
            if (normalized < -0.3 && normalized > -0.85 && firstFourCandidate) {
              bottomChoice = firstFourCandidate;
            } else {
              const streetIndex = Math.round(normalized);
              const streetDistance = Math.abs(normalized - streetIndex);
              const streetTolerance = allowDozenLineOnly ? 0.46 : 0.3;
              if (streetIndex >= 0 && streetIndex < projectedStreets.length && streetDistance <= streetTolerance) {
                bottomChoice = projectedStreets[streetIndex].item;
              } else {
                const sixIndex = Math.round(normalized - 0.5);
                const sixDistance = Math.abs(normalized - (sixIndex + 0.5));
                const sixTolerance = allowDozenLineOnly ? 0.18 : 0.32;
                if (sixIndex >= 0 && sixIndex < projectedSixes.length && sixDistance <= sixTolerance) {
                  bottomChoice = projectedSixes[sixIndex].item;
                }
              }
            }
            if (bottomChoice) {
              event.preventDefault();
              event.stopPropagation();
              placeSimulatorBet(bottomChoice.kind, bottomChoice.label, bottomChoice.numbers, bottomChoice.payout);
              return;
            }
          }
        }
      }
    }

    if (allowDozenLineOnly) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const globalCandidates = candidates.filter((item) => item.kind !== "street" && item.kind !== "six" && item.kind !== "first-four");
    const nearest = globalCandidates.reduce<{ item: Candidate | null; distance: number }>(
      (best, item) => {
        const distance = ((item.x - x) ** 2 + (item.y - y) ** 2) / (item.weight ** 2);
        return distance < best.distance ? { item, distance } : best;
      },
      { item: null, distance: Number.POSITIVE_INFINITY },
    ).item;

    if (!nearest) return;
    event.preventDefault();
    event.stopPropagation();
    placeSimulatorBet(nearest.kind, nearest.label, nearest.numbers, nearest.payout);
  }

  function clearSimulatorBets() {
    if (simulatorRoundPop || simulatorBets.length === 0) return;
    setSimulatorBalance((value) => value + simulatorTotalStake);
    setSimulatorBets([]);
    setSimulatorBetPlacements([]);
  }

  function undoSimulatorBet() {
    if (simulatorRoundPop) return;
    const lastPlacement = simulatorBetPlacements.at(-1);
    if (!lastPlacement) return;
    const placements = lastPlacement.actionId === undefined
      ? [lastPlacement]
      : simulatorBetPlacements.filter((placement) => placement.actionId === lastPlacement.actionId);
    const refundByKey = new Map<string, number>();
    placements.forEach((placement) => {
      refundByKey.set(placement.key, (refundByKey.get(placement.key) ?? 0) + placement.amount);
    });
    const refund = placements.reduce((sum, placement) => sum + placement.amount, 0);
    setSimulatorBalance((value) => value + refund);
    setSimulatorBetPlacements((items) => (
      lastPlacement.actionId === undefined
        ? items.slice(0, -1)
        : items.filter((placement) => placement.actionId !== lastPlacement.actionId)
    ));
    setSimulatorBets((items) => items.flatMap((item) => {
      const nextAmount = item.amount - (refundByKey.get(item.key) ?? 0);
      return nextAmount > 0 ? [{ ...item, amount: nextAmount }] : [];
    }));
  }

  function applySimulatorJumpTo200() {
    if (simulatorAutoRunning) return;
    const targetIndex = 200;
    setSimulatorBets([]);
    setSimulatorBetPlacements([]);
    setSimulatorRoundPop(null);
    setNumbers(simulatorNumbers.slice(0, targetIndex));
    setRedoNumbers(simulatorNumbers.slice(targetIndex).reverse());
  }

  function jumpSimulatorTo200() {
    if (simulatorAutoRunning) return;
    if (simulatorNumbers.length < 200 || simulatorIndex === 200) return;
    const goingForward = simulatorIndex < 200;
    setConfirmDialog({
      appearance: "simulator-game",
      title: "请确认",
      message: goingForward
        ? "是否要前进到第200个号码？"
        : "是否要后退到第200个号码，200个号码之后的投注信息将清空",
      confirmText: "确定",
      onConfirm: applySimulatorJumpTo200,
    });
  }

  function settleSimulatorRound(): boolean {
    if (simulatorRoundPop) return false;
    if (simulatorNextNumber === null) {
      setNoticeDialog({ title: "模拟", message: "当前数据已经回放结束。" });
      return false;
    }
    const winReturn = simulatorBets.reduce(
      (sum, bet) => sum + (bet.numbers.includes(simulatorNextNumber) ? bet.amount * (bet.payout + 1) : 0),
      0,
    );
    const stake = simulatorTotalStake;
    const net = winReturn - stake;
    const balanceBefore = simulatorBalance + stake;
    const nextBalance = simulatorBalance + winReturn;
    const settledBets = simulatorBets.map((bet) => ({ ...bet, numbers: [...bet.numbers] }));
    setSimulatorLastBets(settledBets);
    const popId = keyPopIdRef.current++;
    setSimulatorRoundPop({
      balanceBeforePayout: simulatorBalance,
      bets: settledBets,
      id: popId,
      net,
      previousRoundStake: simulatorCurrentRoundLog?.stake ?? 0,
      previousRoundWinReturn: simulatorCurrentRoundLog?.winReturn ?? 0,
      result: simulatorNextNumber,
      stake,
      totalBetAmountBeforeSettle: simulatorTotalBetAmount,
      winReturn,
    });
    if (simulatorRoundPopTimerRef.current) {
      clearTimeout(simulatorRoundPopTimerRef.current);
    }
    simulatorRoundPopTimerRef.current = setTimeout(() => {
      setSimulatorRoundPop((current) => (current?.id === popId ? null : current));
      simulatorRoundPopTimerRef.current = null;
    }, simulatorSettlementDurationMs);
    setSimulatorBalance(nextBalance);
    setSimulatorLog((items) => replaceSimulatorLogRound(items, {
        balanceBefore,
        balanceAfter: nextBalance,
        bets: settledBets,
        net,
        result: simulatorNextNumber,
        round: numbers.length + 1,
        stake,
        winReturn,
      }));
    setSimulatorBets([]);
    setSimulatorBetPlacements([]);
    setNumbers([...numbers, simulatorNextNumber]);
    setRedoNumbers(redoNumbers.slice(0, -1));
    return true;
  }

  simulatorAutoSettleRef.current = settleSimulatorRound;

  let audioCtx: AudioContext | null = null;
  function playKeySound() {
    if (!audioCtx) audioCtx = new AudioContext();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1800, now);
    osc.frequency.exponentialRampToValueAtTime(500, now + 0.022);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  function addNumber(value: RouletteNumber) {
    playKeySound();
    const next = [...numbers, value];

    // Force key pop to render immediately before heavy computation
    const popId = keyPopIdRef.current++;
    flushSync(() => {
      setKeyPops(prev => [...prev, { id: popId, value }]);
    });

    setNumbers(next);
    setRedoNumbers([]);
  }

  const digitInputRef = useRef(digitInput);
  digitInputRef.current = digitInput;

  function appendDigitInput(value: number) {
    const current = digitInputRef.current;
    if (current.length >= 2) return;
    const next = `${current}${value}`;
    const parsed = Number(next);
    if ((next.length === 1 && (parsed === 0 || parsed >= 4)) || (next.length === 2 && isRouletteNumber(parsed))) {
      window.setTimeout(() => {
        addNumber(parsed);
        setDigitInput("");
      }, 100);
    }
    setDigitInput(next);
  }

  const digitInputInvalid = useMemo(() => {
    if (digitInput.length === 0) return false;
    const n = Number(digitInput);
    return !Number.isNaN(n) && (n < 0 || n > 36);
  }, [digitInput]);

  function submitDigitInput() {
    const value = Number(digitInput);
    if (!/^\d{1,2}$/.test(digitInput) || !isRouletteNumber(value)) {
      return;
    }
    addNumber(value);
    setDigitInput("");
  }

  function switchKeyboardMode() {
    setKeyboardMode(onlySupportedKeyboardMode);
  }

  function undo() {
    if (simulatorAutoRunning) return;
    const removed = numbers.at(-1);
    if (removed === undefined) return;

    setNumbers(numbers.slice(0, -1));
    setRedoNumbers([...redoNumbers, removed]);
  }
  function redo() {
    if (simulatorAutoRunning) return;
    const restored = redoNumbers.at(-1);
    if (restored === undefined) return;

    setNumbers([...numbers, restored]);
    setRedoNumbers(redoNumbers.slice(0, -1));
  }
  function undoAll() {
    if (simulatorAutoRunning) return;
    if (numbers.length === 0) return;
    setConfirmDialog({
      title: "长退",
      message: `确定要退回全部 ${numbers.length} 个数字吗？`,
      confirmText: "确定退回",
      onConfirm: () => {
        setRedoNumbers([...redoNumbers, ...numbers.slice().reverse()]);
        setNumbers([]);
      },
    });
  }
  function redoAll() {
    if (simulatorAutoRunning) return;
    if (redoNumbers.length === 0) return;
    setConfirmDialog({
      title: "长进",
      message: `确定要恢复全部 ${redoNumbers.length} 个数字吗？`,
      confirmText: "确定恢复",
      onConfirm: () => {
        setNumbers([...numbers, ...redoNumbers.slice().reverse()]);
        setRedoNumbers([]);
      },
    });
  }
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function startLongPress(action: () => void) {
    longPressTimer.current = setTimeout(action, 600);
  }
  function cancelLongPress() {
    if (longPressTimer.current) { clearTimeout(longPressTimer.current); longPressTimer.current = null; }
  }

  async function refreshSessions() {
    const list = await storage.listSessions();
    setSessions(list);
    setAllSavedSessions(list);
  }

  async function refreshQuality124LocalHistoryBenchmark() {
    const startedAt = performance.now();
    flushSync(() => {
      setQuality124LocalHistoryLoading(true);
      setQuality124LocalHistoryError("");
    });
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const savedSessions = await storage.listSessions();
      setSessions(savedSessions);
      setAllSavedSessions(savedSessions);
      const benchmark = calculateQuality124SavedBenchmark(savedSessions, currentSessionId, {
        minSessionTime: hotLocalHistoryStartTime,
      });
      const elapsed = performance.now() - startedAt;
      if (elapsed < 350) {
        await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
      }
      localStorage.setItem(quality124LocalHistoryBenchmarkKey, JSON.stringify(benchmark));
      setQuality124LocalHistoryBenchmark(benchmark);
    } catch (error) {
      setQuality124LocalHistoryError(error instanceof Error ? error.message : "计算失败");
    } finally {
      setQuality124LocalHistoryLoading(false);
    }
  }

  async function refreshQuality124Recent10Benchmark() {
    const startedAt = performance.now();
    flushSync(() => {
      setQuality124Recent10Loading(true);
      setQuality124Recent10Error("");
    });
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const savedSessions = await storage.listSessions();
      setSessions(savedSessions);
      setAllSavedSessions(savedSessions);
      const benchmark = calculateQuality124SavedBenchmark(savedSessions, currentSessionId, {
        maxSessions: 10,
      });
      const elapsed = performance.now() - startedAt;
      if (elapsed < 350) {
        await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
      }
      localStorage.setItem(quality124Recent10BenchmarkKey, JSON.stringify(benchmark));
      setQuality124Recent10Benchmark(benchmark);
    } catch (error) {
      setQuality124Recent10Error(error instanceof Error ? error.message : "计算失败");
    } finally {
      setQuality124Recent10Loading(false);
    }
  }

  async function refreshChaseSixLocalHistoryBenchmark() {
    const startedAt = performance.now();
    flushSync(() => {
      setChaseSixLocalHistoryLoading(true);
      setChaseSixLocalHistoryError("");
    });
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const savedSessions = await storage.listSessions();
      setSessions(savedSessions);
      setAllSavedSessions(savedSessions);
      const benchmark = calculateChaseSixSavedBenchmark(savedSessions, currentSessionId, {
        minSessionTime: hotLocalHistoryStartTime,
      });
      const elapsed = performance.now() - startedAt;
      if (elapsed < 350) {
        await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
      }
      localStorage.setItem(chaseSixLocalHistoryBenchmarkKey, JSON.stringify(benchmark));
      setChaseSixLocalHistoryBenchmark(benchmark);
    } catch (error) {
      setChaseSixLocalHistoryError(error instanceof Error ? error.message : "计算失败");
    } finally {
      setChaseSixLocalHistoryLoading(false);
    }
  }

  async function refreshChaseSixRecent10Benchmark() {
    const startedAt = performance.now();
    flushSync(() => {
      setChaseSixRecent10Loading(true);
      setChaseSixRecent10Error("");
    });
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const savedSessions = await storage.listSessions();
      setSessions(savedSessions);
      setAllSavedSessions(savedSessions);
      const benchmark = calculateChaseSixSavedBenchmark(savedSessions, currentSessionId, {
        maxSessions: 10,
      });
      const elapsed = performance.now() - startedAt;
      if (elapsed < 350) {
        await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
      }
      localStorage.setItem(chaseSixRecent10BenchmarkKey, JSON.stringify(benchmark));
      setChaseSixRecent10Benchmark(benchmark);
    } catch (error) {
      setChaseSixRecent10Error(error instanceof Error ? error.message : "计算失败");
    } finally {
      setChaseSixRecent10Loading(false);
    }
  }

  async function refreshHotLocalHistoryBenchmark() {
    const startedAt = performance.now();
    flushSync(() => {
      setHotLocalHistoryLoading(true);
      setHotLocalHistoryError("");
    });
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const savedSessions = await storage.listSessions();
      setSessions(savedSessions);
      setAllSavedSessions(savedSessions);
      const benchmark = calculateHotSavedBenchmark(savedSessions, casinoTables, currentSessionId, {
        minSessionTime: hotLocalHistoryStartTime,
        requirePaperHitAfterRoiStart: requireHotPaperHit,
      });
      const elapsed = performance.now() - startedAt;
      if (elapsed < 350) {
        await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
      }
      localStorage.setItem(hotLocalHistoryBenchmarkKey, JSON.stringify(benchmark));
      setHotLocalHistoryBenchmark(benchmark);
    } catch (error) {
      setHotLocalHistoryError(error instanceof Error ? error.message : "计算失败");
    } finally {
      setHotLocalHistoryLoading(false);
    }
  }

  async function refreshHotRecent10Benchmark() {
    const startedAt = performance.now();
    flushSync(() => {
      setHotRecent10Loading(true);
      setHotRecent10Error("");
    });
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const savedSessions = await storage.listSessions();
      setSessions(savedSessions);
      setAllSavedSessions(savedSessions);
      const benchmark = calculateHotSavedBenchmark(savedSessions, casinoTables, currentSessionId, {
        maxSessions: 10,
        requirePaperHitAfterRoiStart: requireHotPaperHit,
      });
      const elapsed = performance.now() - startedAt;
      if (elapsed < 350) {
        await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
      }
      localStorage.setItem(hotRecent10BenchmarkKey, JSON.stringify(benchmark));
      setHotRecent10Benchmark(benchmark);
    } catch (error) {
      setHotRecent10Error(error instanceof Error ? error.message : "计算失败");
    } finally {
      setHotRecent10Loading(false);
    }
  }

  async function refreshCasinoTables() {
    const list = await storage.listCasinoTables();
    setCasinoTables(list);
    return list;
  }

  async function refreshSharedSessions(username = sharedUsername, password = sharedPassword, isCurrent = () => true) {
    const list = await listSharedSessions(username.trim(), password);
    if (!isCurrent()) return;
    setSharedSessions(list);
    setSelectedSharedSessionIds((current) => current.filter((id) => list.some((s) => s.id === id)));
  }

  async function refreshTransferSessions(username = sharedUsername, password = sharedPassword) {
    const list = await listTransferSessions(username.trim(), password);
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const tableItems: TableTransferSession[] = [];
    const numberItems: TransferSession[] = [];
    for (const item of list) {
      const tables = decodeTableTransferNumbers(item.numbers);
      if (tables) {
        tableItems.push({ ...item, tables });
      } else {
        numberItems.push(item);
      }
    }
    const nextTableTransfer = tableItems[0] ?? null;
    setTransferSessions(numberItems);
    setTableTransferSession(nextTableTransfer);
    setSelectedTransferIds((current) => current.filter((id) => numberItems.some((item) => item.id === id)));
    setTableTransferSelected((current) => Boolean(current && nextTableTransfer));
  }

  function clearCurrentSession() {
    setCurrentSessionId(null);
    setCurrentTableOverrideId("");
    setCurrentSourceName("");
  }

  function defaultSessionName() {
    const now = new Date();
    const pad = (value: number) => value.toString().padStart(2, "0");
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(
      now.getMinutes(),
    )}`;
  }

  function openSaveDialog() {
    if (numbers.length === 0) {
      setNoticeDialog({ title: "保存", message: "当前没有可保存的数据。" });
      return;
    }

    setSaveName(currentSessionName || defaultSessionName());
    setDialogMessage("");
    setActiveDialog("save");
  }

  async function persistSession(name: string, existingId?: string) {
    const id = existingId ?? crypto.randomUUID?.() ?? `${Date.now()}`;
    const existing = existingId ? (await storage.listSessions()).find((s) => s.id === existingId) : undefined;
    const tableIdToPersist = sanitizeManualTableId(currentManualTableId ?? existing?.tableId);
    const now = Date.now();
    const inferredDataTms = inferSessionDataTmsFromName(name);
    await storage.saveSession({
      id,
      name,
      numbers,
      updatedTms: now,
      dataTms: inferredDataTms ?? existing?.dataTms,
      importIndex: existing?.importIndex,
      tableId: tableIdToPersist,
    });
    await refreshSessions();
    setCurrentSessionId(id);
    setCurrentSourceName(name);
    setCurrentTableOverrideId("");
    setLastSavedNumbers(numbers);
    setRedoNumbers([]);
    localStorage.setItem(currentRedoNumbersKey, "[]");
    setActiveDialog(null);
    setNoticeDialog({ title: "保存成功", message: `保存"${name}"成功。` });
  }

  async function saveSession() {
    const name = saveName.trim();
    if (!name) {
      setDialogMessage("请输入名称。");
      return;
    }

    const currentSessions = await storage.listSessions();
    const nameError = validateSessionName(name, currentSessions);
    if (nameError && nameError !== "该名称已经存在，请重新输入") {
      setDialogMessage(nameError);
      return;
    }

    const existingSession = currentSessions.find((session) => session.name.toLowerCase() === name.toLowerCase());
    if (existingSession) {
      setConfirmDialog({
        title: "请确认",
        message: "该名称的数据已存在，是否需要覆盖？",
        confirmText: "覆盖",
        onConfirm: () => persistSession(name, existingSession.id),
      });
      return;
    }

    await persistSession(name);
  }

  async function openDataDialog() {
    setDialogMessage("");
    await refreshSessions();
    setSelectedSessionIds([]);
    setDataTab("local");
    setDataViewOpen(true);
    if (!sharedLogin && !sharedLoginOpen) void tryAutoLogin();
  }

  function openPendingFeature(name: string) {
    if (name === "细化") {
      openRefineView();
      return;
    }

    if (name === "其它") {
      openOtherView();
      return;
    }

    setNoticeDialog({ title: name, message: `${name}功能下一步搬迁。` });
  }

  async function exportCurrentData() {
    const text = formatNumbers(numbers);
    if (!text) {
      setNoticeDialog({ title: "输出数据", message: "当前没有可输出的数据。" });
      return;
    }

    const copied = await copyTextToClipboard(text);
    setNoticeDialog({
      title: "输出数据",
      message: copied ? "数据已输出到剪贴板。" : "数据输出失败，请检查浏览器剪贴板权限。",
    });
  }

  function openImportDialog() {
    setImportMode("current");
    setDataText("");
    setDialogMessage("");
    setActiveDialog("import");
  }

  function openConnectDialog() {
    setDataText("");
    setDialogMessage("");
    setActiveDialog("connect");
  }

  function openToolsDialog() {
    setToolsText("");
    setToolsKeepBreaks(false);
    setToolsOpen(true);
  }

  function normalizeToolsText() {
    const lines = toolsKeepBreaks ? toolsText.split(/\r?\n/) : [toolsText];
    const normalizedLines: string[] = [];
    const invalidTokens: string[] = [];

    for (const line of lines) {
      const parsed = parseNumbersText(line);
      invalidTokens.push(...parsed.invalidTokens);
      const text = formatNumbers(parsed.numbers);
      if (toolsKeepBreaks || text) {
        normalizedLines.push(text);
      }
    }

    if (invalidTokens.length > 0) {
      setNoticeDialog({
        title: "整理数据文本",
        message: `存在无效数字：${invalidTokens.slice(0, 5).join("、")}`,
      });
      return;
    }

    setToolsText(toolsKeepBreaks ? normalizedLines.join("\n") : normalizedLines.join(","));
  }

  function reverseToolsText() {
    const parsed = parseNumbersText(toolsText);
    if (parsed.invalidTokens.length > 0) {
      setNoticeDialog({
        title: "整理数据文本",
        message: `存在无效数字：${parsed.invalidTokens.slice(0, 5).join("、")}`,
      });
      return;
    }

    setToolsText(formatNumbers([...parsed.numbers].reverse()));
  }

  async function copyToolsText() {
    const copied = await copyTextToClipboard(toolsText);
    setNoticeDialog({
      title: "整理数据文本",
      message: copied ? "已复制到剪贴板。" : "数据复制失败，请检查浏览器剪贴板权限。",
    });
  }

  function importFromFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        let parsed = JSON.parse(text);
        // Handle both array and object formats
        const items = Array.isArray(parsed) ? parsed : Object.values(parsed);
        if (!Array.isArray(items) || items.length === 0) {
          setDialogMessage("文件格式不正确，需要 JSON 数组。");
          return;
        }
        const imported: SavedSession[] = [];
        for (const item of items) {
          // Try multiple field names for numbers
          const numsStr = (item as any).Numbers ?? (item as any).numbers ?? (item as any).Nums ?? "";
          const nums = typeof numsStr === "string"
            ? parseNumbersText(numsStr)
            : parseNumbersText(Array.isArray(numsStr) ? numsStr.join(",") : "");
          if (nums.numbers.length === 0) continue;
          const name = String((item as any).Name ?? (item as any).name ?? `导入-${imported.length + 1}`);
          const tms = (item as any).updatedTms
            ?? (item as any).tms
            ?? (item as any).updatedAt
            ?? (item as any).SaveTime
            ?? undefined;
          const updatedTms = parseLooseDateTimeToTms(tms) ?? Date.now();
          imported.push({
            id: (item as any).id ?? crypto.randomUUID?.() ?? `${Date.now()}-${imported.length}`,
            name,
            numbers: nums.numbers,
            updatedTms,
            dataTms: getImportedDataTms(item),
            importIndex: (item as any).ImportIndex ?? imported.length,
            sharedUploader: (item as any).SharedUploader ?? (item as any).sharedUploader ?? "",
            tableId: (item as any).TableId ?? (item as any).tableId ?? undefined,
          });
        }
        if (imported.length === 0) {
          setDialogMessage("文件中没有识别到有效数据。");
          return;
        }
        // Save all at once to avoid localStorage race conditions
        storage.listSessions().then((existing) => {
          const existingIds = new Set(existing.map((s) => s.id));
          const merged = [...existing, ...imported.filter((s) => !existingIds.has(s.id))];
          // Write directly to localStorage
          localStorage.setItem("londoner.sessions", JSON.stringify(merged));
          refreshSessions().then(() => {
            setActiveDialog(null);
            setNoticeDialog({ title: "文件导入", message: `已导入 ${imported.length} 条数据。` });
          });
        }).catch((err) => {
          setDialogMessage(`保存失败：${err instanceof Error ? err.message : String(err)}`);
        });
      } catch {
        setDialogMessage("文件解析失败，请检查是否为有效的 JSON 文件。");
      }
    };
    reader.readAsText(file);
  }

  function importData() {
    const parsed = parseNumbersText(dataText);
    if (parsed.invalidTokens.length > 0) {
      setDialogMessage(`存在无效数字：${parsed.invalidTokens.slice(0, 5).join("、")}`);
      return;
    }

    if (parsed.numbers.length === 0) {
      setDialogMessage("没有识别到有效数字。");
      return;
    }

    clearSimulatorRoundState(parsed.numbers.length);
    setNumbers(parsed.numbers);
    setRedoNumbers([]);
    setLastSavedNumbers([]);
    clearCurrentSession();
    setCurrentSourceName("");
    setActiveDialog(null);
    setNoticeDialog({ title: "输入数据", message: `已输入 ${parsed.numbers.length} 个数字。` });
  }

  function rejectSharedCredentials(username: string) {
    if (readSavedSharedCredentials()?.u === username) saveSharedCredentials();
  }

  function acceptOnlineLogin(credentials: SharedCredentials) {
    saveSharedCredentials(credentials);
    setSharedLogin({ mode: "online", credentials });
  }

  function tryAutoLogin(): Promise<SharedCredentials | null> {
    if (autoLoginRequest.current) return autoLoginRequest.current;
    const credentials = readSavedSharedCredentials();
    if (!credentials) return Promise.resolve(null);
    const attempt = sharedLoginAttempt.current;
    const isCurrent = () => sharedLoginAttempt.current === attempt;
    const request = (async () => {
      try {
        const allowed = await checkSharedAccess(credentials.u, credentials.p);
        if (!isCurrent()) return null;
        if (!allowed) {
          rejectSharedCredentials(credentials.u);
          return null;
        }
        acceptOnlineLogin(credentials);
        await refreshSharedSessions(credentials.u, credentials.p, isCurrent).catch(() => {});
        return isCurrent() ? credentials : null;
      } catch {
        return null;
      }
    })();
    autoLoginRequest.current = request;
    void request.finally(() => { if (autoLoginRequest.current === request) autoLoginRequest.current = null; });
    return request;
  }

  function openSharedLogin() {
    sharedLoginAttempt.current++;
    autoLoginRequest.current = null;
    setSharedLoginPending(false);
    setDraftSharedUsername(sharedUsername || readSavedSharedCredentials()?.u || "");
    setDraftSharedPassword("");
    setSharedLoginOpen(true);
  }

  function closeSharedLogin() {
    sharedLoginAttempt.current++;
    postLoginAction.current = null;
    setSharedLoginPending(false);
    setDraftSharedPassword("");
    setSharedLoginOpen(false);
  }

  function signOutSharedData() {
    closeSharedLogin();
    autoLoginRequest.current = null;
    saveSharedCredentials();
    setSharedLogin(null);
    setSharedSessions([]);
    setSelectedSharedSessionIds([]);
    setTransferSessions([]);
    setSelectedTransferIds([]);
    setTableTransferSession(null);
    setTableTransferSelected(false);
  }

  async function connectEmergencyMode() {
    if (sharedLoginPending || sharedConnected) return;
    const username = draftSharedUsername.trim();
    if (!emergencyUsers.has(username) || draftSharedPassword !== username) {
      setNoticeDialog({ title: "应急登录失败", message: "应急用户名或密码不正确。" });
      return;
    }

    const attempt = ++sharedLoginAttempt.current;
    const isCurrent = () => sharedLoginAttempt.current === attempt;
    setSharedLoginPending(true);
    try {
      await checkSharedLoginAvailability();
      if (isCurrent()) {
        setNoticeDialog({ title: "共享库可连接", message: "请使用正常账号密码登录共享库。" });
      }
    } catch (error) {
      if (!isCurrent()) return;
      if (!isSharedServiceUnavailable(error)) {
        setNoticeDialog({ title: "应急登录失败", message: formatSharedLoginFailure(error) });
        return;
      }
      setSharedLogin({ mode: "emergency", username });
      closeSharedLogin();
      setNoticeDialog({ title: "已进入本机应急模式", message: "可以继续使用本机轮盘。共享数据和跨设备传输需要正常登录。" });
    } finally {
      if (isCurrent()) setSharedLoginPending(false);
    }
  }

  async function connectSharedData() {
    const username = draftSharedUsername.trim();
    const password = draftSharedPassword;
    if (sharedLoginPending || !username || !password) return;
    const attempt = ++sharedLoginAttempt.current;
    const isCurrent = () => sharedLoginAttempt.current === attempt;
    setSharedLoginPending(true);
    try {
      let allowed: boolean;
      try {
        allowed = await checkSharedAccess(username, password);
      } catch (error) {
        if (!isCurrent()) return;
        const hint = isSharedServiceUnavailable(error) ? "\n指定账号可以选择应急登录，继续使用本机功能。" : "";
        setNoticeDialog({ title: "登录失败", message: `${formatSharedLoginFailure(error)}${hint}` });
        return;
      }
      if (!isCurrent()) return;
      if (!allowed) {
        rejectSharedCredentials(username);
        setNoticeDialog({ title: "登录失败", message: "用户名或密码不正确。" });
        return;
      }
      acceptOnlineLogin({ u: username, p: password });
      const action = postLoginAction.current;
      postLoginAction.current = null;
      setSharedLoginOpen(false);
      setDraftSharedPassword("");
      try {
        await refreshSharedSessions(username, password, isCurrent);
      } catch (error) {
        if (!action && isCurrent()) {
          setNoticeDialog({ title: "共享数据", message: `已登录，但加载共享列表失败。可在共享数据页刷新。\n${formatSharedLoginFailure(error)}` });
        }
      }
      if (isCurrent()) action?.(username, password);
    } finally {
      if (isCurrent()) setSharedLoginPending(false);
    }
  }

  function ensureSharedConnected(action: (u: string, p: string) => void) {
    if (sharedConnected) { action(sharedUsername.trim(), sharedPassword); return; }
    postLoginAction.current = action;
    if (sharedEmergency) { openSharedLogin(); return; }
    const attempt = sharedLoginAttempt.current;
    tryAutoLogin().then((creds) => {
      if (attempt !== sharedLoginAttempt.current) return;
      if (creds) {
        const act = postLoginAction.current;
        postLoginAction.current = null;
        act?.(creds.u, creds.p);
      } else {
        openSharedLogin();
      }
    });
  }

  async function reloadSharedData(username?: string, password?: string) {
    const u = (username ?? sharedUsername).trim();
    const p = password ?? sharedPassword;
    if (!u || !p) return;
    setSharedLoading(true);
    try {
      await refreshSharedSessions(u, p);
    } catch (error) {
      setNoticeDialog({ title: "共享数据", message: formatSharedError(error) });
    } finally {
      setSharedLoading(false);
    }
  }

  async function reloadTransferData(username?: string, password?: string) {
    const u = (username ?? sharedUsername).trim();
    const p = password ?? sharedPassword;
    if (!u || !p) return;
    setSharedLoading(true);
    try {
      await refreshTransferSessions(u, p);
    } catch (error) {
      setNoticeDialog({ title: "传输数据", message: formatSharedError(error) });
    } finally {
      setSharedLoading(false);
    }
  }

  async function uploadCurrentTransfer(username?: string, password?: string) {
    if (numbers.length === 0) {
      setNoticeDialog({ title: "传输数据", message: "当前没有可传输的数据。" });
      return;
    }

    const u = (username ?? sharedUsername).trim();
    const p = password ?? sharedPassword;
    if (!u || !p) return;

    setSharedLoading(true);
    try {
      await uploadTransferSession({ numbers, password: p, username: u });
      await refreshTransferSessions(u, p);
      setNoticeDialog({ title: "传输数据", message: "当前数据已传输。" });
    } catch (error) {
      setNoticeDialog({ title: "传输数据", message: formatSharedError(error) });
    } finally {
      setSharedLoading(false);
    }
  }

  function connectInputData() {
    const parsed = parseNumbersText(dataText);
    if (parsed.invalidTokens.length > 0) {
      setDialogMessage(`存在无效数字：${parsed.invalidTokens.slice(0, 5).join("、")}`);
      return;
    }
    const incoming: ConnectIncomingData = {
      label: "输入数据",
      numbers: parsed.numbers,
    };
    if (incoming.numbers.length === 0) {
      setDialogMessage("没有识别到有效数字。");
      return;
    }
    if (numbers.length === 0) {
      clearSimulatorRoundState(incoming.numbers.length);
      setNumbers(incoming.numbers);
      setRedoNumbers([]);
      setLastSavedNumbers([]);
      clearCurrentSession();
      setCurrentSourceName(incoming.label);
      setActiveDialog(null);
      setNoticeDialog({ title: "接上数据", message: `已接上（${incoming.numbers.length} 个数字）` });
      return;
    }

    const result = analyzeNumberMergeV2(numbers, incoming.numbers);
    if (result.relationship === "none" || result.relationship === "insufficient") {
      setDialogMessage(`当前数据与输入数据没有找到足够可靠的尾部重叠关系，不能接上。${result.description}`);
      return;
    }
    if (result.relationship === "ambiguous") {
      setDialogMessage(`当前数据与输入数据存在 ${result.alternatives?.length ?? "多个"} 个同等可能的接法，无法确定正确顺序。本次不进行接上。`);
      return;
    }

    const relationship = result.tolerantAlignment?.relationship ?? (result.relationship === "conflict"
      ? result.alignment?.relationship
      : result.relationship);
    if (relationship === "b-then-a") {
      setDialogMessage("输入数据位于当前数据之前，不是当前局后续数据。本次没有修改。");
      return;
    }
    if (relationship === "identical" || relationship === "a-contains-b") {
      setDialogMessage(`输入数据已包含在当前数据中，没有新增号码。当前 ${numbers.length} 个，输入 ${incoming.numbers.length} 个。`);
      return;
    }
    if (result.safeToMerge) {
      applyTransferConnectNumbers(result.merged, incoming, result);
      return;
    }
    if (result.tolerantAlignment) {
      if (result.tolerantAlignment.relationship === "b-then-a") {
        setDialogMessage("输入数据位于当前数据之前，不是当前局后续数据。本次没有修改。");
        return;
      }
      const preview = buildNumberMergeV2TolerantUnion(result.tolerantAlignment, "a");
      if (preview.length <= numbers.length) {
        setDialogMessage("输入数据没有提供当前局后续号码，只发现重叠问题。本次没有修改。");
        return;
      }
      setActiveDialog(null);
      setTransferConnectDialog({
        conflictChoice: "a",
        incoming,
        issueChoices: result.tolerantAlignment.issues.map(() => "a"),
        result,
      });
      return;
    }
    if (result.alignment) {
      const preview = buildNumberMergeV2Union(numbers, incoming.numbers, result.alignment, "a");
      if (preview.length <= numbers.length) {
        setDialogMessage("输入数据没有提供当前局后续号码，只发现重叠冲突。本次没有修改。");
        return;
      }
      setActiveDialog(null);
      setTransferConnectDialog({
        conflictChoice: "a",
        incoming,
        issueChoices: [],
        result,
      });
      return;
    }
    setDialogMessage("无法构造安全的接上结果，本次没有修改数据。");
  }

  function applyTransferConnectNumbers(
    merged: readonly number[] | undefined,
    incoming: ConnectIncomingData,
    result?: NumberMergeV2Result,
  ) {
    if (!merged) {
      setNoticeDialog({ title: "接上失败", message: "无法构造安全的接上结果，本次没有修改数据。" });
      return;
    }
    const mergedNumbers = merged.filter(isRouletteNumber);
    if (mergedNumbers.length !== merged.length) {
      setNoticeDialog({ title: "接上失败", message: "接上结果中出现无效号码，本次没有修改数据。" });
      return;
    }
    if (mergedNumbers.length <= numbers.length) {
      setNoticeDialog({
        title: "无需接上",
        message: `输入数据没有新增号码。当前 ${numbers.length} 个，输入 ${incoming.numbers.length} 个。`,
      });
      return;
    }

    const originalLength = numbers.length;
    const added = mergedNumbers.length - originalLength;
    const overlapLength = result?.alignment?.overlapLength ?? result?.tolerantAlignment?.overlapLength;
    setNumbers(mergedNumbers);
    setRedoNumbers([]);
    setCurrentSourceName(incoming.label);
    setActiveDialog(null);
    setTransferConnectDialog(null);
    setNoticeDialog({
      title: "接上完成",
      message: `已接上输入数据：原来 ${originalLength} 个，输入 ${incoming.numbers.length} 个，新增 ${added} 个，接上后 ${mergedNumbers.length} 个。${overlapLength !== undefined ? `重叠 ${overlapLength} 个。` : ""}`,
    });
  }

  function applyTransferConnectConflict() {
    const dialog = transferConnectDialog;
    if (!dialog) return;
    if (dialog.result.tolerantAlignment) {
      const merged = buildNumberMergeV2TolerantUnionWithChoices(dialog.result.tolerantAlignment, dialog.issueChoices);
      applyTransferConnectNumbers(merged, dialog.incoming, dialog.result);
      return;
    }
    if (!dialog.result.alignment) return;
    const merged = buildNumberMergeV2Union(numbers, dialog.incoming.numbers, dialog.result.alignment, dialog.conflictChoice);
    applyTransferConnectNumbers(merged, dialog.incoming, dialog.result);
  }

  function importTransferData() {
    const selected = transferSessions.find((item) => item.id === selectedTransferIds[0]);
    if (!selected) return;

    setConfirmDialog({
      title: "导入传输数据",
      message: numbers.length > 0 ? "导入将清除当前数据！确定要导入吗？" : "系统将使用选中的传输数据，确定要导入吗？",
      confirmText: "导入",
      onConfirm: () => {
        const importedNumbers = selected.numbers.filter(isRouletteNumber);
        clearSimulatorRoundState(importedNumbers.length);
        setNumbers(importedNumbers);
        setRedoNumbers([]);
        setLastSavedNumbers([]);
        clearCurrentSession();
        setCurrentSourceName(`transfer-${selected.id}`);
        setDataViewOpen(false);
        setNoticeDialog({ title: "导入传输数据", message: `已导入 ${importedNumbers.length} 个数字。` });
      },
    });
  }

  function removeTransferData() {
    const selected = transferSessions.find((item) => item.id === selectedTransferIds[0]);
    if (!selected) return;

    setConfirmDialog({
      title: "传输数据",
      message: "确定要删除选中的传输数据吗？",
      confirmText: "删除",
      onConfirm: async () => {
        setSharedLoading(true);
        try {
          await deleteTransferSession(sharedUsername.trim(), sharedPassword, selected.id);
          await refreshTransferSessions();
          setSelectedTransferIds([]);
          setNoticeDialog({ title: "传输数据", message: "已删除选中的传输数据。" });
        } catch (error) {
          setNoticeDialog({ title: "传输数据", message: formatSharedError(error) });
        } finally {
          setSharedLoading(false);
        }
      },
    });
  }

  async function replaceLocalCasinoTables(nextTables: readonly CasinoTable[]) {
    const current = await storage.listCasinoTables();
    for (const casino of current.filter((item) => item.parentId === "0")) {
      await storage.deleteCasinoTable(casino.id);
    }
    const remaining = await storage.listCasinoTables();
    for (const item of remaining) {
      await storage.deleteCasinoTable(item.id);
    }
    for (const item of nextTables) {
      await storage.saveCasinoTable(item);
    }
    const refreshed = await refreshCasinoTables();
    setDraftCasinoTables(refreshed);
    setDraftSelectedCasinoId("");
    setDraftSelectedTableId("");
  }

  async function exportTablesToTransfer(username?: string, password?: string) {
    const u = (username ?? sharedUsername).trim();
    const p = password ?? sharedPassword;
    if (!u || !p) return;
    if (userCasinos().length === 0) {
      setNoticeDialog({ title: "桌子数据", message: "当前没有可导出的桌子数据。" });
      return;
    }

    setSharedLoading(true);
    try {
      const tables = await storage.listCasinoTables();
      const existing = await listTransferSessions(u, p);
      for (const item of existing) {
        if (decodeTableTransferNumbers(item.numbers)) {
          await deleteTransferSession(u, p, item.id);
        }
      }
      await uploadTransferSession({
        numbers: encodeTableTransferNumbers(tables),
        password: p,
        username: u,
      });
      await refreshTransferSessions(u, p);
      setConfigTableTab("shared");
      setNoticeDialog({ title: "桌子数据", message: "桌子数据已导出到共享桌子数据。" });
    } catch (error) {
      setNoticeDialog({ title: "桌子数据", message: formatSharedError(error) });
    } finally {
      setSharedLoading(false);
    }
  }

  function importTableTransferData() {
    const selected = tableTransferSession;
    if (!selected) return;
    setConfirmDialog({
      title: "导入桌子数据",
      message: "导入将覆盖当前本地桌子信息！确定要导入吗？",
      confirmText: "导入",
      onConfirm: async () => {
        setSharedLoading(true);
        try {
          await replaceLocalCasinoTables(selected.tables);
          setTableTransferSelected(false);
          setNoticeDialog({ title: "导入桌子数据", message: `已导入 ${selected.tables.length} 条桌子配置。` });
        } catch (error) {
          setNoticeDialog({ title: "导入桌子数据", message: formatSharedError(error) });
        } finally {
          setSharedLoading(false);
        }
      },
    });
  }

  function removeTableTransferData() {
    const selected = tableTransferSession;
    if (!selected) return;
    setConfirmDialog({
      title: "桌子数据",
      message: "确定要删除共享桌子数据吗？",
      confirmText: "删除",
      onConfirm: async () => {
        setSharedLoading(true);
        try {
          const u = sharedUsername.trim();
          const p = sharedPassword;
          const existing = await listTransferSessions(u, p);
          for (const item of existing) {
            if (decodeTableTransferNumbers(item.numbers)) {
              await deleteTransferSession(u, p, item.id);
            }
          }
          await refreshTransferSessions();
          setTableTransferSelected(false);
          setNoticeDialog({ title: "桌子数据", message: "已删除共享桌子数据。" });
        } catch (error) {
          setNoticeDialog({ title: "桌子数据", message: formatSharedError(error) });
        } finally {
          setSharedLoading(false);
        }
      },
    });
  }

  async function uploadSharedData(targetId?: string, username?: string, password?: string) {
    if (numbers.length === 0) return;
    const u = (username ?? sharedUsername).trim();
    const p = password ?? sharedPassword;
    if (!u || !p) return;

    const currentSession = sessions.find((session) => session.id === currentSessionId);
    const name = currentSession?.name ?? defaultSessionName();
    if (!targetId) {
      const list = await listSharedSessions(u, p);
      if (list.some((s) => s.name === name)) {
        setNoticeDialog({ title: "共享数据", message: "当前数据已存在" });
        return;
      }
    }
    setSharedLoading(true);
    try {
      await upsertSharedSession({
        id: targetId,
        name,
        numbers,
        password: p,
        updatedAt: new Date(currentSession?.updatedTms ?? Date.now()).toISOString(),
        username: u,
      });
      await refreshSharedSessions(u, p);
      setNoticeDialog({ title: "共享数据", message: targetId ? "已覆盖共享数据。" : "已上传到共享数据。" });
    } catch (error) {
      setNoticeDialog({ title: "共享数据", message: formatSharedError(error) });
    } finally {
      setSharedLoading(false);
    }
  }

  async function uploadLocalToShared(username?: string, password?: string) {
    const u = (username ?? sharedUsername).trim();
    const p = password ?? sharedPassword;
    if (!u || !p || selectedSessions.length === 0) return;
    setSharedLoading(true);
    try {
      const existing = await listSharedSessions(u, p);
      const existingNames = new Set(existing.map((s) => s.name.toLowerCase()));
      let uploaded = 0;
      let skipped = 0;
      for (const session of selectedSessions) {
        if (existingNames.has(session.name.toLowerCase())) {
          skipped += 1;
          continue;
        }
        await upsertSharedSession({
          name: session.name,
          numbers: session.numbers,
          password: p,
          updatedAt: new Date(session.updatedTms).toISOString(),
          username: u,
        });
        existingNames.add(session.name.toLowerCase());
        uploaded += 1;
      }
      await refreshSharedSessions(u, p);
      const msg = skipped > 0
        ? `已上传 ${uploaded} 条，${skipped} 条重名已跳过。`
        : `已上传 ${uploaded} 条到云端。`;
      setNoticeDialog({ title: "共享数据", message: msg });
      setSelectedSessionIds([]);
    } catch (error) {
      setNoticeDialog({ title: "共享数据", message: formatSharedError(error) });
    } finally {
      setSharedLoading(false);
    }
  }

  async function importSharedToLocal() {
    const selected = sharedSessions.filter((s) => selectedSharedSessionIds.includes(s.id));
    if (selected.length === 0) return;

    const localSessions = await storage.listSessions();
    const names = new Set(localSessions.map((s) => s.name.toLowerCase()));
    let imported = 0;
    let skipped = 0;
    for (const shared of selected) {
      if (names.has(shared.name.toLowerCase())) {
        skipped += 1;
        continue;
      }
      const session: SavedSession = {
        id: crypto.randomUUID?.() ?? `${Date.now()}`,
        name: shared.name,
        numbers: shared.numbers,
        updatedTms: parseLooseDateTimeToTms(shared.updatedAt) ?? Date.now(),
        dataTms: parseLooseDateTimeToTms(shared.updatedAt) ?? undefined,
        sharedUploader: shared.uploader === sharedUsername.trim() ? "" : shared.uploader,
      };
      await storage.saveSession(session);
      names.add(shared.name.toLowerCase());
      imported += 1;
    }
    await refreshSessions();
    setSelectedSharedSessionIds([]);
    const msg = skipped > 0
      ? `已导入 ${imported} 条，${skipped} 条重名已跳过。`
      : `已导入 ${imported} 条到本地。`;
    setNoticeDialog({ title: "共享数据", message: msg });
  }

  async function removeSharedData() {
    const selected = sharedSessions.filter((s) => selectedSharedSessionIds.includes(s.id));
    if (selected.length === 0) return;

    setConfirmDialog({
      title: "共享数据",
      message: `确定要删除 ${selected.length} 条共享数据吗？`,
      confirmText: "删除",
      onConfirm: async () => {
        setSharedLoading(true);
        try {
          for (const s of selected) {
            await deleteSharedSession(sharedUsername.trim(), sharedPassword, s.id);
          }
          await refreshSharedSessions();
          setNoticeDialog({ title: "共享数据", message: `已删除 ${selected.length} 条。` });
        } catch (error) {
          setNoticeDialog({ title: "共享数据", message: formatSharedError(error) });
        } finally {
          setSharedLoading(false);
        }
      },
    });
  }

  function openSession(session: SavedSession) {
    setConfirmDialog({
      title: "打开数据",
      message: numbers.length > 0 ? "打开将清除当前数据！确定要打开吗？" : "系统将使用打开的数据，确定要打开吗？",
      confirmText: "打开",
      onConfirm: () => {
        const openedNumbers = session.numbers.filter(isRouletteNumber);
        clearSimulatorRoundState(openedNumbers.length);
        setNumbers(openedNumbers);
        setRedoNumbers([]);
        setLastSavedNumbers(openedNumbers);
        setCurrentSessionId(session.id);
        setCurrentSourceName(session.name);
        setCurrentTableOverrideId("");
        setDataViewOpen(false);
        setNoticeDialog({ title: "打开数据", message: `已打开：${session.name}` });
      },
    });
  }

  async function deleteSessions(items: SavedSession[]) {
    for (const session of items) {
      await storage.deleteSession(session.id);
    }
    await refreshSessions();
    if (items.some((session) => session.id === currentSessionId)) {
      clearCurrentSession();
    }
    setSelectedSessionIds([]);
  }

  function openSessionMerge(items: SavedSession[]) {
    if (items.length !== 2) return;

    const [left, right] = items;
    const result = analyzeNumberMergeV2(left.numbers, right.numbers);
    if (result.relationship === "none" || result.relationship === "insufficient") {
      setNoticeDialog({
        title: "无法合并",
        message: `"${left.name}"与"${right.name}"没有找到足够可靠的重叠关系，不能合并。${result.description}`,
      });
      return;
    }
    if (result.relationship === "ambiguous") {
      setNoticeDialog({
        title: "无法安全合并",
        message: `"${left.name}"与"${right.name}"存在 ${result.alternatives?.length ?? "多个"} 个同等可能的接法，无法确定正确顺序。本次不进行合并。`,
      });
      return;
    }

    const relationship = result.tolerantAlignment?.relationship ?? result.alignment?.relationship ?? result.relationship;
    const targetId = relationship === "b-contains-a" || relationship === "a-then-b"
      ? right.id
      : left.id;
    setSessionMergeDialog({
      conflictChoice: targetId === right.id ? "b" : "a",
      issueChoices: result.tolerantAlignment?.issues.map(() => (targetId === right.id ? "b" : "a")) ?? [],
      left,
      result,
      right,
      targetId,
    });
  }

  async function applySessionMerge() {
    const dialog = sessionMergeDialog;
    if (!dialog) return;

    const { left, right, result } = dialog;
    const merged = result.safeToMerge
      ? result.merged
      : result.tolerantAlignment
        ? buildNumberMergeV2TolerantUnionWithChoices(result.tolerantAlignment, dialog.issueChoices)
      : result.alignment
        ? buildNumberMergeV2Union(left.numbers, right.numbers, result.alignment, dialog.conflictChoice)
        : undefined;
    if (!merged) {
      setSessionMergeDialog(null);
      setNoticeDialog({ title: "合并失败", message: "无法构造安全的合并结果，本次没有修改数据。" });
      return;
    }

    const mergedNumbers = merged.filter(isRouletteNumber);
    if (mergedNumbers.length !== merged.length) {
      setSessionMergeDialog(null);
      setNoticeDialog({ title: "合并失败", message: "合并结果中出现无效号码，本次没有修改数据。" });
      return;
    }

    const target = dialog.targetId === left.id ? left : right;
    const removed = target.id === left.id ? right : left;
    try {
      await storage.saveSession({
        ...target,
        numbers: mergedNumbers,
      });
      await storage.deleteSession(removed.id);
      await refreshSessions();
      setSelectedSessionIds([target.id]);

      if (currentSessionId === left.id || currentSessionId === right.id) {
        clearSimulatorRoundState(mergedNumbers.length);
        setNumbers(mergedNumbers);
        setRedoNumbers([]);
        setLastSavedNumbers(mergedNumbers);
        setCurrentSessionId(target.id);
        setCurrentSourceName(target.name);
      }

      setSessionMergeDialog(null);
      setNoticeDialog({
        title: "合并完成",
        message: `合并结果已保存到"${target.name}"（${mergedNumbers.length} 个号码），并删除"${removed.name}"。`,
      });
    } catch (error) {
      setSessionMergeDialog(null);
      setNoticeDialog({
        title: "合并失败",
        message: error instanceof Error ? error.message : "保存本地数据时发生错误，请重试。",
      });
    }
  }

  function editSession(session: SavedSession) {
    setEditSessionId(session.id);
    setEditName(session.name);
    setEditUploader(session.sharedUploader ?? "");
    setEditTime(tmsToDatetimeLocal(getEditableSessionDataTms(session)));
    setEditTableId(session.tableId ?? "");
    setEditDialogOpen(true);
  }

  async function saveEditSession() {
    if (!editSessionId) return;
    const session = sessions.find((s) => s.id === editSessionId);
    if (!session) return;

    const name = editName.trim();
    const nameError = validateSessionName(name, sessions, editSessionId);
    if (nameError) {
      setNoticeDialog({ title: "编辑失败", message: nameError });
      return;
    }

    const timeString = editTime.trim();
    const dataTms = timeString ? parseLooseDateTimeToTms(timeString) : getSessionDataTms(session);
    if (dataTms === null || !Number.isFinite(dataTms)) {
      setNoticeDialog({ title: "编辑失败", message: "数据时间格式无效，请输入正确的日期时间。" });
      return;
    }

    const updated: SavedSession = {
      ...session,
      name,
      dataTms,
      sharedUploader: editUploader.trim(),
      tableId: sanitizeManualTableId(editTableId),
    };

    await storage.saveSession(updated);
    await refreshSessions();
    setSelectedSessionIds([session.id]);
    setEditDialogOpen(false);
    setNoticeDialog({ title: "编辑成功", message: `数据"${name}"已更新。` });
  }

  function openTableCalibrationDialog() {
    setTableCalibrationValue(currentManualTableId ?? "");
    setTableCalibrationOpen(true);
  }

  async function applyTableCalibration() {
    const tableId = sanitizeManualTableId(tableCalibrationValue);
    const tableLabel = tableId ? tableLabelById.get(tableId) ?? tableNameById.get(tableId) ?? tableId : "未归属";

    if (currentSessionId) {
      const currentSessions = await storage.listSessions();
      const currentSession = currentSessions.find((session) => session.id === currentSessionId);
      if (!currentSession) {
        clearCurrentSession();
        setTableCalibrationOpen(false);
        setNoticeDialog({ title: "校准桌号", message: "当前打开的数据不存在，已改为未保存当前局。" });
        return;
      }

      await storage.saveSession({
        ...currentSession,
        tableId,
      });
      await refreshSessions();
      setTableCalibrationOpen(false);
      setNoticeDialog({ title: "校准桌号", message: `已保存为：${tableLabel}。` });
      return;
    }

    setCurrentTableOverrideId(tableId ?? "");
    setTableCalibrationOpen(false);
    setNoticeDialog({
      title: "校准桌号",
      message: tableId ? `当前局临时指定为：${tableLabel}。保存当前局时会写入该桌号。` : "已清除当前局临时桌号。",
    });
  }

  async function exportSessions(items: SavedSession[]) {
    const exportItems = items.length > 0 ? items : sortedSessions;
    if (exportItems.length === 0) return;

    const text = JSON.stringify(
      exportItems.map((session) => ({
        Count: session.numbers.length,
        Name: session.name,
        Numbers: formatNumbers(session.numbers),
        tms: getSessionUpdatedTms(session),
        DataTms: getSessionDataTms(session),
        ImportIndex: session.importIndex,
        SharedUploader: session.sharedUploader || "",
        TableId: session.tableId || "",
      })),
    );

    const copied = await copyTextToClipboard(text);
    setNoticeDialog({
      title: "导出数据",
      message: copied ? "数据已经用 JSON 格式导出到剪贴板。" : "数据复制失败，请检查浏览器剪贴板权限。",
    });
  }

  async function openExportDialog() {
    const items = selectedSessionIds.length > 0
      ? sortedSessions.filter((s) => selectedSessionIds.includes(s.id))
      : sortedSessions;
    if (items.length === 0) return;
    setConfirmDialog({
      title: "导出数据",
      message: `已选 ${items.length} 条数据。`,
      confirmText: "导出到文件",
      onConfirm: () => void exportToFile(),
      cancelText: "导出到剪贴板",
      onCancel: () => void exportSessions(items),
    });
  }

  async function exportToFile() {
    const items = selectedSessionIds.length > 0
      ? sortedSessions.filter((s) => selectedSessionIds.includes(s.id))
      : sortedSessions;
    if (items.length === 0) return;
    const data = items.map((session) => ({
      Count: session.numbers.length,
      Name: session.name,
      Numbers: formatNumbers(session.numbers),
      tms: getSessionUpdatedTms(session),
      DataTms: getSessionDataTms(session),
      ImportIndex: session.importIndex,
      SharedUploader: session.sharedUploader || "",
      TableId: session.tableId || "",
    }));
    const json = JSON.stringify(data, null, 2);
    const filename = "history_data.json";

    // Try File System Access API (desktop Chrome/Edge)
    if ("showDirectoryPicker" in window) {
      try {
        const dirHandle = await (window as any).showDirectoryPicker();
        const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(json);
        await writable.close();
        setNoticeDialog({ title: "导出文件", message: `已保存到选定文件夹：${filename}` });
        return;
      } catch (err: any) {
        if (err.name === "AbortError") return;
      }
    }

    // Fallback: browser download
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setNoticeDialog({ title: "导出文件", message: `已下载：${filename}` });
  }

  function toggleSessionSelection(id: string) {
    setSelectedSessionIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function sortDataView(field: DataSortField) {
    if (sessionSortField === field) {
      setSessionSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSessionSortField(field);
      setSessionSortDirection(field === "time" ? "desc" : "asc");
    }
  }

  function importFilesFromText() {
    let result: { imported: SavedSession[]; skipped: number };
    try {
      result = parseSessionImport(dataText, sessions);
    } catch (error) {
      setDialogMessage(error instanceof Error ? error.message : "数据格式不正确，请检查。");
      return;
    }

    const { imported, skipped } = result;
    if (imported.length === 0) {
      setNoticeDialog({ title: "数据导入", message: `没有新数据可导入。${skipped > 0 ? ` ${skipped} 条重名已跳过。` : ""}` });
      setActiveDialog(null);
      return;
    }

    let confirmMsg = `将导入 ${imported.length} 条数据`;
    if (skipped > 0) confirmMsg += `，${skipped} 条重名将跳过`;
    confirmMsg += "，确定要导入吗？";

    setConfirmDialog({
      title: "数据导入",
      message: confirmMsg,
      confirmText: "导入",
      onConfirm: async () => {
        for (const session of imported) {
          await storage.saveSession(session);
        }
        await refreshSessions();
        setActiveDialog(null);
        let doneMsg = `已导入 ${imported.length} 条数据`;
        if (skipped > 0) doneMsg += `，${skipped} 条重名未导入`;
        setNoticeDialog({ title: "数据导入", message: doneMsg + "。" });
      },
    });
  }

  const maxStatsColRowCount = Math.max(...stats.colRows.map((item) => item.count), 1);
  const maxBisectionCount = Math.max(
    stats.bisections.red,
    stats.bisections.black,
    stats.bisections.odd,
    stats.bisections.even,
    stats.bisections.big,
    stats.bisections.small,
    1,
  );
  const orderedColRows = useMemo(
    () => [...stats.colRows].sort((left, right) => left.index - right.index),
    [stats.colRows],
  );
  const groupStats = orderedColRows.slice(0, 3);
  const rowStats = orderedColRows.slice(3, 6);
  const sortedSessions = useMemo(
    () => sortSessions(sessions, sessionSortField, sessionSortDirection, autoTableState.assignmentsById),
    [autoTableState.assignmentsById, sessionSortDirection, sessionSortField, sessions],
  );
  const shouldComputeGameStats = gameViewOpen || (statsViewOpen && statsTab === "game");
  const shouldComputeColRowStats =
    colRowViewOpen ||
    distanceViewOpen ||
    refineViewOpen ||
    (statsViewOpen && (statsTab === "colrow" || statsTab === "state" || statsTab === "dist" || statsTab === "refine" || (statsTab === "freq" && frequencyDistanceTab === "distance")));
  const shouldComputeFrequencyStats = frequencyViewOpen || (statsViewOpen && (statsTab === "state" || (statsTab === "freq" && frequencyDistanceTab === "frequency")));
  const shouldComputeOtherStats = otherViewOpen || (statsViewOpen && statsTab === "other");
  const gameStats = useMemo(
    () => shouldComputeGameStats ? calculateGameStats(numbers, effectiveStatsScope, gameSortField, gameSortDirection) : [],
    [effectiveStatsScope, gameSettingsRevision, gameSortDirection, gameSortField, numbers, shouldComputeGameStats],
  );
  const colRowStats = useMemo(
    () => shouldComputeColRowStats ? calculateColRowStats(numbers, effectiveColRowScope) : emptyColRowStats,
    [effectiveColRowScope, numbers, shouldComputeColRowStats],
  );
  const frequencyStats = useMemo(
    () => shouldComputeFrequencyStats ? calculateFrequencyStats(numbers, frequencyScopes) : emptyFrequencyStats,
    [frequencyScopes, numbers, shouldComputeFrequencyStats],
  );
  const distanceStats = colRowStats.rawDistances;
  const currentStateRows = useMemo<CurrentStateRow[]>(() => {
    if (!(statsViewOpen && statsTab === "state")) return [];

    const shortScopeIndex = frequencyScopes.reduce((bestIndex, scope, index) => {
      const bestDistance = Math.abs(Number(frequencyScopes[bestIndex]) - 34);
      const distance = Math.abs(Number(scope) - 34);
      return distance < bestDistance ? index : bestIndex;
    }, 0);
    const longScopeIndex = frequencyScopes.reduce((bestIndex, scope, index) => {
      const bestDistance = Math.abs(Number(frequencyScopes[bestIndex]) - 144);
      const distance = Math.abs(Number(scope) - 144);
      return distance < bestDistance ? index : bestIndex;
    }, 0);

    return stateRowKeys
      .map((key, orderIndex) => {
        const row = colRowStats.rows.find((item) => item.key === key);
        const rawDistances = (colRowStats.rawDistances[key] ?? []).map((distance) => Math.max(distance - 1, 0));
        const distance = row?.current ?? 0;
        const distancePercentile = rawDistances.length > 0
          ? rawDistances.filter((item) => item <= distance).length / rawDistances.length
          : null;
        const shortFrequency = latestSeriesNumber(frequencyStats.frequencies[key]?.[shortScopeIndex]);
        const longFrequency = latestSeriesNumber(frequencyStats.frequencies[key]?.[longScopeIndex]);
        const frequencyDelta = shortFrequency !== null && longFrequency !== null ? shortFrequency - longFrequency : null;
        const trendPoint = latestWaveTrend(waveTrendData[orderIndex]?.points ?? []);
        const trend = trendPoint?.trend ?? null;
        const rhythmPoint = latestWaveRhythm(waveRhythmData[orderIndex]?.points ?? []);
        const iqr = rhythmPoint && rhythmPoint.q1 !== null && rhythmPoint.q3 !== null
          ? rhythmPoint.q3 - rhythmPoint.q1
          : null;

        let score = 50;
        if (distancePercentile !== null) score += clampNumber((distancePercentile - 0.5) * 30, -15, 15);
        if (shortFrequency !== null) score += clampNumber(shortFrequency / 4, -12, 12);
        if (frequencyDelta !== null) score += clampNumber(frequencyDelta / 3, -16, 16);
        if (trend !== null) score += clampNumber(trend * 6, -18, 18);
        if (iqr !== null) score += clampNumber((4 - iqr) * 3, -12, 12);
        const roundedScore = Math.round(clampNumber(score, 0, 100));

        return {
          distance,
          distancePercentile,
          frequencyDelta,
          iqr,
          key,
          label: row?.label ?? frequencyBandLabels[key] ?? "",
          longFrequency,
          score: roundedScore,
          shortFrequency,
          status: currentStateStatus(roundedScore),
          trend,
          weak: trendPoint?.weak ?? rawDistances.length < 8,
        };
      })
      .sort((left, right) => right.score - left.score);
  }, [colRowStats.rawDistances, colRowStats.rows, frequencyScopes, frequencyStats.frequencies, statsTab, statsViewOpen, waveRhythmData, waveTrendData]);
  const conditionalStateRows = useMemo<ConditionalStateRow[]>(() => {
    if (!(statsViewOpen && statsTab === "state" && stateDetailTab === "condition")) return [];
    return calculateConditionalStateRows(numbers, currentStateRows, frequencyScopes);
  }, [currentStateRows, frequencyScopes, numbers, stateDetailTab, statsTab, statsViewOpen]);
  const colRowCompareRows = useMemo(() => {
    if (!shouldComputeColRowStats) return [];
    return buildColRowCompareRows(
      colRowStats.rawDistances,
      colRowScope,
      refineRoundStart,
      refineRoundBet,
      refineSortField,
      refineSortDirection,
    );
  }, [colRowScope, colRowStats.rawDistances, refineRoundBet, refineRoundStart, refineSortDirection, refineSortField, shouldComputeColRowStats]);
  const refineCompareRows = useMemo(() => {
    if (!refineViewOpen) return [];
    return buildColRowCompareRows(
      colRowStats.rawDistances,
      refineScope,
      refineRoundStart,
      refineRoundBet,
      refineSortField,
      refineSortDirection,
    );
  }, [colRowStats.rawDistances, refineRoundBet, refineRoundStart, refineScope, refineSortDirection, refineSortField, refineViewOpen]);
  const otherNumberStats = useMemo(
    () => shouldComputeOtherStats && otherTab === "numbers"
      ? calculateOtherNumberStats(numbers, effectiveOtherScope, otherNumberSortField, otherNumberSortDirection)
      : emptyOtherNumberStats,
    [effectiveOtherScope, numbers, otherNumberSortDirection, otherNumberSortField, otherTab, shouldComputeOtherStats],
  );
  const otherLongStats = useMemo(
    () => shouldComputeOtherStats && otherTab === "longs"
      ? calculateOtherLongStats(numbers, otherLongBetCount, otherLongRound)
      : emptyOtherLongStats,
    [numbers, otherLongBetCount, otherLongRound, otherTab, shouldComputeOtherStats],
  );
  const otherRoundBetStats = useMemo(
    () => shouldComputeOtherStats && otherTab === "rounds" && otherRoundTab === "bet"
      ? calculateOtherRoundBet(numbers, effectiveOtherScope)
      : [],
    [effectiveOtherScope, numbers, otherRoundTab, otherTab, shouldComputeOtherStats],
  );
  const otherRoundSummaryStats = useMemo(
    () => shouldComputeOtherStats && otherTab === "rounds" && otherRoundTab === "summary"
      ? calculateOtherRoundSummary(numbers, effectiveOtherScope)
      : [],
    [effectiveOtherScope, numbers, otherRoundTab, otherTab, shouldComputeOtherStats],
  );
  const colRowDetailItems = useMemo(
    () =>
      [0, 1, 2, 4, 5, 6]
        .map((key) => colRowStats.rows.find((item) => item.key === key))
        .filter((item): item is ColRowWave => Boolean(item)),
    [colRowStats.rows],
  );
  const colRowExploreResults = useMemo(
    () => shouldComputeColRowStats ? calculateColRowExplore(colRowStats.rows, colRowExploreRows, colRowExploreRounds) : [],
    [colRowExploreRows, colRowExploreRounds, colRowStats.rows, shouldComputeColRowStats],
  );
  const selectedSessions = useMemo(
    () => sortedSessions.filter((session) => selectedSessionIds.includes(session.id)),
    [selectedSessionIds, sortedSessions],
  );

  function sortGameView(field: GameSortField) {
    if (gameSortField === field) {
      setGameSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setGameSortField(field);
      setGameSortDirection(field === "name" ? "asc" : "desc");
    }
  }

  function sortRefineView(field: RefineSortField) {
    if (field === "name") {
      setRefineSortField("name");
      setRefineSortDirection("asc");
      return;
    }

    if (refineSortField === field) {
      setRefineSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setRefineSortField(field);
      setRefineSortDirection("desc");
    }
  }

  function sortOtherNumbers(field: OtherNumberSortField) {
    if (field === "number") {
      setOtherNumberSortField("number");
      setOtherNumberSortDirection("asc");
      return;
    }

    if (otherNumberSortField === field) {
      setOtherNumberSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setOtherNumberSortField(field);
      setOtherNumberSortDirection("desc");
    }
  }

  function openSimulatorWorkspace() {
    if (simulatorUsesDesktopLayout && simulatorOpen && simulatorDesktopAnalysisOpen) {
      setSimulatorDesktopAnalysisOpen(false);
      return;
    }
    setSimulatorDesktopAnalysisOpen(true);
    setSimulatorOpen(true);
  }

  function closeSimulatorGamePane() {
    if (simulatorUsesDesktopLayout && !simulatorDesktopAnalysisOpen) {
      setSimulatorDesktopAnalysisOpen(true);
    }
    setSimulatorOpen(false);
  }

  function handleSimulatorAnalysisAction() {
    if (simulatorUsesDesktopLayout && !simulatorDesktopAnalysisOpen) {
      setSimulatorDesktopAnalysisOpen(true);
      return;
    }
    closeSimulatorGamePane();
  }

  function updateSimulatorDesktopGameRatio(clientX: number) {
    const viewport = getSimulatorViewportSize();
    const analysisWidth = viewport.width - clientX - simulatorDesktopSplitterLayoutWidth;
    const nextAspect = analysisWidth / viewport.height;
    setSimulatorDesktopAnalysisAspect(clampSimulatorDesktopAnalysisAspect(nextAspect, viewport.width, viewport.height));
  }

  function handleSimulatorDesktopSplitterPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    simulatorDesktopSplitterDraggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function updateSimulatorDesktopSplitterTooltipPosition(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty("--desktop-splitter-tooltip-x", `${event.clientX + 14}px`);
    event.currentTarget.style.setProperty("--desktop-splitter-tooltip-y", `${event.clientY + 14}px`);
  }

  function handleSimulatorDesktopSplitterPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    updateSimulatorDesktopSplitterTooltipPosition(event);
    if (!simulatorDesktopSplitterDraggingRef.current) return;
    updateSimulatorDesktopGameRatio(event.clientX);
  }

  function stopSimulatorDesktopSplitterDrag(event: ReactPointerEvent<HTMLDivElement>) {
    simulatorDesktopSplitterDraggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function reloadGameConfigState() {
    const settings = loadGameBetSettings();
    setAllGameBets(loadGameBets());
    setSelectedBetKeys(settings.bets.map(formatGameBet));
    setSelectedRounds(settings.rounds);
    setSelectedAcrModes(settings.acrModes);
    setSelectedManageBetKeys([]);
  }

  function openConfigView() {
    reloadGameConfigState();
    setDraftWindowMode(windowMode);
    setDraftHomeStatsUseDefault(homeStatsScopes.useDefault);
    setDraftHomeStatsValues(homeStatsScopeInputs(homeStatsScopes.values));
    setDraftThreeNumberHighlightMode(threeNumberHighlightMode);
    setDraftSimulatorDeviceMode(simulatorDeviceMode);
    setDraftSimulateIPhone(simulateIPhone);
    setDraftSimulatorDesktopAnalysisZoom(simulatorDesktopAnalysisZoom);
    setDraftSimulatorAnimationSpeed(simulatorAnimationSpeed);
    void refreshCasinoTables().then((items) => {
      setDraftCasinoTables(items);
      setDraftSelectedCasinoId("");
      setDraftSelectedTableId("");
    });
    setConfigViewOpen(true);
  }

  function openGameView() {
    setColRowViewOpen(false);
    setFrequencyViewOpen(false);
    setDistanceViewOpen(false);
    setRefineViewOpen(false);
    setOtherViewOpen(false);
    setGameViewOpen(true);
  }

  function openColRowView() {
    setGameViewOpen(false);
    setFrequencyViewOpen(false);
    setDistanceViewOpen(false);
    setRefineViewOpen(false);
    setOtherViewOpen(false);
    setColRowViewOpen(true);
  }

  function openFrequencyView() {
    setGameViewOpen(false);
    setColRowViewOpen(false);
    setDistanceViewOpen(false);
    setRefineViewOpen(false);
    setOtherViewOpen(false);
    setFrequencyViewOpen(false);
    setStatsTab("freq");
    setStatsViewOpen(true);
  }

  function openDistanceView() {
    setGameViewOpen(false);
    setColRowViewOpen(false);
    setFrequencyViewOpen(false);
    setRefineViewOpen(false);
    setOtherViewOpen(false);
    setDistanceDetailKey(null);
    setDistanceViewOpen(false);
    setFrequencyDistanceTab("distance");
    setStatsTab("freq");
    setStatsViewOpen(true);
  }

  function openStateView() {
    setGameViewOpen(false);
    setColRowViewOpen(false);
    setFrequencyViewOpen(false);
    setDistanceViewOpen(false);
    setRefineViewOpen(false);
    setOtherViewOpen(false);
    setStatsTab("state");
    setStatsViewOpen(true);
  }

  function openRefineView() {
    setGameViewOpen(false);
    setColRowViewOpen(false);
    setFrequencyViewOpen(false);
    setDistanceViewOpen(false);
    setOtherViewOpen(false);
    setRefineViewOpen(true);
  }

  function openOtherView() {
    setGameViewOpen(false);
    setColRowViewOpen(false);
    setFrequencyViewOpen(false);
    setDistanceViewOpen(false);
    setRefineViewOpen(false);
    setOtherViewOpen(true);
  }

  function toggleBetSelection(bet: number[]) {
    const key = formatGameBet(bet);
    setSelectedBetKeys((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  function toggleRoundSelection(round: number) {
    setSelectedRounds((current) =>
      current.includes(round) ? current.filter((item) => item !== round) : [...current, round].sort((a, b) => a - b),
    );
  }

  function toggleAcrSelection(mode: string) {
    setSelectedAcrModes((current) =>
      current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode],
    );
  }

  function toggleAllBets() {
    setSelectedBetKeys((current) =>
      current.length === allGameBets.length ? [] : allGameBets.map(formatGameBet),
    );
  }

  function toggleAllRounds() {
    setSelectedRounds((current) => (current.length === gameRounds.length ? [] : [...gameRounds]));
  }

  function toggleAllAcrModes() {
    setSelectedAcrModes((current) => (current.length === gameAcrOptions.length ? [] : [...gameAcrOptions]));
  }

  function toggleColRowExploreRow(index: number) {
    setColRowExploreRows((current) => {
      const next = current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index].sort((a, b) => a - b);
      saveColRowExploreSelections(next, colRowExploreRounds);
      return next;
    });
  }

  function toggleColRowExploreRound(round: number) {
    setColRowExploreRounds((current) => {
      const next = current.includes(round)
        ? current.filter((item) => item !== round)
        : [...current, round].sort((a, b) => a - b);
      saveColRowExploreSelections(colRowExploreRows, next);
      return next;
    });
  }

  // ── Casino / table helpers ──

  function userCasinos(): CasinoTable[] {
    return draftCasinoTables.filter((item) => item.parentId === "0" && item.id !== "c_unknown");
  }

  function userTables(casinoId: string): CasinoTable[] {
    return draftCasinoTables.filter(
      (item) => item.parentId === casinoId && !item.id.startsWith("t_unknown_"),
    );
  }

  function generateLocationId(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  async function addCasino() {
    setPromptValue("");
    setPromptDialog({
      title: "添加赌场",
      message: "请输入赌场名称：",
      defaultValue: "",
      confirmText: "添加",
      onConfirm: async (value) => {
        const name = value.trim();
        if (!name) { setNoticeDialog({ title: "添加失败", message: "名称不能为空。" }); return; }
        const casinoId = `c_${generateLocationId()}`;
        const defaultTableId = `t_unknown_${casinoId}`;
        await storage.saveCasinoTable({ id: casinoId, name, parentId: "0" });
        await storage.saveCasinoTable({ id: defaultTableId, name: "未知", parentId: casinoId });
        const items = await refreshCasinoTables();
        setDraftCasinoTables(items);
        setDraftSelectedCasinoId(casinoId);
        setDraftSelectedTableId("");
      },
    });
  }

  async function renameCasino(casino: CasinoTable) {
    setPromptValue(casino.name);
    setPromptDialog({
      title: "重命名赌场",
      message: "请输入新名称：",
      defaultValue: casino.name,
      confirmText: "确定",
      onConfirm: async (value) => {
        const name = value.trim();
        if (!name) { setNoticeDialog({ title: "重命名失败", message: "名称不能为空。" }); return; }
        await storage.saveCasinoTable({ ...casino, name });
        setDraftCasinoTables(await refreshCasinoTables());
        setNoticeDialog({ title: "重命名成功", message: `已更名为"${name}"。` });
      },
    });
  }

  async function deleteCasino(casino: CasinoTable) {
    const tableCount = userTables(casino.id).length;
    const extraMsg = tableCount > 0 ? `其下 ${tableCount} 个桌子也将被删除。` : "";
    setConfirmDialog({
      title: "请确认",
      message: `确定要删除赌场"${casino.name}"吗？${extraMsg}`,
      confirmText: "删除",
      onConfirm: async () => {
        await storage.deleteCasinoTable(casino.id);
        setDraftCasinoTables(await refreshCasinoTables());
        setDraftSelectedCasinoId("");
        setDraftSelectedTableId("");
        setNoticeDialog({ title: "删除成功", message: `赌场"${casino.name}"已删除。` });
      },
    });
  }

  async function addTable() {
    if (!draftSelectedCasinoId) {
      setNoticeDialog({ title: "提示", message: "请先选择一个赌场。" });
      return;
    }
    setPromptValue("");
    setPromptDialog({
      title: "添加桌子",
      message: "请输入桌子名称：",
      defaultValue: "",
      confirmText: "添加",
      onConfirm: async (value) => {
        const name = value.trim();
        if (!name) { setNoticeDialog({ title: "添加失败", message: "名称不能为空。" }); return; }
        const tableId = `t_${generateLocationId()}`;
        await storage.saveCasinoTable({ id: tableId, name, parentId: draftSelectedCasinoId });
        setDraftCasinoTables(await refreshCasinoTables());
        setDraftSelectedTableId(tableId);
      },
    });
  }

  async function renameTable(table: CasinoTable) {
    setPromptValue(table.name);
    setPromptDialog({
      title: "重命名桌子",
      message: "请输入新名称：",
      defaultValue: table.name,
      confirmText: "确定",
      onConfirm: async (value) => {
        const name = value.trim();
        if (!name) { setNoticeDialog({ title: "重命名失败", message: "名称不能为空。" }); return; }
        await storage.saveCasinoTable({ ...table, name });
        setDraftCasinoTables(await refreshCasinoTables());
        setNoticeDialog({ title: "重命名成功", message: `已更名为"${name}"。` });
      },
    });
  }

  async function deleteTable(table: CasinoTable) {
    setConfirmDialog({
      title: "请确认",
      message: `确定要删除桌子"${table.name}"吗？`,
      confirmText: "删除",
      onConfirm: async () => {
        await storage.deleteCasinoTable(table.id);
        setDraftCasinoTables(await refreshCasinoTables());
        setDraftSelectedTableId("");
        setNoticeDialog({ title: "删除成功", message: `桌子"${table.name}"已删除。` });
      },
    });
  }

  function saveConfigView() {
    if (configTab === "interval") {
      if (!draftHomeStatsUseDefault && draftHomeStatsValidation.error) return;
      const nextHomeStatsScopes = {
        useDefault: draftHomeStatsUseDefault,
        values: draftHomeStatsValidation.values ?? homeStatsScopes.values,
      };
      localStorage.setItem(homeStatsScopesKey, JSON.stringify(nextHomeStatsScopes));
      setHomeStatsScopes(nextHomeStatsScopes);
      setWindowMode(draftWindowMode);
      localStorage.setItem(windowModeKey, draftWindowMode);
      setConfigViewOpen(false);
      return;
    }
    if (configTab === "other") {
      setSimulatorDeviceMode(draftSimulatorDeviceMode);
      setSimulateIPhone(draftSimulateIPhone);
      saveSimulateIPhone(draftSimulateIPhone);
      setSimulatorDesktopAnalysisZoom(draftSimulatorDesktopAnalysisZoom);
      setSimulatorAnimationSpeed(draftSimulatorAnimationSpeed);
      setThreeNumberHighlightMode(draftThreeNumberHighlightMode);
      localStorage.setItem(
        simulatorDesktopModeKey,
        draftSimulatorDeviceMode === "desktop" ? "1" : draftSimulatorDeviceMode === "mobile" ? "0" : "9",
      );
      localStorage.setItem(simulatorDesktopAnalysisZoomKey, draftSimulatorDesktopAnalysisZoom.toFixed(2));
      localStorage.setItem(simulatorAnimationSpeedKey, draftSimulatorAnimationSpeed);
      window.dispatchEvent(new Event(displaySettingsEvent));
      localStorage.setItem("londoner.threeNumberHighlightMode", draftThreeNumberHighlightMode);
      setConfigViewOpen(false);
      return;
    }
    if (configTab === "table") {
      setConfigViewOpen(false);
      return;
    }

    const selectedBets = allGameBets.filter((bet) => selectedBetKeys.includes(formatGameBet(bet)));
    if (selectedBets.length <= 0) {
      setNoticeDialog({ title: "打法配置", message: "至少要选择一个打法！" });
      return;
    }
    if (selectedRounds.length <= 0) {
      setNoticeDialog({ title: "打法配置", message: "至少要选择一个轮次！" });
      return;
    }
    if (selectedAcrModes.length <= 0) {
      setNoticeDialog({ title: "打法配置", message: "至少要选择一个行组选项！" });
      return;
    }

    saveGameBetSettings({
      acrModes: selectedAcrModes,
      bets: selectedBets,
      rounds: selectedRounds,
    });
    setGameSettingsRevision((value) => value + 1);
    setConfigViewOpen(false);
  }

  function openBetsManage() {
    setAllGameBets(loadGameBets());
    setSelectedManageBetKeys([]);
    setBetsManageOpen(true);
  }

  function addManagedBet() {
    setPromptValue("");
    setPromptDialog({
      title: "添加打法",
      message: "请输入新打法：",
      defaultValue: "",
      confirmText: "添加",
      onConfirm: (value) => {
        const result = addGameBet(value);
        if (result.error) {
          setNoticeDialog({ title: "添加失败", message: result.error });
          return;
        }
        reloadGameConfigState();
        setAllGameBets(result.bets ?? loadGameBets());
        setGameSettingsRevision((revision) => revision + 1);
      },
    });
  }

  function toggleManageBetSelection(bet: number[]) {
    const key = formatGameBet(bet);
    setSelectedManageBetKeys((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }

  function deleteManagedBets() {
    const selected = allGameBets.filter((bet) => selectedManageBetKeys.includes(formatGameBet(bet)));
    if (selected.length <= 0 || selected.length >= allGameBets.length) return;

    setConfirmDialog({
      title: "请确认",
      message: "确定要删除当前选中的打法吗？",
      confirmText: "删除",
      onConfirm: () => {
        setAllGameBets(deleteGameBets(selected));
        reloadGameConfigState();
        setGameSettingsRevision((revision) => revision + 1);
      },
    });
  }

  function restoreManagedBets() {
    setConfirmDialog({
      title: "请确认",
      message: "确定要重新加入预定义的打法吗？",
      confirmText: "恢复",
      onConfirm: () => {
        setAllGameBets(restoreDefaultGameBets());
        reloadGameConfigState();
        setGameSettingsRevision((revision) => revision + 1);
      },
    });
  }

  // Stats tab content components (inside App for closure access)
  function StatsFrequencyTab() {
    return (
      <div className={`frequency-body ${frequencyDetailKey === null ? "frequency-overview-body" : "frequency-detail-body"}`}>
        {frequencyDetailKey === null ? (
          <>
            <FrequencyOverviewChart frequencyScopes={frequencyScopes} frequencyStats={frequencyStats} onSelect={(key:number) => setFrequencyDetailKey(key)} scopeIndex={frequencyScopeIndex} />
          </>
        ) : (
          <>
            <div className="tabs tabs-grid tabs-grid-6" style={{padding:0}}>
              {frequencyDetailKeys.map((key) => (
                <button className={key === frequencyDetailKey ? "selected" : ""} key={key} onClick={() => setFrequencyDetailKey(key)} type="button">{frequencyBandLabels[key]}</button>
              ))}
            </div>
            <FrequencyDetailChart
              frequencyScopes={frequencyScopes}
              frequencyStats={frequencyStats}
              onBack={() => setFrequencyDetailKey(null)}
              selectedKey={frequencyDetailKey}
            />
          </>
        )}
      </div>
    );
  }

  function StatsDistanceTab() {
    return (
      <div className="distance-body">
        <DistanceOverviewChart distances={distanceStats} onSelect={(key:number) => setDistanceDetailKey(key)} />
        {distanceDetailKey !== null ? (
          <div className="distance-detail-backdrop" onClick={() => setDistanceDetailKey(null)} role="button" tabIndex={0}>
            <DistanceSingleChart distances={distanceStats} selectedKey={distanceDetailKey} />
          </div>
        ) : null}
      </div>
    );
  }

  function selectFrequencyDistanceTab(tab: FrequencyDistanceTab) {
    setFrequencyDistanceTab(tab);
  }

  function StatsFrequencyDistanceTab() {
    return (
      <div className="frequency-distance-body">
        <div className="tabs tabs-top">
          <button
            className={frequencyDistanceTab === "frequency" ? "selected" : ""}
            onClick={() => selectFrequencyDistanceTab("frequency")}
            type="button"
          >
            频率
          </button>
          <button
            className={frequencyDistanceTab === "distance" ? "selected" : ""}
            onClick={() => selectFrequencyDistanceTab("distance")}
            type="button"
          >
            距离
          </button>
        </div>
        {frequencyDistanceTab === "frequency" ? <StatsFrequencyTab /> : <StatsDistanceTab />}
      </div>
    );
  }

  function selectStateDetailTab(tab: StateDetailTab) {
    setStateDetailTab(tab);
    localStorage.setItem(stateDetailTabKey, tab);
  }

  function lockStateMatchSnapshot(row: ConditionalStateRow) {
    setStateMatchSnapshot({
      ...row,
      horizons: row.horizons.map((horizon) => ({ ...horizon })),
      lockedAt: numbers.length,
    });
  }

  function StateCurrentPanel() {
    return (
      <>
        <div className="data-table-wrap">
          <table className="data-table state-table">
            <colgroup>
              <col className="state-col-label" />
              <col className="state-col-score" />
              <col className="state-col-distance" />
              <col className="state-col-percentile" />
              <col className="state-col-frequency" />
              <col className="state-col-delta" />
              <col className="state-col-trend" />
              <col className="state-col-iqr" />
            </colgroup>
            <thead>
              <tr>
                <th>行组</th>
                <th>评分</th>
                <th>距</th>
                <th>分位</th>
                <th>短频</th>
                <th>短长</th>
                <th>节奏</th>
                <th>集中度</th>
              </tr>
            </thead>
            <tbody>
              {currentStateRows.length === 0 ? (
                <tr><td className="data-empty" colSpan={8}>暂无可统计的数据</td></tr>
              ) : currentStateRows.map((row) => (
                <tr className={row.weak ? "state-weak" : ""} key={row.key}>
                  <th>{row.label}</th>
                  <td className="state-score">{row.score}</td>
                  <td>{row.distance}</td>
                  <td>{formatNullablePercent(row.distancePercentile)}</td>
                  <td>{formatNullableSignedPercent(row.shortFrequency)}</td>
                  <td>{formatNullableSignedPercent(row.frequencyDelta)}</td>
                  <td>{formatNullableNumber(row.trend)}</td>
                  <td>{formatNullableNumber(row.iqr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="state-reading">
          {currentStateRows.length > 0 ? (
            currentStateRows.map((row) => {
              const reading = describeCurrentStateRow(row);
              return (
                <p key={row.key}>
                  <span className="state-reading-label">{reading.label}</span>
                  {reading.text}
                </p>
              );
            })
          ) : (
            <p>暂无可解读的数据。</p>
          )}
        </div>
      </>
    );
  }

  function StateConditionPanel() {
    const matchedSnapshotRow = stateMatchSnapshot
      ? conditionalStateRows.find((row) => row.key === stateMatchSnapshot.key)
      : null;
    const snapshotStateText = stateMatchSnapshot
      ? matchedSnapshotRow?.conditionKey === stateMatchSnapshot.conditionKey
        ? "仍一致"
        : "已变化"
      : "";

    return (
      <div className="state-condition-list">
        {stateMatchSnapshot ? (
          <div className="state-match-snapshot">
            <span>
              锁定 {stateMatchSnapshot.lockedAt}口 · {stateMatchSnapshot.label} {stateMatchSnapshot.conditionLabel}
            </span>
            <strong>{snapshotStateText}</strong>
            <button onClick={() => setStateMatchSnapshot(null)} type="button">清</button>
          </div>
        ) : null}
        {conditionalStateRows.length === 0 ? (
          <div className="state-condition-empty">暂无可统计的数据</div>
        ) : conditionalStateRows.map((row) => (
          <section className="state-condition-card" key={row.key}>
            <header>
              <strong>{row.label}</strong>
              <span>{row.conditionLabel}</span>
              <em>样本 {row.sampleCount}</em>
              <button
                className="state-condition-lock"
                onClick={() => lockStateMatchSnapshot(row)}
                type="button"
              >
                锁
              </button>
            </header>
            <div className="state-condition-metrics">
              {row.horizons.map((horizon) => (
                <div className="state-condition-metric" key={horizon.horizon}>
                  <span>{horizon.horizon}口</span>
                  <div className="state-condition-metric-values">
                    <strong>{row.sampleCount > 0 ? `${((horizon.hits / row.sampleCount) * 100).toFixed(0)}%` : "-"}</strong>
                    <em>{horizon.roi === null ? "-" : `${horizon.roi >= 0 ? "+" : ""}${horizon.roi.toFixed(0)}%`}</em>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  function StatsStateTab() {
    return (
      <div className="state-body">
        <div className="tabs tabs-top state-detail-tabs">
          <button
            className={stateDetailTab === "current" ? "selected" : ""}
            onClick={() => selectStateDetailTab("current")}
            type="button"
          >
            当前
          </button>
          <button
            className={stateDetailTab === "condition" ? "selected" : ""}
            onClick={() => selectStateDetailTab("condition")}
            type="button"
          >
            匹配
          </button>
        </div>
        {stateDetailTab === "current" ? <StateCurrentPanel /> : <StateConditionPanel />}
      </div>
    );
  }

  function StatsColRowTab() {
    const items = [0,1,2,4,5,6].map((key) => colRowStats.rows.find((item) => item.key === key)).filter((item): item is ColRowWave => Boolean(item));
    return (
      <div className="colrow-body">
        <div className="tabs tabs-top">
          <button className={colRowTab === "detail" ? "selected" : ""} onClick={() => setColRowTab("detail")} type="button">明细</button>
          <button className={colRowTab === "chart" ? "selected" : ""} onClick={() => setColRowTab("chart")} type="button">统计图</button>
          <button className={colRowTab === "summary" ? "selected" : ""} onClick={() => setColRowTab("summary")} type="button">统计数据</button>
          <button className={colRowTab === "compare" ? "selected" : ""} onClick={() => setColRowTab("compare")} type="button">比较</button>
        </div>
        {colRowTab === "detail" ? <ColRowDetailView items={items} /> : null}
        {colRowTab === "chart" ? <ColRowChartView items={colRowStats.rows.slice(0, 8)} scope={effectiveColRowScope} /> : null}
        {colRowTab === "summary" ? <ColRowSummaryView items={colRowStats.rows.slice(0, 8)} key={`cs-${colRowScope}-${numbers.length}`} results={colRowExploreResults} selectedRounds={colRowExploreRounds} selectedRows={colRowExploreRows} toggleRound={toggleColRowExploreRound} toggleRow={toggleColRowExploreRow} /> : null}
        {colRowTab === "compare" ? (
          <div className="refine-compare">
            <div className="refine-rounds">
              <div className="refine-round-row"><span>从第几轮开始：</span>
                <div className="data-screen-actions refine-round-actions" style={{borderTop:0,padding:0}}>
                  {[0,1,2,3,4,5,6,7,8,9].map((value) => (<button className={value===refineRoundStart?"selected":""} key={value} onClick={()=>setRefineRoundStart(value)} type="button">{value}</button>))}
                </div>
              </div>
              <div className="refine-round-row"><span>打几轮：</span>
                <div className="data-screen-actions refine-round-actions" style={{borderTop:0,padding:0}}>
                  {[1,2,3,4,5,6,7,8,9,10].map((value) => (<button className={value===refineRoundBet?"selected":""} key={value} onClick={()=>setRefineRoundBet(value)} type="button">{value}</button>))}
                </div>
              </div>
            </div>
            <table className="refine-table"><thead><tr>
              <th><button onClick={()=>sortRefineView("name")} type="button">行组{refineSortField==="name"?<SortMark active direction={refineSortDirection}/>:null}</button></th>
              <th><button onClick={()=>sortRefineView("succeeded")} type="button">成功{refineSortField==="succeeded"?<SortMark active direction={refineSortDirection}/>:null}</button></th>
              <th>失败</th>
              <th><button onClick={()=>sortRefineView("failureRate")} type="button">失败率{refineSortField==="failureRate"?<SortMark active direction={refineSortDirection}/>:null}</button></th>
            </tr></thead><tbody>
              {colRowCompareRows.map((item) => (<tr key={item.key}><th>{item.label}</th><td>{item.succeeded}</td><td>{item.failed}</td><td>{(item.failureRate*100).toFixed(2)}%</td></tr>))}
            </tbody></table>
          </div>
        ) : null}
      </div>
    );
  }

  function StatsWaveTab() {
    const w = 360, h = 100, padX = 4, padR = 4, padY = 8;
    const detailChartHeight = h * 1.5;
    const maxSlots = 64;
    const chartW = w - padX - padR;
    const slotW = chartW / maxSlots;
    const rhythmQ3Values = waveRhythmData.flatMap((item) =>
      item.points.map((point) => point.q3).filter((value): value is number => value !== null),
    );
    const yMax = rhythmQ3Values.length > 0 ? Math.min(10, Math.max(4, ...rhythmQ3Values) + 1) : 6;
    const yVal = (v: number) => {
      const visibleValue = yMax >= 10 && v > 10 ? 10.8 : v;
      return padY + ((yMax - visibleValue) / yMax) * (h - padY * 2);
    };
    const rhythmClipTop = yMax >= 10 ? yVal(10.8) : padY;
    const rhythmClipBottom = yVal(0);
    const gridLines = Array.from({ length: yMax }, (_, index) => index + 1);
    const selectedWaveWindow = normalizeWaveRoundWindow(waveWindow);
    const trendValues = waveTrendData.flatMap((item) =>
      item.points.map((point) => point.trend).filter((value): value is number => value !== null),
    );
    const trendMax = trendValues.length > 0
      ? Math.max(0.6, Math.min(4, Math.max(...trendValues.map((value) => Math.abs(value))) + 0.15))
      : 1;
    const trendBaseline = h / 2;
    const trendAmplitude = trendBaseline - padY;
    const trendY = (value: number) => {
      const capped = Math.max(-trendMax, Math.min(trendMax, value));
      return trendBaseline - (capped / trendMax) * trendAmplitude;
    };
    const concentrationValues = waveConcentrationData.flatMap((item) =>
      item.points.map((point) => point.trend).filter((value): value is number => value !== null),
    );
    const concentrationMax = concentrationValues.length > 0
      ? Math.max(0.6, Math.min(4, Math.max(...concentrationValues.map((value) => Math.abs(value))) + 0.15))
      : 1;
    const concentrationY = (value: number) => {
      const capped = Math.max(-concentrationMax, Math.min(concentrationMax, value));
      return trendBaseline - (capped / concentrationMax) * trendAmplitude;
    };
    const selectedWaveRhythm = waveDetailLabel ? waveRhythmData.find((item) => item.label === waveDetailLabel) : null;
    const selectedWaveTrend = waveDetailLabel ? waveTrendData.find((item) => item.label === waveDetailLabel) : null;
    const selectedWaveConcentration = waveDetailLabel ? waveConcentrationData.find((item) => item.label === waveDetailLabel) : null;
    const currentWaveVisibility = waveVisibility[waveTab];
    const shouldShowWaveSeries = (label: string, tab: "rhythm" | "trend" | "concentration") => {
      const visibility = waveVisibility[tab];
      if (label.endsWith("组")) return visibility.groups;
      if (label.endsWith("行")) return visibility.rows;
      return true;
    };
    const visibleWaveRhythmData = waveRhythmData.filter((item) => shouldShowWaveSeries(item.label, "rhythm"));
    const visibleWaveTrendData = waveTrendData.filter((item) => shouldShowWaveSeries(item.label, "trend"));
    const visibleWaveConcentrationData = waveConcentrationData.filter((item) => shouldShowWaveSeries(item.label, "concentration"));
    const toggleWaveVisibility = (kind: "groups" | "rows") => {
      const next = !waveVisibility[waveTab][kind];
      setWaveVisibility((current) => ({
        ...current,
        [waveTab]: {
          ...current[waveTab],
          [kind]: next,
        },
      }));
      localStorage.setItem(`londoner.wave.${waveTab}.${kind}`, next ? "1" : "0");
    };
    const renderWaveVisibilityButtons = () => (
      <div className="wave-visibility-row" aria-label="波浪显示范围">
        <button className={currentWaveVisibility.groups ? "selected" : ""} onClick={() => toggleWaveVisibility("groups")} type="button">组</button>
        <button className={currentWaveVisibility.rows ? "selected" : ""} onClick={() => toggleWaveVisibility("rows")} type="button">行</button>
      </div>
    );
    const renderWaveScopeButtons = (className = "") => (
      <div className={`scope-row${className ? ` ${className}` : ""}`} style={{marginTop:6, paddingLeft:8}}>
        {waveRoundWindowOptions.map(n => (
          <button key={n} className={selectedWaveWindow === n ? "selected" : ""} onClick={() => { setWaveWindow(n); localStorage.setItem("londoner.waveWindow", String(n)); }} type="button">{n}</button>
        ))}
      </div>
    );
    const openWaveDetail = (label: string) => setWaveDetailLabel(label);
    const returnToWaveTab = (tab: "rhythm" | "trend" | "concentration") => {
      setWaveTab(tab);
      setWaveDetailLabel(null);
    };
    const renderWaveLabelButton = (label: string) => (
      <button className="wave-card-label-sidebar wave-card-label-button" onClick={() => openWaveDetail(label)} type="button">
        <span className="wave-card-label-text">{label}</span>
      </button>
    );
    const renderRhythmDetailChart = (wd: WaveRhythmSeries) => {
      const pointCount = wd.points.length;
      const overflow = pointCount > maxSlots;
      const stepX = overflow ? slotW : (pointCount > 1 ? chartW / (pointCount - 1) : chartW);
      const svgW = overflow ? padX + Math.max(0, pointCount - 1) * slotW + padR : w;
      const lineEnd = pointCount > 1
        ? (overflow ? padX + (pointCount - 1) * slotW : w - padR)
        : w - padR;
      const clipId = `wave-rhythm-detail-clip-${wd.label}`;
      const bandPaths: Array<{ path: string; weak: boolean }> = [];
      const lineSegments: Array<{ points: string; weak: boolean }> = [];
      const overLimitBandPaths: Array<{ path: string; weak: boolean }> = [];
      let bandRun: Array<{ index: number; q1: number; q3: number; weak: boolean }> = [];
      let lineRun: Array<{ index: number; median: number; weak: boolean }> = [];
      let overLimitBandRun: Array<{ index: number; q3: number; weak: boolean }> = [];

      const flushBandRun = (weak: boolean) => {
        if (bandRun.length < 2) {
          bandRun = [];
          return;
        }
        let path = "";
        for (let j = 0; j < bandRun.length; j += 1) {
          const point = bandRun[j];
          const x = padX + point.index * stepX;
          path += `${j === 0 ? "M" : "L"}${x.toFixed(1)},${yVal(point.q3).toFixed(1)} `;
        }
        for (let j = bandRun.length - 1; j >= 0; j -= 1) {
          const point = bandRun[j];
          const x = padX + point.index * stepX;
          path += `L${x.toFixed(1)},${yVal(point.q1).toFixed(1)} `;
        }
        bandPaths.push({ path: `${path}Z`, weak });
        bandRun = [];
      };

      const flushOverLimitBandRun = (weak: boolean) => {
        if (overLimitBandRun.length < 2) {
          overLimitBandRun = [];
          return;
        }
        let path = "";
        for (let j = 0; j < overLimitBandRun.length; j += 1) {
          const point = overLimitBandRun[j];
          const x = padX + point.index * stepX;
          path += `${j === 0 ? "M" : "L"}${x.toFixed(1)},${yVal(point.q3).toFixed(1)} `;
        }
        for (let j = overLimitBandRun.length - 1; j >= 0; j -= 1) {
          const point = overLimitBandRun[j];
          const x = padX + point.index * stepX;
          path += `L${x.toFixed(1)},${yVal(10).toFixed(1)} `;
        }
        overLimitBandPaths.push({ path: `${path}Z`, weak });
        overLimitBandRun = [];
      };

      const flushLineRun = (weak: boolean) => {
        if (lineRun.length >= 2) {
          lineSegments.push({ weak, points: lineRun.map((point) => {
            const x = padX + point.index * stepX;
            return `${x.toFixed(1)},${yVal(point.median).toFixed(1)}`;
          }).join(" ") });
        }
        lineRun = [];
      };

      wd.points.forEach((point, index) => {
        if (point.q1 === null || point.q3 === null || point.median === null) {
          flushBandRun(bandRun[0]?.weak ?? false);
          flushOverLimitBandRun(overLimitBandRun[0]?.weak ?? false);
          flushLineRun(lineRun[0]?.weak ?? false);
          return;
        }
        const weak = point.gapCount < 3;
        if (bandRun.length > 0 && bandRun[0].weak !== weak) flushBandRun(bandRun[0].weak);
        if (lineRun.length > 0 && lineRun[0].weak !== weak) flushLineRun(lineRun[0].weak);
        bandRun.push({ index, q1: point.q1, q3: point.q3, weak });
        lineRun.push({ index, median: point.median, weak });
        if (point.q3 > 10) {
          if (overLimitBandRun.length > 0 && overLimitBandRun[0].weak !== weak) {
            flushOverLimitBandRun(overLimitBandRun[0].weak);
          }
          overLimitBandRun.push({ index, q3: point.q3, weak });
        } else {
          flushOverLimitBandRun(overLimitBandRun[0]?.weak ?? false);
        }
      });
      flushBandRun(bandRun[0]?.weak ?? false);
      flushOverLimitBandRun(overLimitBandRun[0]?.weak ?? false);
      flushLineRun(lineRun[0]?.weak ?? false);

      return (
        <div className="wave-detail-chart">
          <div className="wave-scroll" style={{overflowX: overflow ? "auto" : "hidden", WebkitOverflowScrolling:"touch"}} ref={(el) => { if (el && overflow) el.scrollLeft = el.scrollWidth; }}>
            <svg className="wave-sparkline" viewBox={"0 0 " + svgW + " " + h} preserveAspectRatio="none" role="img" style={{width: overflow ? svgW : "100%", height: detailChartHeight}}>
              <defs>
                <clipPath id={clipId}>
                  <rect x={padX} y={rhythmClipTop} width={lineEnd - padX} height={rhythmClipBottom - rhythmClipTop} />
                </clipPath>
              </defs>
              <rect x={padX} y={padY} width={lineEnd - padX} height={h - padY * 2} fill="#fafaf7" rx="2" />
              <line x1={padX} x2={lineEnd} y1={yVal(0)} y2={yVal(0)} stroke="#9a7a5a" strokeWidth="1" />
              {gridLines.map((g) => (
                <line key={"g" + g} x1={padX} x2={lineEnd} y1={yVal(g)} y2={yVal(g)} stroke={g % 5 === 0 ? "#c0ae98" : "#e0d8cc"} strokeWidth={g % 5 === 0 ? "0.7" : "0.5"} />
              ))}
              <g clipPath={`url(#${clipId})`}>
                {bandPaths.map((item, index) => (
                  <path d={item.path} fill={item.weak ? "#463f3080" : "#c8b898aa"} key={`band-${index}`} stroke="none" />
                ))}
                {lineSegments.map((item, index) => (
                  <polyline fill="none" key={`line-${index}`} points={item.points} stroke={item.weak ? "#5c5134" : "#c0a860"} strokeWidth={item.weak ? "1.3" : "1.5"} />
                ))}
                {overLimitBandPaths.map((item, index) => (
                  <path d={item.path} fill={item.weak ? "#5f3a1a88" : "#8f5a20aa"} key={`over-band-${index}`} stroke="none" />
                ))}
              </g>
            </svg>
          </div>
        </div>
      );
    };
    const renderDeltaDetailChart = (
      wd: WaveTrendSeries | WaveConcentrationSeries,
      yOf: (value: number) => number,
      maxValue: number,
      positiveColors: { area: string; weakArea: string; line: string; weakLine: string },
      negativeColors: { area: string; weakArea: string; line: string; weakLine: string },
    ) => {
      const pointCount = wd.points.length;
      const overflow = pointCount > maxSlots;
      const stepX = overflow ? slotW : (pointCount > 1 ? chartW / (pointCount - 1) : chartW);
      const svgW = overflow ? padX + Math.max(0, pointCount - 1) * slotW + padR : w;
      const lineEnd = pointCount > 1
        ? (overflow ? padX + (pointCount - 1) * slotW : w - padR)
        : w - padR;
      const segments: Array<{
        area: string;
        line: string;
        positive: boolean;
        weak: boolean;
      }> = [];

      for (let index = 1; index < wd.points.length; index += 1) {
        const prev = wd.points[index - 1];
        const current = wd.points[index];
        if (prev.trend === null || current.trend === null) continue;
        const x1 = padX + (index - 1) * stepX;
        const x2 = padX + index * stepX;
        const y1 = yOf(prev.trend);
        const y2 = yOf(current.trend);
        const positive = (prev.trend + current.trend) / 2 >= 0;
        const weak = prev.weak || current.weak;
        segments.push({
          area: `${x1.toFixed(1)},${trendBaseline.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${trendBaseline.toFixed(1)}`,
          line: `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
          positive,
          weak,
        });
      }

      return (
        <div className="wave-detail-chart">
          <div className="wave-scroll" style={{overflowX: overflow ? "auto" : "hidden", WebkitOverflowScrolling:"touch"}} ref={(el) => { if (el && overflow) el.scrollLeft = el.scrollWidth; }}>
            <svg className="wave-sparkline" viewBox={"0 0 " + svgW + " " + h} preserveAspectRatio="none" role="img" style={{width: overflow ? svgW : "100%", height: detailChartHeight}}>
              <rect x={padX} y={padY} width={lineEnd - padX} height={h - padY * 2} fill="#fafaf7" rx="2" />
              <line x1={padX} x2={lineEnd} y1={yOf(maxValue / 2)} y2={yOf(maxValue / 2)} stroke="#e0d8cc" strokeWidth="0.5" />
              <line x1={padX} x2={lineEnd} y1={trendBaseline} y2={trendBaseline} stroke="#9a7a5a" strokeWidth="1" />
              <line x1={padX} x2={lineEnd} y1={yOf(-maxValue / 2)} y2={yOf(-maxValue / 2)} stroke="#e0d8cc" strokeWidth="0.5" />
              {segments.map((segment, index) => {
                const colors = segment.positive ? positiveColors : negativeColors;
                return (
                  <polygon
                    fill={segment.weak ? colors.weakArea : colors.area}
                    key={`area-${index}`}
                    points={segment.area}
                  />
                );
              })}
              {segments.map((segment, index) => {
                const colors = segment.positive ? positiveColors : negativeColors;
                return (
                  <polyline
                    fill="none"
                    key={`line-${index}`}
                    points={segment.line}
                    stroke={segment.weak ? colors.weakLine : colors.line}
                    strokeLinecap="round"
                    strokeWidth={segment.weak ? "1.3" : "1.7"}
                  />
                );
              })}
            </svg>
          </div>
        </div>
      );
    };
    return (
      <>
      <div className="prediction-body" style={{padding:0}}>
        <div className="tabs tabs-top">
          <button className={waveTab === "rhythm" ? "selected" : ""} onClick={() => setWaveTab("rhythm")} type="button">节奏</button>
          <button className={waveTab === "trend" ? "selected" : ""} onClick={() => setWaveTab("trend")} type="button">趋势</button>
          <button className={waveTab === "concentration" ? "selected" : ""} onClick={() => setWaveTab("concentration")} type="button">集中度</button>
        </div>
        {renderWaveVisibilityButtons()}
        {waveTab === "rhythm" ? (
          <>
            <div className="wave-grid" style={{padding:"0 10px"}}>
              {visibleWaveRhythmData.map((wd) => {
                const pointCount = wd.points.length;
                const overflow = pointCount > maxSlots;
                const stepX = overflow ? slotW : (pointCount > 1 ? chartW / (pointCount - 1) : chartW);
                const svgW = overflow ? padX + Math.max(0, pointCount - 1) * slotW + padR : w;
                const lineEnd = pointCount > 1
                  ? (overflow ? padX + (pointCount - 1) * slotW : w - padR)
                  : w - padR;
                const clipId = `wave-rhythm-clip-${wd.label}`;
                const bandPaths: Array<{ path: string; weak: boolean }> = [];
                const lineSegments: Array<{ points: string; weak: boolean }> = [];
                const overLimitBandPaths: Array<{ path: string; weak: boolean }> = [];
                const overLimitLineSegments: Array<{ points: string; weak: boolean }> = [];
                const overLimitLineDots: Array<{ x: number; y: number }> = [];
                let bandRun: Array<{ index: number; q1: number; q3: number; weak: boolean }> = [];
                let lineRun: Array<{ index: number; median: number; weak: boolean }> = [];
                let overLimitBandRun: Array<{ index: number; q3: number; weak: boolean }> = [];

                const flushBandRun = (weak: boolean) => {
                  if (bandRun.length < 2) {
                    bandRun = [];
                    return;
                  }
                  let path = "";
                  for (let j = 0; j < bandRun.length; j += 1) {
                    const point = bandRun[j];
                    const x = padX + point.index * stepX;
                    path += `${j === 0 ? "M" : "L"}${x.toFixed(1)},${yVal(point.q3).toFixed(1)} `;
                  }
                  for (let j = bandRun.length - 1; j >= 0; j -= 1) {
                    const point = bandRun[j];
                    const x = padX + point.index * stepX;
                    path += `L${x.toFixed(1)},${yVal(point.q1).toFixed(1)} `;
                  }
                  bandPaths.push({ path: `${path}Z`, weak });
                  bandRun = [];
                };

                const flushOverLimitBandRun = (weak: boolean) => {
                  if (overLimitBandRun.length < 2) {
                    overLimitBandRun = [];
                    return;
                  }
                  let path = "";
                  for (let j = 0; j < overLimitBandRun.length; j += 1) {
                    const point = overLimitBandRun[j];
                    const x = padX + point.index * stepX;
                    path += `${j === 0 ? "M" : "L"}${x.toFixed(1)},${yVal(point.q3).toFixed(1)} `;
                  }
                  for (let j = overLimitBandRun.length - 1; j >= 0; j -= 1) {
                    const point = overLimitBandRun[j];
                    const x = padX + point.index * stepX;
                    path += `L${x.toFixed(1)},${yVal(10).toFixed(1)} `;
                  }
                  overLimitBandPaths.push({ path: `${path}Z`, weak });
                  overLimitBandRun = [];
                };

                const flushLineRun = (weak: boolean) => {
                  if (lineRun.length >= 2) {
                    lineSegments.push({ weak, points: lineRun.map((point) => {
                      const x = padX + point.index * stepX;
                      return `${x.toFixed(1)},${yVal(point.median).toFixed(1)}`;
                    }).join(" ") });
                  }
                  lineRun = [];
                };

                const flushOverLimitLineRun = (run: Array<{ index: number; median: number; weak: boolean }>, weak: boolean) => {
                  if (run.length >= 2) {
                    overLimitLineSegments.push({ weak, points: run.map((point) => {
                      const x = padX + point.index * stepX;
                      return `${x.toFixed(1)},${yVal(point.median).toFixed(1)}`;
                    }).join(" ") });
                  } else if (run.length === 1) {
                    const point = run[0];
                    overLimitLineDots.push({
                      x: padX + point.index * stepX,
                      y: yVal(point.median),
                    });
                  }
                };

                wd.points.forEach((point, index) => {
                  if (point.q1 === null || point.q3 === null || point.median === null) {
                    flushBandRun(bandRun[0]?.weak ?? false);
                    flushOverLimitBandRun(overLimitBandRun[0]?.weak ?? false);
                    flushLineRun(lineRun[0]?.weak ?? false);
                    return;
                  }
                  const weak = point.gapCount < 3;
                  if (bandRun.length > 0 && bandRun[0].weak !== weak) flushBandRun(bandRun[0].weak);
                  if (lineRun.length > 0 && lineRun[0].weak !== weak) flushLineRun(lineRun[0].weak);

                  bandRun.push({ index, q1: point.q1, q3: point.q3, weak });
                  lineRun.push({ index, median: point.median, weak });
                  if (point.q3 > 10) {
                    if (overLimitBandRun.length > 0 && overLimitBandRun[0].weak !== weak) {
                      flushOverLimitBandRun(overLimitBandRun[0].weak);
                    }
                    overLimitBandRun.push({ index, q3: point.q3, weak });
                  } else {
                    flushOverLimitBandRun(overLimitBandRun[0]?.weak ?? false);
                  }
                });
                flushBandRun(bandRun[0]?.weak ?? false);
                flushOverLimitBandRun(overLimitBandRun[0]?.weak ?? false);
                flushLineRun(lineRun[0]?.weak ?? false);

                let overLimitRun: Array<{ index: number; median: number; weak: boolean }> = [];
                wd.points.forEach((point, index) => {
                  if (point.median !== null && point.median > 10) {
                    const weak = point.gapCount < 3;
                    if (overLimitRun.length > 0 && overLimitRun[0].weak !== weak) {
                      flushOverLimitLineRun(overLimitRun, overLimitRun[0].weak);
                      overLimitRun = [];
                    }
                    overLimitRun.push({ index, median: point.median, weak });
                    return;
                  }
                  flushOverLimitLineRun(overLimitRun, overLimitRun[0]?.weak ?? false);
                  overLimitRun = [];
                });
                flushOverLimitLineRun(overLimitRun, overLimitRun[0]?.weak ?? false);

                return (
                  <div className="wave-card" key={wd.label} style={{display:"flex", flexDirection:"row", alignItems:"stretch"}}>
                    {renderWaveLabelButton(wd.label)}
                    <div className="wave-scroll wave-chart-trigger" onClick={() => openWaveDetail(wd.label)} style={{flex:1, minWidth:0, overflowX: overflow ? "auto" : "hidden", WebkitOverflowScrolling:"touch"}} ref={(el) => { if (el && overflow) el.scrollLeft = el.scrollWidth; }}>
                    <svg className="wave-sparkline" viewBox={"0 0 " + svgW + " " + h} preserveAspectRatio="none" role="img" style={{width: overflow ? svgW : "100%", height: h}}>
                      <defs>
                        <clipPath id={clipId}>
                          <rect x={padX} y={rhythmClipTop} width={lineEnd - padX} height={rhythmClipBottom - rhythmClipTop} />
                        </clipPath>
                      </defs>
                      <rect x={padX} y={padY} width={lineEnd - padX} height={h - padY * 2} fill="#fafaf7" rx="2" />
                      <line x1={padX} x2={lineEnd} y1={yVal(0)} y2={yVal(0)} stroke="#9a7a5a" strokeWidth="1" />
                      {gridLines.map((g) => (
                        <line key={"g" + g} x1={padX} x2={lineEnd} y1={yVal(g)} y2={yVal(g)} stroke={g % 5 === 0 ? "#c0ae98" : "#e0d8cc"} strokeWidth={g % 5 === 0 ? "0.7" : "0.5"} />
                      ))}
                      <g clipPath={`url(#${clipId})`}>
                        {bandPaths.map((item, index) => (
                          <path d={item.path} fill={item.weak ? "#463f3080" : "#c8b898aa"} key={`band-${index}`} stroke="none" />
                        ))}
                        {lineSegments.map((item, index) => (
                          <polyline fill="none" key={`line-${index}`} points={item.points} stroke={item.weak ? "#5c5134" : "#c0a860"} strokeWidth={item.weak ? "1.3" : "1.5"} />
                        ))}
                        {overLimitBandPaths.map((item, index) => (
                          <path d={item.path} fill={item.weak ? "#5f3a1a88" : "#8f5a20aa"} key={`over-band-${index}`} stroke="none" />
                        ))}
                        {overLimitLineSegments.map((item, index) => (
                          <polyline fill="none" key={`over-line-${index}`} points={item.points} stroke={item.weak ? "#6a411e" : "#a96a2a"} strokeLinecap="round" strokeWidth={item.weak ? "1.6" : "2"} />
                        ))}
                        {overLimitLineDots.map((point, index) => (
                          <circle cx={point.x.toFixed(1)} cy={point.y.toFixed(1)} fill="#a96a2a" key={`over-dot-${index}`} r="1.6" />
                        ))}
                      </g>
                    </svg>
                    </div>
                  </div>
                );
              })}
            </div>
            {renderWaveScopeButtons()}
          </>
        ) : waveTab === "trend" ? (
          <>
            <div className="wave-grid" style={{padding:"0 10px"}}>
              {visibleWaveTrendData.map((wd) => {
                const pointCount = wd.points.length;
                const overflow = pointCount > maxSlots;
                const stepX = overflow ? slotW : (pointCount > 1 ? chartW / (pointCount - 1) : chartW);
                const svgW = overflow ? padX + Math.max(0, pointCount - 1) * slotW + padR : w;
                const lineEnd = pointCount > 1
                  ? (overflow ? padX + (pointCount - 1) * slotW : w - padR)
                  : w - padR;
                const segments: Array<{
                  area: string;
                  line: string;
                  faster: boolean;
                  weak: boolean;
                }> = [];

                for (let index = 1; index < wd.points.length; index += 1) {
                  const prev = wd.points[index - 1];
                  const current = wd.points[index];
                  if (prev.trend === null || current.trend === null) continue;
                  const x1 = padX + (index - 1) * stepX;
                  const x2 = padX + index * stepX;
                  const y1 = trendY(prev.trend);
                  const y2 = trendY(current.trend);
                  const faster = (prev.trend + current.trend) / 2 >= 0;
                  const weak = prev.weak || current.weak;
                  segments.push({
                    area: `${x1.toFixed(1)},${trendBaseline.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${trendBaseline.toFixed(1)}`,
                    line: `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
                    faster,
                    weak,
                  });
                }

                return (
                  <div className="wave-card" key={wd.label} style={{display:"flex", flexDirection:"row", alignItems:"stretch"}}>
                    {renderWaveLabelButton(wd.label)}
                    <div className="wave-scroll wave-chart-trigger" onClick={() => openWaveDetail(wd.label)} style={{flex:1, minWidth:0, overflowX: overflow ? "auto" : "hidden", WebkitOverflowScrolling:"touch"}} ref={(el) => { if (el && overflow) el.scrollLeft = el.scrollWidth; }}>
                    <svg className="wave-sparkline" viewBox={"0 0 " + svgW + " " + h} preserveAspectRatio="none" role="img" style={{width: overflow ? svgW : "100%", height: h}}>
                      <rect x={padX} y={padY} width={lineEnd - padX} height={h - padY * 2} fill="#fafaf7" rx="2" />
                      <line x1={padX} x2={lineEnd} y1={trendY(trendMax / 2)} y2={trendY(trendMax / 2)} stroke="#e0d8cc" strokeWidth="0.5" />
                      <line x1={padX} x2={lineEnd} y1={trendBaseline} y2={trendBaseline} stroke="#9a7a5a" strokeWidth="1" />
                      <line x1={padX} x2={lineEnd} y1={trendY(-trendMax / 2)} y2={trendY(-trendMax / 2)} stroke="#e0d8cc" strokeWidth="0.5" />
                      {segments.map((segment, index) => (
                        <polygon
                          fill={segment.faster ? (segment.weak ? "#4f2d2b70" : "#9449417f") : (segment.weak ? "#334a3970" : "#588a6188")}
                          key={`area-${index}`}
                          points={segment.area}
                        />
                      ))}
                      {segments.map((segment, index) => (
                        <polyline
                          fill="none"
                          key={`line-${index}`}
                          points={segment.line}
                          stroke={segment.faster ? (segment.weak ? "#70433f" : "#bc6258") : (segment.weak ? "#4d6751" : "#7aab7a")}
                          strokeLinecap="round"
                          strokeWidth={segment.weak ? "1.3" : "1.7"}
                        />
                      ))}
                    </svg>
                    </div>
                  </div>
                );
              })}
            </div>
            {renderWaveScopeButtons()}
          </>
        ) : (
          <>
            <div className="wave-grid" style={{padding:"0 10px"}}>
              {visibleWaveConcentrationData.map((wd) => {
                const pointCount = wd.points.length;
                const overflow = pointCount > maxSlots;
                const stepX = overflow ? slotW : (pointCount > 1 ? chartW / (pointCount - 1) : chartW);
                const svgW = overflow ? padX + Math.max(0, pointCount - 1) * slotW + padR : w;
                const lineEnd = pointCount > 1
                  ? (overflow ? padX + (pointCount - 1) * slotW : w - padR)
                  : w - padR;
                const segments: Array<{
                  area: string;
                  line: string;
                  concentrated: boolean;
                  weak: boolean;
                }> = [];

                for (let index = 1; index < wd.points.length; index += 1) {
                  const prev = wd.points[index - 1];
                  const current = wd.points[index];
                  if (prev.trend === null || current.trend === null) continue;
                  const x1 = padX + (index - 1) * stepX;
                  const x2 = padX + index * stepX;
                  const y1 = concentrationY(prev.trend);
                  const y2 = concentrationY(current.trend);
                  const concentrated = (prev.trend + current.trend) / 2 >= 0;
                  const weak = prev.weak || current.weak;
                  segments.push({
                    area: `${x1.toFixed(1)},${trendBaseline.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${trendBaseline.toFixed(1)}`,
                    line: `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
                    concentrated,
                    weak,
                  });
                }

                return (
                  <div className="wave-card" key={wd.label} style={{display:"flex", flexDirection:"row", alignItems:"stretch"}}>
                    {renderWaveLabelButton(wd.label)}
                    <div className="wave-scroll wave-chart-trigger" onClick={() => openWaveDetail(wd.label)} style={{flex:1, minWidth:0, overflowX: overflow ? "auto" : "hidden", WebkitOverflowScrolling:"touch"}} ref={(el) => { if (el && overflow) el.scrollLeft = el.scrollWidth; }}>
                    <svg className="wave-sparkline" viewBox={"0 0 " + svgW + " " + h} preserveAspectRatio="none" role="img" style={{width: overflow ? svgW : "100%", height: h}}>
                      <rect x={padX} y={padY} width={lineEnd - padX} height={h - padY * 2} fill="#fafaf7" rx="2" />
                      <line x1={padX} x2={lineEnd} y1={concentrationY(concentrationMax / 2)} y2={concentrationY(concentrationMax / 2)} stroke="#e0d8cc" strokeWidth="0.5" />
                      <line x1={padX} x2={lineEnd} y1={trendBaseline} y2={trendBaseline} stroke="#9a7a5a" strokeWidth="1" />
                      <line x1={padX} x2={lineEnd} y1={concentrationY(-concentrationMax / 2)} y2={concentrationY(-concentrationMax / 2)} stroke="#e0d8cc" strokeWidth="0.5" />
                      {segments.map((segment, index) => (
                        <polygon
                          fill={segment.concentrated ? (segment.weak ? "#3f315970" : "#755da088") : (segment.weak ? "#2b435b70" : "#527eae88")}
                          key={`area-${index}`}
                          points={segment.area}
                        />
                      ))}
                      {segments.map((segment, index) => (
                        <polyline
                          fill="none"
                          key={`line-${index}`}
                          points={segment.line}
                          stroke={segment.concentrated ? (segment.weak ? "#50416b" : "#9b82c8") : (segment.weak ? "#38516a" : "#75a3d0")}
                          strokeLinecap="round"
                          strokeWidth={segment.weak ? "1.3" : "1.7"}
                        />
                      ))}
                    </svg>
                    </div>
                  </div>
                );
              })}
            </div>
            {renderWaveScopeButtons()}
          </>
        )}
      </div>
      {selectedWaveRhythm && selectedWaveTrend && selectedWaveConcentration ? (
        <section className="data-screen wave-detail-screen" aria-label={`${selectedWaveRhythm.label}波浪对照`}>
          <header className="data-screen-head">
            <strong>{selectedWaveRhythm.label}</strong>
            <button className="close-button title-close-button" onClick={() => setWaveDetailLabel(null)} type="button">x</button>
          </header>
          <div className="wave-detail-body">
            <section className="wave-detail-panel wave-detail-panel-trigger" onClick={() => returnToWaveTab("rhythm")}>
              <h2>节奏</h2>
              {renderRhythmDetailChart(selectedWaveRhythm)}
            </section>
            <section className="wave-detail-panel wave-detail-panel-trigger" onClick={() => returnToWaveTab("trend")}>
              <h2>趋势</h2>
              {renderDeltaDetailChart(
                selectedWaveTrend,
                trendY,
                trendMax,
                { area: "#9449417f", weakArea: "#4f2d2b70", line: "#bc6258", weakLine: "#70433f" },
                { area: "#588a6188", weakArea: "#334a3970", line: "#7aab7a", weakLine: "#4d6751" },
              )}
            </section>
            <section className="wave-detail-panel wave-detail-panel-trigger" onClick={() => returnToWaveTab("concentration")}>
              <h2>集中度</h2>
              {renderDeltaDetailChart(
                selectedWaveConcentration,
                concentrationY,
                concentrationMax,
                { area: "#755da088", weakArea: "#3f315970", line: "#9b82c8", weakLine: "#50416b" },
                { area: "#527eae88", weakArea: "#2b435b70", line: "#75a3d0", weakLine: "#38516a" },
              )}
            </section>
            {renderWaveScopeButtons("wave-detail-scope-row")}
          </div>
        </section>
      ) : null}
      </>
    );
  }

  function StatsNumberZoneTab() {
    const selectSnapshotSortMode = (mode: "number" | "group" | "three") => {
      setSnapshotSortMode(mode);
      localStorage.setItem("londoner.snapshotSortMode", mode);
    };

    return (
      <>
        <div className="tabs tabs-top tabs-solid">
          <button className={numberZoneSubTab === "snapshot" ? "selected" : ""} onClick={() => setNumberZoneSubTab("snapshot")} type="button">快照</button>
          <button className={numberZoneSubTab === "zone" ? "selected" : ""} onClick={() => setNumberZoneSubTab("zone")} type="button">号码</button>
        </div>
        {numberZoneSubTab === "snapshot" ? (
          <div className="group-block-body">
            <div className="group-block-head">
              <button
                aria-pressed={snapshotSortMode === "group"}
                className={snapshotSortMode === "group" ? "selected" : ""}
                onClick={() => selectSnapshotSortMode("group")}
                type="button"
              >组{snapshotSortMode === "group" ? <span aria-hidden="true">▼</span> : null}</button>
              <span className="group-block-head-static">6数字</span>
              <button
                aria-pressed={snapshotSortMode === "three"}
                className={snapshotSortMode === "three" ? "selected" : ""}
                onClick={() => selectSnapshotSortMode("three")}
                type="button"
              >3数字{snapshotSortMode === "three" ? <span aria-hidden="true">▼</span> : null}</button>
              <button
                aria-pressed={snapshotSortMode === "number"}
                className={snapshotSortMode === "number" ? "selected" : ""}
                onClick={() => selectSnapshotSortMode("number")}
                type="button"
              >号码{snapshotSortMode === "number" ? <span aria-hidden="true">▼</span> : null}</button>
            </div>
            <div className="group-block-grid">
              {snapshotSortMode !== "number" ? (
                <>
                  <div className="group-block-band group-block-band-first" aria-hidden="true" />
                  <div className="group-block-band group-block-band-second" aria-hidden="true" />
                  <div className="group-block-band group-block-band-third" aria-hidden="true" />
                </>
              ) : null}
              {orderedSnapshotStreets.map((item, index) => (
                <div className={`group-block-row${item.highlighted ? " highlighted" : ""}${threeNumberDimmedSet.has(item.wi) ? (threeNumberHighlightMode === "dim" ? " dimmed" : " highlight-distant") : ""}`} key={`row-${item.wi}`} style={{ gridRow: `${index + 1}` }}>
                  {[chaseThreeStreetStart(item.wi), chaseThreeStreetStart(item.wi) + 1, chaseThreeStreetEnd(item.wi)].map((value) => (
                    <span className={latestNumber === value ? "current" : ""} key={value}>{value}</span>
                  ))}
                </div>
              ))}
              <div className="group-block-row-stats" style={{ gridRow: "13" }}>
                {rowBlockSnapshot.map((item) => (
                  <div className={`group-block-row-stat${item.highlighted ? " highlighted" : ""}`} key={item.ri}>
                    <span className="group-block-row-label">{item.label}</span>
                    <strong>{renderGroupBlockDistance(item)}</strong>
                  </div>
                ))}
              </div>
              <div className="group-block-dim-buttons" aria-label="三数字置灰数量">
                {([3, 4, 5, 6, 7, 8] as const).map((value) => (
                  <button
                    aria-pressed={threeNumberDimCount === value}
                    className={threeNumberDimCount === value ? "selected" : ""}
                    key={value}
                    onClick={() => setThreeNumberDimCount((current) => {
                      const next = current === value ? null : value;
                      if (next === null) localStorage.removeItem("londoner.threeNumberDimCount");
                      else localStorage.setItem("londoner.threeNumberDimCount", String(next));
                      return next;
                    })}
                    type="button"
                  >
                    {value}
                  </button>
                ))}
              </div>
              {orderedSnapshotStreets.map((item, index) => (
                <div className={`group-block-cell group-block-x${item.highlighted ? " highlighted" : ""}${threeNumberDimmedSet.has(item.wi) ? (threeNumberHighlightMode === "dim" ? " dimmed" : " highlight-distant") : ""}`} key={`x-${item.wi}`} style={{ gridRow: `${index + 1}` }}>
                  {renderGroupBlockDistance(item)}
                </div>
              ))}
              {snapshotSortMode === "number" ? sixNumberSnapshot.map((item) => (
                  <div className={`group-block-cell group-block-y${item.highlighted ? " highlighted" : ""}`} key={`y-${item.wi}`} style={{ gridRow: `${item.wi + 1} / span 2` }}>
                    {renderGroupBlockDistance(item)}
                  </div>
                )) : null}
              {snapshotSortMode !== "three" ? orderedSnapshotGroups.map((item, index) => (
                  <div className={`group-block-cell group-block-z${item.highlighted ? " highlighted" : ""}`} key={`z-${item.gi}`} style={{ gridRow: `${index * 4 + 1} / span 4` }}>
                    {renderGroupBlockDistance(item)}
                  </div>
                )) : null}
              <button className="number-zone-trigger" onClick={() => setNumberZoneSubTab("zone")} style={{ gridColumn: "4", gridRow: "1 / 14", opacity: 0, cursor: "pointer" }} title="打开号码区" type="button">号码区</button>
            </div>
          </div>
        ) : (
          <div className="number-zone-body">
            <div className="number-zone-grid">
              <div className="number-zone-zero-row">
                <div className={`number-zone-cell zero-cell${latestNumber === 0 ? " current" : ""}`} onClick={() => setNumberZoneSubTab("snapshot")}>
                  <span className="number-zone-value">0</span>
                  <span className="number-zone-distance">
                    {numberZoneMode === "distance" && latestNumber === 0 && numberZoneData[0]?.prevDistance !== null
                      ? `(${numberZoneData[0].prevDistance})`
                      : numberZoneData[0]?.value ?? "-"}
                  </span>
                </div>
              </div>
              {Array.from({ length: 12 }, (_, wi) => (
                <div className="number-zone-row" key={wi}>
                  {[chaseThreeStreetStart(wi), chaseThreeStreetStart(wi) + 1, chaseThreeStreetEnd(wi)].map((value) => {
                    const nd = numberZoneData[value];
                    const showHotCold = numberZoneMode !== "distance";
                    const isLatest = nd?.isLatest;
                    const isHot = showHotCold && numberZoneHotCold.hot.has(value);
                    const isCold = showHotCold && numberZoneHotCold.cold.has(value);
                    const showPrev = numberZoneMode === "distance" && isLatest && nd?.prevDistance !== null;
                    const trend = isHot ? numberZoneTrends[value] : null;
                    const cls = [
                      "number-zone-cell",
                      isLatest ? "current" : "",
                      isHot ? "hot" : "",
                      isCold ? "cold" : "",
                      trend === "up" ? "trend-up" : "",
                      trend === "down" ? "trend-down" : "",
                    ].filter(Boolean).join(" ");
                    return (
                      <div className={cls} key={value} onClick={() => setNumberZoneSubTab("snapshot")}>
                        <span className="number-zone-value">{value}</span>
                        <span className="number-zone-distance">
                          {showPrev ? `(${nd!.prevDistance})` : nd?.value ?? "-"}
                          {trend && <span className={`number-zone-trend ${trend}`}> {trend === "up" ? "▲" : "▼"}</span>}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="tabs tabs-grid tabs-grid-6" style={{flexShrink:0, padding:"8px 10px 20px"}}>
              {["distance", "1", "2", "3", "5", "all"].map((mode) => (
                <button
                  className={numberZoneMode === mode ? "selected" : ""}
                  key={mode}
                  onClick={() => {
                    setNumberZoneMode(mode);
                    localStorage.setItem("londoner.numberZoneMode", mode);
                  }}
                  type="button"
                >
                  {mode === "distance" ? "距离" : mode === "all" ? "全部" : `${mode}圈`}
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  }

  function StatsOtherTab() {
    return (
      <div className="other-body">
        <div className="tabs tabs-top">
          <button className={otherTab==="longs"?"selected":""} onClick={()=>setOtherTab("longs")} type="button">追打</button>
          <button className={otherTab==="numbers"?"selected":""} onClick={()=>setOtherTab("numbers")} type="button">号码</button>
          <button className={otherTab==="rounds"?"selected":""} onClick={()=>setOtherTab("rounds")} type="button">轮次</button>
        </div>
        {otherTab === "longs" ? (
          <div className="other-longs">
            <table className="other-table other-longs-table"><thead><tr><th>次数</th>{otherLongStats.rounds.map((round)=>(<th key={round}>{round}</th>))}<th>NOT</th></tr></thead><tbody>
              <tr><th rowSpan={2}>{otherLongStats.total}</th>{otherLongStats.wins.map((count,index)=>(<td key={otherLongStats.rounds[index]}>{count}</td>))}<td>{otherLongStats.misses}</td></tr>
              <tr>{otherLongStats.percentages.map((percent,index)=>(<td key={index}>{formatPercent(percent)}</td>))}</tr>
            </tbody></table>
          </div>
        ) : null}
        {otherTab === "numbers" ? <div className="other-numbers"><table className="other-table other-numbers-table"><thead><tr><th onClick={()=>sortOtherNumbers("number")}>号码 <SortMark active={otherNumberSortField==="number"} direction={otherNumberSortDirection}/></th><th onClick={()=>sortOtherNumbers("distance")}>距离 <SortMark active={otherNumberSortField==="distance"} direction={otherNumberSortDirection}/></th><th onClick={()=>sortOtherNumbers("frequency")}>次数 <SortMark active={otherNumberSortField==="frequency"} direction={otherNumberSortDirection}/></th><th onClick={()=>sortOtherNumbers("number")}>号码</th><th onClick={()=>sortOtherNumbers("distance")}>距离</th><th onClick={()=>sortOtherNumbers("frequency")}>次数</th></tr></thead><tbody>{otherNumberStats.rows.map((row,index)=>(<tr key={index}><OtherNumberCells item={row.left}/><OtherNumberCells item={row.right}/></tr>))}</tbody></table><div className="other-max-distance"><strong>最大距离前五名：</strong>{otherNumberStats.maxDistances.map((item,index)=>(<span key={`${item.number}-${item.distance}-${index}`}>{item.number}：{item.distance}</span>))}</div></div> : null}
        {otherTab === "rounds" ? (
          <div className="other-rounds">
            <div className="tabs tabs-top"><button className={otherRoundTab==="bet"?"selected":""} onClick={()=>setOtherRoundTab("bet")} type="button">轮次参考数据</button><button className={otherRoundTab==="summary"?"selected":""} onClick={()=>setOtherRoundTab("summary")} type="button">轮次统计数据</button></div>
            {otherRoundTab === "bet" ? <table className="other-table other-round-bet-table"><thead><tr><th>轮次</th><th>不出</th><th>概率</th>{otherRoundFailedRounds.map((round)=>(<th key={`f-${round}`}>F{round}</th>))}{otherRoundFailedRounds.map((round)=>(<th key={`fp-${round}`}>概率</th>))}</tr></thead><tbody>{otherRoundBetStats.map((item)=>(<tr key={item.round}><th>{item.round}</th><td>{item.notYet}</td><td>{formatPercent(item.notYetPercentage)}</td>{item.failed.map((count,index)=>(<td key={`f-${index}`}>{count}</td>))}{item.failedPercentages.map((percent,index)=>(<td key={`fp-${index}`}>{formatPercent(percent)}</td>))}</tr>))}</tbody></table> : <table className="other-table other-round-summary-table"><thead><tr><th rowSpan={2}>轮次</th><th colSpan={3}>组</th><th colSpan={3}>行</th><th colSpan={3}>全部</th></tr><tr><th>前</th><th>本轮</th><th>后</th><th>前</th><th>本轮</th><th>后</th><th>前</th><th>本轮</th><th>后</th></tr></thead><tbody>{otherRoundSummaryStats.map((item)=>(<tr key={item.round}><th>{item.round}</th><td>{item.group.before}</td><td>{item.group.current}</td><td>{item.group.after}</td><td>{item.row.before}</td><td>{item.row.current}</td><td>{item.row.after}</td><td>{item.all.before}</td><td>{item.all.current}</td><td>{item.all.after}</td></tr>))}</tbody></table>}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <main
      className={`app-shell theme-dark ${keyboardVisible ? "" : "keyboard-hidden"} ${simulatorOpen ? "simulator-active" : ""} ${simulatorUsesDesktopLayout ? "simulator-desktop-layout" : ""} ${simulatorDesktopWorkspaceActive ? "simulator-desktop-active" : ""} ${simulatorDesktopWorkspaceActive && !simulatorDesktopAnalysisOpen ? "desktop-analysis-closed" : ""} ${mobilePortraitFallbackRotation ? `mobile-portrait-fallback mobile-portrait-fallback-${mobilePortraitFallbackRotation}` : ""}`}
      style={simulatorDesktopWorkspaceStyle}
    >
      {simulatorDesktopWorkspaceActive && simulatorDesktopAnalysisOpen ? (
          <div
            aria-label="调整游戏区和分析区宽度"
            aria-orientation="vertical"
            aria-valuemax={82}
            aria-valuemin={50}
            aria-valuenow={Math.round(simulatorDesktopGameRatio * 100)}
            className="desktop-workspace-splitter"
            onDoubleClick={() => {
              setSimulatorDesktopAnalysisAspect(simulatorDesktopDefaultAnalysisAspect);
            }}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home") return;
              event.preventDefault();
              if (event.key === "Home") {
                setSimulatorDesktopAnalysisAspect(simulatorDesktopDefaultAnalysisAspect);
                return;
              }
              const viewport = getSimulatorViewportSize();
              const nextGameWidth = simulatorDesktopGameWidth + (event.key === "ArrowRight" ? 0.02 : -0.02) * viewport.width;
              updateSimulatorDesktopGameRatio(nextGameWidth);
            }}
            onPointerCancel={stopSimulatorDesktopSplitterDrag}
            onPointerDown={handleSimulatorDesktopSplitterPointerDown}
            onPointerEnter={updateSimulatorDesktopSplitterTooltipPosition}
            onPointerMove={handleSimulatorDesktopSplitterPointerMove}
            onPointerUp={stopSimulatorDesktopSplitterDrag}
            role="separator"
            style={{ "--desktop-splitter-tooltip-scale": simulatorDesktopScale } as CSSProperties}
            tabIndex={0}
            data-tooltip="拖动调整宽度，双击恢复默认比例"
          >
            <span />
          </div>
      ) : null}
      <div className="analysis-home">
      <section className="top-stats-strip" aria-label="统计数据">
        <strong className="top-stats-count">{onReturnToLobby && <button type="button" className="roulette-lobby-return" title="返回大厅" aria-label="返回大厅" onClick={onReturnToLobby}><Home size={18} /></button>}{simulatorProgressCurrent} / {simulatorNumbers.length}</strong>
        <span className="top-stats-roi">
          {canUseSmartSignals ? (
            <i className={`top-stats-hot-dot ${hotSignalStatusClass}`} aria-label={hotSignalStatusLabel} title={hotSignalStatusLabel} />
          ) : null}
          <span className="top-stats-item">投<strong>{combinedRoi.bet}</strong></span>
          <span className={`top-stats-item top-stats-net ${combinedRoi.net >= 0 ? "net-positive" : "net-negative"}`}>
            净<strong>{combinedRoi.net >= 0 ? "+" : ""}{combinedRoi.net}</strong>
          </span>
          {combinedRoiFrom201 ? (
            <>
              <span className="top-stats-sep">|</span>
              <span className="top-stats-item">投<strong>{combinedRoiFrom201.bet}</strong></span>
              <span className={`top-stats-item top-stats-net ${combinedRoiFrom201.net >= 0 ? "net-positive" : "net-negative"}`}>
                净<strong>{combinedRoiFrom201.net >= 0 ? "+" : ""}{combinedRoiFrom201.net}</strong>
              </span>
            </>
          ) : null}
          <button type="button" className="top-stats-user-area" aria-label={sharedEmergency ? "本机应急模式与退出" : sharedConnected ? "账户与退出" : "登录"} title={sharedEmergency ? "本机应急模式" : undefined} onClick={() => { if (sharedLogin) { setConfirmDialog({ title: "退出登录", message: sharedEmergency ? "确定要退出本机应急模式吗？" : "确定要退出登录吗？", confirmText: "退出", onConfirm: signOutSharedData }); } else { openSharedLogin(); } }}>
            <CircleUser className={`top-stats-user${sharedLogin ? " logged-in" : ""}`} size={16} />
          </button>
        </span>
      </section>
      <section className="signal-strip" aria-label="行组状态" onClick={() => setSeparateColRows((value) => { const nv = !value; localStorage.setItem("londoner.separateColRows", nv ? "1" : "0"); return nv; })}>
        {topColRows.map((item) => (
          <div
            className={`signal-cell ${
              item.distance > 5 ? "signal-strong" : item.distance >= 5 ? "signal-watch" : ""
            }`}
            key={item.index}
          >
            <div className="signal-label">
              <span>{item.label}</span>
              <strong>{item.distance}</strong>
            </div>
          </div>
        ))}
      </section>

      <div className="home-panels">
      {(canViewSixStatsPanel && sixStatsPanelCollapsed) || (canViewSixStatsPanel && threeStatsPanelCollapsed) || (columnStats.length > 0 && columnsPanelCollapsed) || summaryGridCollapsed || (canUseSmartSignals && hotStatusCollapsed) ? (
        <section className="collapsed-combo-bar">
          {canViewSixStatsPanel && sixStatsPanelCollapsed ? (
            <div
              className="section-toggle"
              onClick={() => { setSixStatsPanelCollapsed(false); localStorage.setItem("londoner.sixStatsPanelCollapsed", "0"); }}
              role="button"
              tabIndex={0}
            >
              <span className="section-toggle-label">6</span>
              <span className="section-toggle-arrow arrow-right" />
            </div>
          ) : null}
          {canViewSixStatsPanel && threeStatsPanelCollapsed ? (
            <div
              className="section-toggle"
              onClick={() => { setThreeStatsPanelCollapsed(false); localStorage.setItem("londoner.threeStatsPanelCollapsed", "0"); }}
              role="button"
              tabIndex={0}
            >
              <span className="section-toggle-label">3</span>
              <span className="section-toggle-arrow arrow-right" />
            </div>
          ) : null}
          {columnStats.length > 0 && columnsPanelCollapsed ? (
            <div
              className="section-toggle"
              onClick={() => { setColumnsPanelCollapsed(false); localStorage.setItem("londoner.columnsPanelCollapsed", "0"); }}
              role="button"
              tabIndex={0}
            >
              <span className="section-toggle-label">6长</span>
              <span className="section-toggle-arrow arrow-right" />
            </div>
          ) : null}
          {summaryGridCollapsed ? (
            <div
              className="section-toggle"
              onClick={() => { setSummaryGridCollapsed(false); localStorage.setItem("londoner.summaryGridCollapsed", "0"); }}
              role="button"
              tabIndex={0}
            >
              <span className="section-toggle-label">基础</span>
              <span className="section-toggle-arrow arrow-right" />
            </div>
          ) : null}
          {canUseSmartSignals && hotStatusCollapsed ? (
            <div
              className="section-toggle"
              onClick={() => { setHotStatusCollapsed(false); localStorage.setItem("londoner.hotStatusCollapsed", "0"); }}
              role="button"
              tabIndex={0}
            >
              <span className="section-toggle-label">热门</span>
              <span className="section-toggle-arrow arrow-right" />
            </div>
          ) : null}
        </section>
      ) : null}

      {canViewSixStatsPanel ? (
      <section className={`six-stats-panel${sixStatsPanelCollapsed ? " collapsed" : ""}`}>
        <div
          className="section-toggle"
          onClick={() => { setSixStatsPanelCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.sixStatsPanelCollapsed", nv ? "1" : "0"); return nv; }); }}
          role="button"
          tabIndex={0}
        >
          <span className="section-toggle-label">6号码全</span>
          <span className={`section-toggle-arrow${sixStatsPanelCollapsed ? " arrow-right" : " arrow-down"}`} />
        </div>
        <div
          className="section-body"
          onClick={() => { setSixStatsPanelCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.sixStatsPanelCollapsed", nv ? "1" : "0"); return nv; }); }}
          role="button"
          tabIndex={0}
        >
          <div className="six-stats-grid">
            {sixNumberSnapshot.map((item) => (
              <div className={`six-stat-chip${item.highlighted ? " highlighted" : ""}`} key={item.wi} title={simulatorUsesDesktopLayout ? undefined : item.label}>
                <span className="six-stat-end">{item.end}</span>
                <span className="six-stat-arrow" aria-hidden="true" />
                <span className="six-stat-start">{item.start}</span>
                <strong>
                  <span className={item.highlighted && item.previousDistance !== null ? "previous-distance" : undefined}>
                    {item.highlighted && item.previousDistance !== null ? `(${item.previousDistance})` : item.distance}
                  </span>
                </strong>
              </div>
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {canViewSixStatsPanel ? (
      <section className={`three-stats-panel${threeStatsPanelCollapsed ? " collapsed" : ""}`}>
        <div
          className="section-toggle"
          onClick={() => { setThreeStatsPanelCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.threeStatsPanelCollapsed", nv ? "1" : "0"); return nv; }); }}
          role="button"
          tabIndex={0}
        >
          <span className="section-toggle-label">3号码</span>
          <span className={`section-toggle-arrow${threeStatsPanelCollapsed ? " arrow-right" : " arrow-down"}`} />
        </div>
        <div
          className="section-body"
          onClick={() => { setThreeStatsPanelCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.threeStatsPanelCollapsed", nv ? "1" : "0"); return nv; }); }}
          role="button"
          tabIndex={0}
        >
          <div className="three-stats-grid">
            {threeNumberSnapshot.map((item) => (
              <div className={`six-stat-chip three-stat-chip${item.highlighted ? " highlighted" : ""}${threeNumberDimmedSet.has(item.wi) ? (threeNumberHighlightMode === "dim" ? " dimmed" : " highlight-distant") : ""}`} key={item.wi} title={simulatorUsesDesktopLayout ? undefined : item.label}>
                <span className="six-stat-end">{item.end}</span>
                <span className="six-stat-arrow" aria-hidden="true" />
                <span className="six-stat-start">{item.start}</span>
                <strong>
                  <span className={item.highlighted && item.previousDistance !== null ? "previous-distance" : undefined}>
                    {item.highlighted && item.previousDistance !== null ? `(${item.previousDistance})` : item.distance}
                  </span>
                </strong>
              </div>
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {columnStats.length > 0 ? (
        <section className={`columns-panel${columnsPanelCollapsed ? " collapsed" : ""}`}>
          <div
            className="section-toggle"
            onClick={() => { setColumnsPanelCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.columnsPanelCollapsed", nv ? "1" : "0"); return nv; }); }}
            role="button"
            tabIndex={0}
          >
            <span className="section-toggle-label">6号码</span>
            <span className={`section-toggle-arrow${columnsPanelCollapsed ? " arrow-right" : " arrow-down"}`} />
          </div>
          <div
            className="section-body"
            onClick={() => { setColumnsPanelCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.columnsPanelCollapsed", nv ? "1" : "0"); return nv; }); }}
            role="button"
            tabIndex={0}
          >
            <div className="columns-grid">
              {columnStats.map((item) => (
                <div className={`column-chip ${item.active ? "active" : "inactive"}`} key={item.index}>
                  <span>{item.label}</span>
                  <strong>{item.distance}</strong>
                </div>
              ))}
            </div>
            <div className="scope-row" onClick={(e) => e.stopPropagation()}>
              {columnMinimums.map((value) => (
                <button
                  className={value === columnMinimum ? "selected" : ""}
                  key={value}
                  onClick={() => setColumnMinimum(value)}
                  type="button"
                >
                  {value}
                </button>
              ))}
              <button type="button">...</button>
            </div>
          </div>
        </section>
      ) : null}

      <section className={`summary-grid${summaryGridCollapsed ? " collapsed" : ""}`}>
        <div
          className="section-toggle"
          onClick={() => { setSummaryGridCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.summaryGridCollapsed", nv ? "1" : "0"); return nv; }); }}
          role="button"
          tabIndex={0}
        >
          <span className="section-toggle-label">基础统计</span>
          <span className={`section-toggle-arrow${summaryGridCollapsed ? " arrow-right" : " arrow-down"}`} />
        </div>
        <div
          className="section-body"
          onClick={() => { setSummaryGridCollapsed((v) => { const nv = !v; localStorage.setItem("londoner.summaryGridCollapsed", nv ? "1" : "0"); return nv; }); }}
          role="button"
          tabIndex={0}
        >
        <div className="summary-panel ratio-panel">
          <div className="panel-head">
            <span>最近 {statsScope < 0 ? "全部" : statsScope} 个</span>
            <strong>0: {stats.zeroCount}</strong>
          </div>
          <div className="group-counts">
            <SegmentedStatGroup
              items={groupStats.map((item) => ({ label: item.label, value: item.count }))}
              max={maxStatsColRowCount}
            />
            <SegmentedStatGroup
              items={rowStats.map((item) => ({ label: item.label, value: item.count }))}
              max={maxStatsColRowCount}
            />
          </div>
          <div className="ratio-grid">
            <SegmentedStatGroup
              items={[
                { label: "红", value: stats.bisections.red },
                { label: "黑", value: stats.bisections.black },
              ]}
              max={maxBisectionCount}
            />
            <SegmentedStatGroup
              items={[
                { label: "单", value: stats.bisections.odd },
                { label: "双", value: stats.bisections.even },
              ]}
              max={maxBisectionCount}
            />
            <SegmentedStatGroup
              items={[
                { label: "大", value: stats.bisections.big },
                { label: "小", value: stats.bisections.small },
              ]}
              max={maxBisectionCount}
            />
          </div>
          <div className={`scope-row${homeStatsScopes.useDefault ? "" : " home-stats-custom-scopes"}`} style={homeStatsScopes.useDefault ? undefined : { "--home-stats-scope-count": statScopes.length } as CSSProperties} onClick={(e) => e.stopPropagation()}>
            {statScopes.map((value) => (
              <button
                className={value === statsScope ? "selected" : ""}
                aria-pressed={value === statsScope}
                title={value < 0 ? "全部" : String(value)}
                key={value}
                onClick={() => setStatsScope(value)}
                type="button"
              >
                {value < 0 ? "全部" : value}
              </button>
            ))}
          </div>
        </div>
        </div>
      </section>

      </div>

      {canUseSmartSignals && !hotStatusCollapsed ? (
        <section className={`hot-status-panel ${hotStatusPanelClass}`}>
          <div
            className="hot-status-main"
            onClick={() => {
              setPredictionTab("hotNumber");
              openPredictionWindow();
            }}
            role="button"
            tabIndex={0}
          >
            <span>热门</span>
            <i className="hot-status-dot" aria-label={hotSignalStatusLabel} title={hotSignalStatusLabel} />
          </div>
          {showHotNumber ? (
            <div
              className="hot-status-history"
              aria-label="热门开关历史"
              onClick={() => { setHotStatusCollapsed(true); localStorage.setItem("londoner.hotStatusCollapsed", "1"); }}
              role="button"
              tabIndex={0}
            >
              {hotEnvironmentHistory.length > 0 ? hotEnvironmentHistory.map((event) => (
                <span
                  className={`hot-history-node ${event.open ? "open" : "closed"}`}
                  key={`${event.position}-${event.open ? "open" : "closed"}`}
                  title={`${event.open ? "开启" : "关闭"} ${event.position}`}
                >
                  <i aria-hidden="true" />
                  <small>{event.position}</small>
                </span>
              )) : (
                <span className="hot-history-empty">暂无切换</span>
              )}
            </div>
          ) : (
            <div
              className="hot-manual-note"
              onClick={() => { setHotStatusCollapsed(true); localStorage.setItem("londoner.hotStatusCollapsed", "1"); }}
              role="button"
              tabIndex={0}
            >
              热门功能关闭
            </div>
          )}
        </section>
      ) : null}

      {finishedLongs.length > 0 ? (
        <section className="finished-line">
          <span>刚结束</span>
          {finishedLongs.map((item) => (
            <strong key={item.index}>
              {item.label} {item.closedDistance}/{item.afterDistance}
            </strong>
          ))}
        </section>
      ) : null}

      <section
        className={`queue-panel ${queueExpanded ? "expanded" : "collapsed"}`}
        onClick={() => setQueueExpanded((value) => !value)}
        ref={queuePanelRef}
        style={queueExpanded && queueExpandedMaxHeight !== null
          ? { maxHeight: `${queueExpandedMaxHeight}px` }
          : undefined}
      >
        {queueItems.length === 0 ? <span className="empty-state">等待输入</span> : null}
        <div className="queue-row">
          {(queueExpanded ? [...numbers].reverse() : queueItems).map((value, index) => (
            <span className={`queue-chip number-${getNumberColor(value)}`} key={`q-${index}-${numbers.length}`}>{value}</span>
          ))}
        </div>
      </section>

      {canUseQuality124 && showQuality124 && visibleQuality124Signals.length > 0 ? (
        <section className="quality124-signal-area" aria-label="124EXT信号">
          {visibleQuality124Signals.map((item) => (
            <div
              className={`quality124-signal-item quality124-tier-${item.tier} quality124-tier-${item.stars} ${item.tag === "波" ? "quality124-wave" : item.tag ? "quality124-delay" : ""}`}
              key={`quality124-${item.kind}-${item.ci}-${item.entryAfter}-${item.tier}`}
              onClick={() => { setPredictionTab("quality124"); openPredictionWindow(); }}
              role="button"
              tabIndex={0}
            >
              <span className="quality124-signal-label">{item.label}</span>
              <span className="quality124-signal-chase">
                <span className="quality124-stars">
                  {Array.from({ length: 3 }, (_, i) => (
                    <span key={i} className={i < item.stars ? "quality124-star-filled" : "quality124-star-empty"}>
                      {i < item.stars ? "★" : "☆"}
                    </span>
                  ))}
                </span>
                {item.tag ? <span className="quality124-tag">{item.tag}</span> : null}
                <span className="quality124-dots">
                  {Array.from({ length: item.chaseLen }, (_, i) => i + 1).map((n) => (
                    <span key={n} className={`quality124-dot ${n <= item.round ? "filled" : ""}`} />
                  ))}
                </span>
                <span className="quality124-bet">{item.betAmt}</span>
              </span>
            </div>
          ))}
        </section>
      ) : null}

      {(() => { if (!canUseSmartSignals) return null; const c6f = chase6Filter; const filtered6 = c6f === "全关" ? [] : c6f === "强" ? chaseSixSignals.filter(item => item.isStrong) : c6f === "波浪强" ? chaseSixSignals.filter(item => item.isWaveStrong) : chaseSixSignals; return filtered6.length > 0 ? (
        <section className="chase6-signal-area" aria-label="追6信号">
          {filtered6.map((item) => (
            <div
              className={`chase6-signal-item ${item.isStrong ? "chase6-hq" : ""} ${item.isWaveStrong ? "chase6-wave" : ""} ${item.isNew ? "" : "chase6-active"}`}
              key={`chase6-${item.wi}`}
              onClick={() => { setPredictionTab("chase6"); openPredictionWindow(); }}
              role="button"
              tabIndex={0}
            >
              <strong className="chase6-label">{item.windowName}</strong>
              <span className="chase6-chase">
                <span className="chase6-dots">
                  {Array.from({ length: item.chaseLen }, (_, i) => i + 1).map((n) => (
                    <span key={n} className={`chase6-dot ${n <= item.round ? "filled" : ""}`} />
                  ))}
                </span>
                <span className="chase6-bet">{item.betAmt}</span>
                <span className="chase6-stars" style={item.isStrong ? undefined : { visibility: "hidden" }}>{item.isWaveStrong ? "★★" : "★"}</span>
              </span>
            </div>
          ))}
        </section>
      ) : null; })()}

      {(() => { if (!canUseSmartSignals) return null; const c3f = chase3Filter; const filtered3 = c3f === "全关" ? [] : c3f === "TOP2" ? chaseThreeSignals.filter(item => item.isStar1 || item.isStar2) : c3f === "TOP1" ? chaseThreeSignals.filter(item => item.isStar2) : chaseThreeSignals; return filtered3.length > 0 ? (
        <section className="chase3-signal-area" aria-label="追3信号">
          {filtered3.map((item) => (
            <div
              className={`chase3-signal-item ${item.isStar1 ? "chase3-star1" : ""} ${item.isStar2 ? "chase3-star2" : ""} ${item.isNew ? "" : "chase3-active"}`}
              key={`chase3-${item.wi}`}
              onClick={() => { setPredictionTab("chase3"); openPredictionWindow(); }}
              role="button"
              tabIndex={0}
            >
              <strong className="chase3-label">{item.streetName}</strong>
              <span className="chase3-chase">
                <span className="chase3-gap">冷{item.triggerGap}</span>
                <span className="chase3-bet">{item.betAmt}</span>
                <span className="chase3-stars" style={(item.isStar1 || item.isStar2) ? undefined : { visibility: "hidden" }}>{item.isStar2 ? "★★" : "★"}</span>
              </span>
            </div>
          ))}
        </section>
      ) : null; })()}

      {(() => {
        const filteredPreferredNumber = canUseSmartSignals && canUsePreferredNumber && showPreferredNumber ? preferredNumberSignals : [];
        const filteredHotNumber = canUseSmartSignals && showHotNumber && hotNumberSignal && hotNumberSignalVisible ? [hotNumberSignal] : [];
        return filteredPreferredNumber.length > 0 || filteredHotNumber.length > 0 ? (
          <section className="repeat-signal-area" aria-label="单号信号">
            {filteredHotNumber.map((item) => (
              <div
                className={`repeat-signal-item repeat-hot ${hotTableSignalClass(hotTableCalibration)}`}
                key={`hot-${item.number}`}
                onClick={() => { setPredictionTab("hotNumber"); openPredictionWindow(); }}
                role="button"
                tabIndex={0}
              >
                <span className="repeat-tier-badge hot-badge">{item.mode === "short" ? "热门S" : "热门"}</span>
                <strong className="repeat-number">{item.number}</strong>
                <span className={`repeat-tier-badge hot-table-badge ${hotTableBadgeClass(hotTableCalibration)}`}>
                  {formatHotTableBadge(hotTableCalibration)}
                </span>
              </div>
            ))}
            {filteredPreferredNumber.map((item, index) => (
              <div
                className="repeat-signal-item repeat-preferred"
                key={`preferred-${index}-${item.numbers.join("-")}`}
                onClick={() => { setPredictionTab("preferredNumber"); openPredictionWindow(); }}
                role="button"
                tabIndex={0}
              >
                <span className="repeat-tier-badge">优选</span>
                <span className="preferred-number-picks">
                  {item.numbers.map((value) => (
                    <strong className="repeat-number" key={value}>{value}</strong>
                  ))}
                </span>
              </div>
            ))}
          </section>
        ) : null;
      })()}

      {keyboardVisible ? (
      <section className="input-dock" aria-label="号码输入">
        {keyboardMode === "keypad" ? (
          <div className="keypad-grid portrait-keypad">
            {keypadRows.flat().map((value) => (
              <NumberButton key={value} value={value} onClick={addNumber} />
            ))}
            <NumberButton className="zero-key keypad-zero-h" value={0} onClick={addNumber} />
            <button aria-label="退到头" className="control-button wide-control" onClick={undoAll} disabled={simulatorAutoRunning || numbers.length === 0}>
              <SkipBack size={16} />
            </button>
            <button aria-label="进到底" className="control-button skip-control keypad-redo" onClick={redoAll} disabled={simulatorAutoRunning || redoNumbers.length === 0}>
              <SkipForward size={16} />
            </button>
            <button className="control-button wide-control" onClick={undo} disabled={simulatorAutoRunning || numbers.length === 0}>
              ←
            </button>
            <button className="control-button wide-control keypad-redo" onClick={redo} disabled={simulatorAutoRunning || redoNumbers.length === 0}>
              →
            </button>
            <button
              className="control-button wide-control"
              onClick={switchKeyboardMode}
            >
              切换键盘
            </button>
            <button className="control-button skip-control" onClick={() => setKeyboardVisible(false)}>
              X
            </button>
          </div>
        ) : keyboardMode === "board" ? (
          <div className="board-grid">
            {boardRows.flat().map((value) => (
              <NumberButton key={value} value={value} onClick={addNumber} />
            ))}
            <button aria-label="退到头" className="control-button board-wide-2" onClick={undoAll} disabled={simulatorAutoRunning || numbers.length === 0}>
              <SkipBack size={16} />
            </button>
            <button aria-label="进到底" className="control-button" onClick={redoAll} disabled={simulatorAutoRunning || redoNumbers.length === 0}>
              <SkipForward size={16} />
            </button>
            <NumberButton className="board-wide-2 zero-key" value={0} onClick={addNumber} />
            <button
              className="control-button board-wide-2"
              onClick={undo}
              disabled={simulatorAutoRunning || numbers.length === 0}
            >
              ←
            </button>
            <button className="control-button board-wide-2" onClick={redo} disabled={simulatorAutoRunning || redoNumbers.length === 0}>
              →
            </button>
            <button
              className="control-button board-wide-2"
              onClick={switchKeyboardMode}
            >
              切换键盘
            </button>
            <button className="control-button" onClick={() => setKeyboardVisible(false)}>
              X
            </button>
          </div>
        ) : (
          <div className="digit-entry-grid">
            <button aria-label="退到头" className="control-button digit-back-all" onClick={undoAll} disabled={simulatorAutoRunning || numbers.length === 0}>
              <SkipBack size={16} />
            </button>
            <button className="control-button digit-key digit-key-7" onClick={() => appendDigitInput(7)} type="button">7</button>
            <button className="control-button digit-key digit-key-8" onClick={() => appendDigitInput(8)} type="button">8</button>
            <button className="control-button digit-key digit-key-9" onClick={() => appendDigitInput(9)} type="button">9</button>
            <button className="control-button digit-top-import" onClick={openImportDialog} type="button">{homeButtonLabels.input}</button>
            <input
              aria-label="输入 0-36 号码"
              className={`digit-entry-input${digitInputInvalid ? " digit-input-error" : ""}`}
              inputMode="none"
              maxLength={2}
              readOnly
              onKeyDown={(event) => {
                if (event.key === "Enter") submitDigitInput();
              }}
              onFocus={(e) => { e.target.blur(); }}
              placeholder=""
              tabIndex={-1}
              value={digitInput}
            />
            <button className="control-button digit-clear" onClick={() => setDigitInput("")} type="button">AC</button>
            <button className="control-button digit-undo" onClick={undo} disabled={simulatorAutoRunning || numbers.length === 0}>
              ←
            </button>
            <button aria-label="进到底" className="control-button digit-redo-all" onClick={redoAll} disabled={simulatorAutoRunning || redoNumbers.length === 0}>
              <SkipForward size={16} />
            </button>
            <button className="control-button digit-key digit-key-4" onClick={() => appendDigitInput(4)} type="button">4</button>
            <button className="control-button digit-key digit-key-5" onClick={() => appendDigitInput(5)} type="button">5</button>
            <button className="control-button digit-key digit-key-6" onClick={() => appendDigitInput(6)} type="button">6</button>
            <button className="control-button digit-send" onClick={submitDigitInput} type="button">Enter</button>
            <button className="control-button digit-redo" onClick={redo} disabled={simulatorAutoRunning || redoNumbers.length === 0}>
              →
            </button>
            <button className="control-button digit-key digit-key-0" onClick={() => appendDigitInput(0)} type="button">0</button>
            <button className="control-button digit-key digit-key-1" onClick={() => appendDigitInput(1)} type="button">1</button>
            <button className="control-button digit-key digit-key-2" onClick={() => appendDigitInput(2)} type="button">2</button>
            <button className="control-button digit-key digit-key-3" onClick={() => appendDigitInput(3)} type="button">3</button>
            <button className="control-button digit-connect" disabled={numbers.length === 0} onClick={openConnectDialog} type="button">{homeButtonLabels.concat}</button>
            <button className="control-button digit-transfer" disabled={sharedLoading || numbers.length === 0} onClick={() => { ensureSharedConnected((u, p) => { setConfirmDialog({ title: "传输数据", message: "要把当前数据上传到传输数据中吗？", confirmFirst: true, confirmText: "上传", onConfirm: () => void uploadCurrentTransfer(u, p) }); }); }} type="button">{homeButtonLabels.pass}</button>
            <button className="control-button digit-save" disabled={numbers.length === 0} onClick={openSaveDialog} type="button">{homeButtonLabels.save}</button>
            <button className="control-button digit-number-zone" onClick={() => { void openDataDialog(); }} type="button">{homeButtonLabels.data}</button>
            <button className="control-button digit-game" onClick={() => { setStatsTab("game"); setStatsViewOpen(true); }} type="button">打法</button>
            <button className="control-button digit-colrow" onClick={() => { setStatsTab("colrow"); setStatsGroupTab("colrow"); localStorage.setItem("londoner.statsGroupTab", "colrow"); setStatsViewOpen(true); }} type="button">行组</button>
            <button className="control-button digit-frequency" onClick={() => { setFrequencyDistanceTab("frequency"); setStatsTab("freq"); setStatsViewOpen(true); }} type="button">频率</button>
            <button className="control-button digit-distance" onClick={() => { setFrequencyDistanceTab("distance"); setStatsTab("freq"); setStatsViewOpen(true); }} type="button">距离</button>
            <button className="control-button digit-find" onClick={() => { setConfigViewOpen(false); setShotViewOpen(true); }} type="button">{homeButtonLabels.find}</button>
            {canUseSimulator ? (
              <button className="control-button home-game-return-key digit-more-game" onClick={openSimulatorWorkspace} type="button">返回游戏</button>
            ) : (
              <div className="home-game-logo digit-more-game" aria-label="Las Vegas">
                <span>Las </span><strong>V</strong><span>egas</span>
              </div>
            )}
            <button className="control-button digit-table" disabled={numbers.length === 0} onClick={openTableCalibrationDialog} type="button">{homeButtonLabels.table}</button>
            <button className="control-button digit-export" disabled={numbers.length === 0} onClick={() => { void exportCurrentData(); }} type="button">{homeButtonLabels.output}</button>
            <button className="control-button digit-match" onClick={openPredictionWindow} type="button">智能</button>
            <button className="control-button digit-other" onClick={openConfigView} type="button">{homeButtonLabels.config}</button>
          </div>
        )}
        {keyboardMode !== "digits" ? (
          <div className="dock-actions">
            <button disabled={sharedLoading || numbers.length === 0} onClick={() => { ensureSharedConnected((u, p) => { setConfirmDialog({ title: "传输数据", message: "要把当前数据上传到传输数据中吗？", confirmFirst: true, confirmText: "上传", onConfirm: () => void uploadCurrentTransfer(u, p) }); }); }} type="button">{homeButtonLabels.pass}</button>
            <button disabled={numbers.length === 0} onClick={openConnectDialog} type="button">{homeButtonLabels.concat}</button>
            <button onClick={openImportDialog} type="button">{homeButtonLabels.input}</button>
            <button onClick={() => { setStatsTab("game"); setStatsViewOpen(true); }} type="button">打法</button>
            <button onClick={() => { setStatsTab("colrow"); setStatsGroupTab("colrow"); localStorage.setItem("londoner.statsGroupTab", "colrow"); setStatsViewOpen(true); }} type="button">行组</button>
            <button onClick={() => { setFrequencyDistanceTab("frequency"); setStatsTab("freq"); setStatsViewOpen(true); }} type="button">频率</button>
            <button onClick={() => { setFrequencyDistanceTab("distance"); setStatsTab("freq"); setStatsViewOpen(true); }} type="button">距离</button>
          </div>
        ) : null}
        <div className="dock-actions dock-actions-primary">
          <button onClick={() => { setWaveTab("rhythm"); setStatsTab("wave"); setStatsViewOpen(true); }} type="button">节奏</button>
          <button onClick={() => { setWaveTab("trend"); setStatsTab("wave"); setStatsViewOpen(true); }} type="button">趋势</button>
          <button onClick={() => { setWaveTab("concentration"); setStatsTab("wave"); setStatsViewOpen(true); }} type="button">集中</button>
          <button onClick={() => { selectStateDetailTab("current"); setStatsTab("state"); setStatsViewOpen(true); }} type="button">状态</button>
          <button onClick={() => { selectStateDetailTab("condition"); setStatsTab("state"); setStatsViewOpen(true); }} type="button">匹配</button>
          <button onClick={openSnapshotFromDock} type="button">快照</button>
          <button onClick={() => { setStatsTab("numberZone"); setStatsViewOpen(true); }} type="button">号码</button>
        </div>
      </section>
      ) : (
        <button
          className="keyboard-reopen"
          onClick={() => setKeyboardVisible(true)}
          type="button"
          aria-label="显示键盘"
        >
          <Keyboard aria-hidden="true" size={22} strokeWidth={2.2} />
        </button>
      )}
      </div>

      {dataViewOpen ? (
        <section className="data-screen" aria-label="保存的数据">
            <header className="data-screen-head">
              <strong>保存的数据</strong>
            <button className="close-button title-close-button" onClick={() => setDataViewOpen(false)} type="button">x</button>
            </header>
          <div className="tabs tabs-top tabs-data" aria-label="数据来源">
            <button className={dataTab === "local" ? "selected" : ""} onClick={() => setDataTab("local")} type="button">本地数据</button>
            <button className={dataTab === "shared" ? "selected" : ""} onClick={() => setDataTab("shared")} type="button">共享数据</button>
            <button className={dataTab === "transfer" ? "selected" : ""} onClick={() => { setDataTab("transfer"); if (sharedConnected) void reloadTransferData(); }} type="button">临时数据</button>
          </div>
          {dataTab === "local" ? (
            <>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th onClick={() => sortDataView("name")}>
                    名称 <SortMark active={sessionSortField === "name"} direction={sessionSortDirection} />
                  </th>
                  <th onClick={() => sortDataView("count")}>
                    量 <SortMark active={sessionSortField === "count"} direction={sessionSortDirection} />
                  </th>
                  <th onClick={() => sortDataView("time")}>
                    数据时间 <SortMark active={sessionSortField === "time"} direction={sessionSortDirection} />
                  </th>
                  <th onClick={() => sortDataView("table")}>
                    桌 <SortMark active={sessionSortField === "table"} direction={sessionSortDirection} />
                  </th>
                  <th onClick={() => sortDataView("sharedUploader")}>
                    ID <SortMark active={sessionSortField === "sharedUploader"} direction={sessionSortDirection} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedSessions.length === 0 ? (
                  <tr>
                    <td className="data-empty" colSpan={5}>暂无保存的数据</td>
                  </tr>
                ) : null}
                {sortedSessions.map((session) => (
                  <tr
                    className={selectedSessionIds.includes(session.id) ? "selected" : ""}
                    key={session.id}
                    onClick={() => toggleSessionSelection(session.id)}
                  >
                    <td>{session.name}</td>
                    <td>{session.numbers.length}</td>
                    <td>{formatSessionTime(getSessionDataTms(session))}</td>
                    <td>{formatSessionTableLabel(session, autoTableState.assignmentsById.get(session.id), tableLabelById, tableNameById)}</td>
                    <td>{session.sharedUploader ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(() => {
            const totalNums = sortedSessions.reduce((sum, s) => sum + s.numbers.length, 0);
            const thisYear = new Date().getFullYear();
            const years = [thisYear, thisYear - 1, thisYear - 2];
            const yearCounts: Record<number, { sessions: number; numbers: number }> = {};
            for (const y of years) yearCounts[y] = { sessions: 0, numbers: 0 };
            for (const s of sortedSessions) {
              const tms = getSessionDataTms(s);
              const t = Number.isFinite(tms) ? new Date(tms).getFullYear() : null;
              if (t && yearCounts[t]) {
                yearCounts[t].sessions += 1;
                yearCounts[t].numbers += s.numbers.length;
              }
            }
            return (
              <div className="data-summary-row">
                <span className="data-summary-total"><strong>{sortedSessions.length}</strong> / <span className="data-summary-nums">{totalNums}</span></span>
                {years.map((y) => (
                  yearCounts[y].sessions > 0 ? (
                    <span key={y}><span className="data-summary-year">{y}</span> <strong>{yearCounts[y].sessions}</strong> / <span className="data-summary-nums">{yearCounts[y].numbers}</span></span>
                  ) : null
                ))}
              </div>
            );
          })()}
          <footer className="data-screen-actions data-actions-stack">
            <div className="data-actions-full">
              <button
                disabled={sortedSessions.length === 0}
                onClick={() =>
                  setSelectedSessionIds(
                    selectedSessionIds.length === sortedSessions.length
                      ? []
                      : sortedSessions.map((s) => s.id),
                  )
                }
                type="button"
              >
                全选
              </button>
              <button disabled={selectedSessionIds.length !== 1} onClick={() => { const s = sortedSessions.find((x) => x.id === selectedSessionIds[0]); if (s) openSession(s); }} type="button">
                打开
              </button>
              <button
                disabled={selectedSessionIds.length !== 1}
                onClick={() => { const s = sortedSessions.find((x) => x.id === selectedSessionIds[0]); if (s) editSession(s); }}
                type="button"
              >
                编辑
              </button>
              <button
                disabled={selectedSessionIds.length < 1}
                onClick={() =>
                  setConfirmDialog({
                    title: "请确认",
                    message: "确定要删除当前选中的数据吗？",
                    confirmText: "删除",
                    onConfirm: () => deleteSessions(sortedSessions.filter((s) => selectedSessionIds.includes(s.id))),
                  })
                }
                type="button"
              >
                删除
              </button>
            </div>
            <div className="data-actions-full">
              <button
                disabled={selectedSessionIds.length !== 2}
                onClick={() => openSessionMerge(sortedSessions.filter((s) => selectedSessionIds.includes(s.id)))}
                type="button"
              >
                合并
              </button>
              <button
                onClick={() => {
                  setImportMode("files");
                  setDataText("");
                  setDialogMessage("");
                  setActiveDialog("import");
                }}
                type="button"
              >
                导入
              </button>
              <button disabled={sortedSessions.length === 0} onClick={() => openExportDialog()} type="button">
                导出
              </button>
              <button disabled={selectedSessionIds.length === 0} onClick={() => { ensureSharedConnected((u, p) => void uploadLocalToShared(u, p)); }} type="button">上传</button>
              <button onClick={openToolsDialog} type="button">工具</button>
            </div>
          </footer>
            </>
          ) : dataTab === "shared" ? (
            <>
              <div className="shared-data-body">
                {sharedConnected ? (
                  <div className="data-table-wrap shared-data-table-wrap">
                    <table className="data-table shared-data-table">
                      <thead>
                        <tr>
                          <th onClick={() => sortSharedView("name")}>
                            名称 <SortMark active={sharedSortField === "name"} direction={sharedSortDirection} />
                          </th>
                          <th onClick={() => sortSharedView("count")}>
                            量 <SortMark active={sharedSortField === "count"} direction={sharedSortDirection} />
                          </th>
                          <th onClick={() => sortSharedView("user")}>
                            ID <SortMark active={sharedSortField === "user"} direction={sharedSortDirection} />
                          </th>
                          <th onClick={() => sortSharedView("time")}>
                            时间 <SortMark active={sharedSortField === "time"} direction={sharedSortDirection} />
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedSharedSessions.length === 0 ? (
                          <tr>
                            <td className="data-empty" colSpan={4}>暂无共享数据</td>
                          </tr>
                        ) : null}
                        {sortedSharedSessions.map((session) => (
                          <tr
                            className={selectedSharedSessionIds.includes(session.id) ? "selected" : ""}
                            key={session.id}
                            onClick={() => setSelectedSharedSessionIds((prev) => prev.includes(session.id) ? prev.filter((id) => id !== session.id) : [...prev, session.id])}
                          >
                            <td>{session.name}</td>
                            <td>{session.numbers.length}</td>
                            <td>{session.uploader}</td>
                            <td>{formatSessionTime(session.updatedAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="shared-data-empty">
                    <strong>{sharedEmergency ? "当前为本机应急模式" : "共享数据尚未连接"}</strong>
                    <span>连接后可以查看、上传和导入共享数据。</span>
                    <button onClick={openSharedLogin} type="button">连接共享库</button>
                  </div>
                )}
              </div>
              <footer className="data-screen-actions data-actions-stack">
                <div className="data-actions-shared-row">
                  <button
                    disabled={!sharedConnected || sharedLoading || sortedSharedSessions.length === 0}
                    onClick={() =>
                      setSelectedSharedSessionIds(
                        selectedSharedSessionIds.length === sortedSharedSessions.length
                          ? []
                          : sortedSharedSessions.map((s) => s.id),
                      )
                    }
                    type="button"
                  >
                    全选
                  </button>
                  <button disabled={!sharedConnected || sharedLoading || selectedSharedSessionIds.length === 0} onClick={() => void removeSharedData()} type="button">删除</button>
                  <button disabled={!sharedConnected || sharedLoading} onClick={() => { ensureSharedConnected((u, p) => void reloadSharedData(u, p)); }} type="button">刷新</button>
                </div>
                <div className="data-actions-shared-row">
                  <button disabled={!sharedConnected || sharedLoading || numbers.length === 0} onClick={() => { ensureSharedConnected((u, p) => void uploadSharedData(undefined, u, p)); }} type="button">上传当前</button>
                  <button disabled={!sharedConnected || sharedLoading || selectedSharedSessionIds.length === 0} onClick={() => void importSharedToLocal()} type="button">导入本地</button>
                  <button disabled={!sharedLogin || sharedLoading} onClick={signOutSharedData} type="button">退出登录</button>
                </div>
              </footer>
            </>
          ) : (
            <>
              <div className="shared-data-body">
                {sharedConnected ? (
                  <div className="data-table-wrap shared-data-table-wrap">
                    <table className="data-table transfer-data-table">
                      <thead>
                        <tr>
                          <th>量</th>
                          <th>ID</th>
                          <th>时间</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transferSessions.length === 0 ? (
                          <tr>
                            <td className="data-empty" colSpan={3}>暂无传输数据</td>
                          </tr>
                        ) : null}
                        {transferSessions.map((item) => (
                          <tr
                            className={selectedTransferIds.includes(item.id) ? "selected" : ""}
                            key={item.id}
                            onClick={() => setSelectedTransferIds((prev) => prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id])}
                          >
                            <td>{item.numbers.length}</td>
                            <td>{item.uploader}</td>
                            <td>{formatSessionTime(item.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="shared-data-empty">
                    <strong>{sharedEmergency ? "当前为本机应急模式" : "临时数据尚未连接"}</strong>
                    <span>连接后可以查看最近 10 条传输数据。</span>
                    <button onClick={openSharedLogin} type="button">连接共享库</button>
                  </div>
                )}
              </div>
              <footer className="data-screen-actions transfer-data-actions">
                <button
                  disabled={!sharedConnected || sharedLoading || transferSessions.length === 0}
                  onClick={() =>
                    setSelectedTransferIds(
                      selectedTransferIds.length === transferSessions.length
                        ? []
                        : transferSessions.map((s) => s.id),
                    )
                  }
                  type="button"
                >
                  全选
                </button>
                <button disabled={!sharedConnected || sharedLoading || selectedTransferIds.length === 0} onClick={importTransferData} type="button">导入当前</button>
                <button disabled={!sharedConnected || sharedLoading || selectedTransferIds.length === 0} onClick={removeTransferData} type="button">删除</button>
                <button disabled={!sharedConnected || sharedLoading} onClick={() => { ensureSharedConnected((u, p) => void reloadTransferData(u, p)); }} type="button">刷新</button>
              </footer>
            </>
          )}
        </section>
      ) : null}

      {gameViewOpen ? (
        <section className="data-screen game-screen" aria-label="打法统计">
          <header className="data-screen-head">
            <strong>打法统计</strong>
            <button className="close-button title-close-button" onClick={() => setGameViewOpen(false)} type="button">x</button>
          </header>
          <div className="data-table-wrap">
            <table className="data-table game-table">
              <thead>
                <tr>
                  <th onClick={() => sortGameView("name")}>
                    名称 <SortMark active={gameSortField === "name"} direction={gameSortDirection} />
                  </th>
                  <th>完成</th>
                  <th onClick={() => sortGameView("won")}>
                    赢 <SortMark active={gameSortField === "won"} direction={gameSortDirection} />
                  </th>
                  <th>平</th>
                  <th>输</th>
                  <th onClick={() => sortGameView("balance")}>
                    结算 <SortMark active={gameSortField === "balance"} direction={gameSortDirection} />
                  </th>
                  <th onClick={() => sortGameView("live")}>
                    实时 <SortMark active={gameSortField === "live"} direction={gameSortDirection} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {numbers.length === 0 ? (
                  <tr>
                    <td className="data-empty" colSpan={7}>暂无可统计的数据</td>
                  </tr>
                ) : null}
                {numbers.length > 0 && gameStats.length === 0 ? (
                  <tr>
                    <td className="data-empty" colSpan={7}>暂无启用的打法</td>
                  </tr>
                ) : null}
                {numbers.length > 0
                  ? gameStats.map((item) => (
                      <tr key={item.name}>
                        <td>{item.name}</td>
                        <td>{item.completed}</td>
                        <td className="td-won">{item.won}</td>
                        <td className="td-drew">{item.drew}</td>
                        <td className="td-lost">{item.lost}</td>
                        <td>{item.balance}</td>
                        <td>{item.live}</td>
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {colRowViewOpen ? (
        <section className="data-screen colrow-screen" aria-label="行组距离数据">
          <header className="data-screen-head">
            <strong>行组距离数据</strong>
            <button className="close-button title-close-button" onClick={() => setColRowViewOpen(false)} type="button">x</button>
          </header>
          <div className="colrow-body">
            <div className="tabs tabs-top">
              <button className={colRowTab === "detail" ? "selected" : ""} onClick={() => setColRowTab("detail")} type="button">
                明细
              </button>
              <button className={colRowTab === "chart" ? "selected" : ""} onClick={() => setColRowTab("chart")} type="button">
                统计图
              </button>
              <button className={colRowTab === "summary" ? "selected" : ""} onClick={() => setColRowTab("summary")} type="button">
                统计数据
              </button>
            </div>
            {colRowTab === "detail" ? <ColRowDetailView items={colRowDetailItems} /> : null}
            {colRowTab === "chart" ? <ColRowChartView items={colRowStats.rows.slice(0, 8)} scope={effectiveColRowScope} /> : null}
            {colRowTab === "summary" ? (
              <ColRowSummaryView
                items={colRowStats.rows.slice(0, 8)}
                key={`colrow-summary-${colRowScope}-${numbers.length}`}
                results={colRowExploreResults}
                selectedRounds={colRowExploreRounds}
                selectedRows={colRowExploreRows}
                toggleRound={toggleColRowExploreRound}
                toggleRow={toggleColRowExploreRow}
              />
            ) : null}
          </div>
          <footer className="stats-bottom-actions">
          {colRowTab === "detail" ? null : (
            <div className="data-screen-actions colrow-scope-actions" aria-label="行组统计范围">
              {colRowScopes.map((value) => (
                <button
                  className={value === colRowScope ? "selected" : ""}
                  key={value}
                  onClick={() => setColRowScope(value)}
                  type="button"
                >
                  {value < 0 ? "全部" : value}
                </button>
              ))}
            </div>
          )}
            <div className="tabs tabs-bottom" aria-label="统计页面">
              <button
                onClick={openGameView}
                type="button"
              >
                打法
              </button>
              <button className="selected" type="button">行组</button>
              <button
                onClick={openFrequencyView}
                type="button"
              >
                频率
              </button>
              <button onClick={openStateView} type="button">状态</button>
              <button onClick={openRefineView} type="button">细化</button>
              <button onClick={openPredictionWindow} type="button">智能</button>
              <button onClick={openOtherView} type="button">其它</button>
            </div>
          </footer>
        </section>
      ) : null}

      {frequencyViewOpen ? (
        <section className="data-screen frequency-screen" aria-label="频率统计图">
          <header className="data-screen-head">
            <strong>频率统计图</strong>
            <button className="close-button title-close-button" onClick={() => setFrequencyViewOpen(false)} type="button">x</button>
          </header>
          <div className={`frequency-body ${frequencyDetailKey === null ? "frequency-overview-body" : "frequency-detail-body"}`}>
            {frequencyDetailKey === null ? (
              <FrequencyOverviewChart
                frequencyScopes={frequencyScopes}
                frequencyStats={frequencyStats}
                onSelect={(key) => setFrequencyDetailKey(key)}
                scopeIndex={frequencyScopeIndex}
              />
            ) : (
              <>
                <div className="tabs tabs-grid tabs-grid-6" style={{padding:0}} aria-label="频率明细行组">
                  {frequencyDetailKeys.map((key) => (
                    <button
                      className={key === frequencyDetailKey ? "selected" : ""}
                      key={key}
                      onClick={() => setFrequencyDetailKey(key)}
                      type="button"
                    >
                      {frequencyBandLabels[key]}
                    </button>
                  ))}
                </div>
                <FrequencyDetailChart
                  frequencyScopes={frequencyScopes}
                  frequencyStats={frequencyStats}
                  onBack={() => setFrequencyDetailKey(null)}
                  selectedKey={frequencyDetailKey}
                />
              </>
            )}
          </div>
          <footer className="stats-bottom-actions">
            {frequencyDetailKey === null ? (
              <div className="data-screen-actions frequency-scope-actions" aria-label="频率统计范围">
                {frequencyScopes.map((value, index) => (
                  <button
                    className={index === frequencyScopeIndex ? "selected" : ""}
                    key={value}
                    onClick={() => setFrequencyScopeIndex(index)}
                    type="button"
                  >
                    {value}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="tabs tabs-bottom" aria-label="统计页面">
              <button
                onClick={openGameView}
                type="button"
              >
                打法
              </button>
              <button
                onClick={openColRowView}
                type="button"
              >
                行组
              </button>
              <button className="selected" type="button">频率</button>
              <button onClick={openStateView} type="button">状态</button>
              <button onClick={openRefineView} type="button">细化</button>
              <button onClick={openPredictionWindow} type="button">智能</button>
              <button onClick={openOtherView} type="button">其它</button>
            </div>
          </footer>
        </section>
      ) : null}

      {distanceViewOpen ? (
        <section className="data-screen distance-screen" aria-label="距离统计图">
          <header className="data-screen-head">
            <strong>距离统计图</strong>
            <button className="close-button title-close-button" onClick={() => setDistanceViewOpen(false)} type="button">x</button>
          </header>
          <div className="distance-body">
            <DistanceOverviewChart distances={distanceStats} onSelect={(key) => setDistanceDetailKey(key)} />
          </div>
          <footer className="stats-bottom-actions">
            <div className="tabs tabs-bottom" aria-label="统计页面">
              <button onClick={openGameView} type="button">打法</button>
              <button onClick={openColRowView} type="button">行组</button>
              <button onClick={openFrequencyView} type="button">频率</button>
              <button onClick={openStateView} type="button">状态</button>
              <button onClick={openRefineView} type="button">细化</button>
              <button onClick={openOtherView} type="button">其它</button>
            </div>
          </footer>
          {distanceDetailKey !== null ? (
            <div className="distance-detail-backdrop" onClick={() => setDistanceDetailKey(null)} role="button" tabIndex={0}>
              <DistanceSingleChart distances={distanceStats} selectedKey={distanceDetailKey} />
            </div>
          ) : null}
        </section>
      ) : null}

      {refineViewOpen ? (
        <section className="data-screen refine-screen" aria-label="行组细化数据">
          <header className="data-screen-head">
            <strong>行组细化数据</strong>
            <button className="close-button title-close-button" onClick={() => setRefineViewOpen(false)} type="button">x</button>
          </header>
          <div className="refine-body">
            <div className="tabs tabs-top">
              <button className={refineTab === "compare" ? "selected" : ""} onClick={() => setRefineTab("compare")} type="button">
                各行各组比较
              </button>
              <button className={refineTab === "detail" ? "selected" : ""} onClick={() => setRefineTab("detail")} type="button">
                行组细化数据
              </button>
            </div>
            {refineTab === "compare" ? (
              <div className="refine-compare">
                <div className="refine-rounds" aria-label="细化轮次">
                  <div className="refine-round-row">
                    <span>从第几轮开始：</span>
                    <div className="data-screen-actions refine-round-actions">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((value) => (
                        <button
                          className={value === refineRoundStart ? "selected" : ""}
                          key={value}
                          onClick={() => setRefineRoundStart(value)}
                          type="button"
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="refine-round-row">
                    <span>打几轮：</span>
                    <div className="data-screen-actions refine-round-actions">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => (
                        <button
                          className={value === refineRoundBet ? "selected" : ""}
                          key={value}
                          onClick={() => setRefineRoundBet(value)}
                          type="button"
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <table className="refine-table">
                  <thead>
                    <tr>
                      <th>
                        <button onClick={() => sortRefineView("name")} type="button">
                          行组{refineSortField === "name" ? <SortMark active direction={refineSortDirection} /> : null}
                        </button>
                      </th>
                      <th>
                        <button onClick={() => sortRefineView("succeeded")} type="button">
                          成功{refineSortField === "succeeded" ? <SortMark active direction={refineSortDirection} /> : null}
                        </button>
                      </th>
                      <th>失败</th>
                      <th>
                        <button onClick={() => sortRefineView("failureRate")} type="button">
                          失败率{refineSortField === "failureRate" ? <SortMark active direction={refineSortDirection} /> : null}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {refineCompareRows.map((item) => (
                      <tr key={item.key}>
                        <th>{item.label}</th>
                        <td>{item.succeeded}</td>
                        <td>{item.failed}</td>
                        <td>{(item.failureRate * 100).toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="refine-detail-empty" aria-label="行组细化数据" />
            )}
          </div>
          <footer className="stats-bottom-actions">
            <div className="data-screen-actions colrow-scope-actions" aria-label="细化统计范围">
              {colRowScopes.map((value) => (
                <button
                  className={value === refineScope ? "selected" : ""}
                  key={value}
                  onClick={() => setRefineScope(value)}
                  type="button"
                >
                  {value < 0 ? "全部" : value}
                </button>
              ))}
            </div>
            <div className="tabs tabs-bottom" aria-label="统计页面">
              <button onClick={openGameView} type="button">打法</button>
              <button onClick={openColRowView} type="button">行组</button>
              <button onClick={openFrequencyView} type="button">频率</button>
              <button onClick={openStateView} type="button">状态</button>
              <button className="selected" type="button">细化</button>
              <button onClick={openOtherView} type="button">其它</button>
            </div>
          </footer>
        </section>
      ) : null}

      {otherViewOpen ? (
        <section className="data-screen other-screen" aria-label="其它统计数据">
          <header className="data-screen-head">
            <strong>其它统计数据</strong>
            <button className="close-button title-close-button" onClick={() => setOtherViewOpen(false)} type="button">x</button>
          </header>
          <div className="other-body">
            <div className="tabs tabs-top">
              <button className={otherTab === "longs" ? "selected" : ""} onClick={() => setOtherTab("longs")} type="button">
                追打
              </button>
              <button className={otherTab === "numbers" ? "selected" : ""} onClick={() => setOtherTab("numbers")} type="button">
                号码
              </button>
              <button className={otherTab === "rounds" ? "selected" : ""} onClick={() => setOtherTab("rounds")} type="button">
                轮次
              </button>
            </div>

            {otherTab === "longs" ? (
              <div className="other-longs">
                <table className="other-table other-longs-table">
                  <thead>
                    <tr>
                      <th>次数</th>
                      {otherLongStats.rounds.map((round) => (
                        <th key={round}>{round}</th>
                      ))}
                      <th>NOT</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th rowSpan={2}>{otherLongStats.total}</th>
                      {otherLongStats.wins.map((count, index) => (
                        <td key={otherLongStats.rounds[index]}>{count}</td>
                      ))}
                      <td>{otherLongStats.misses}</td>
                    </tr>
                    <tr>
                      {otherLongStats.percentages.map((percent, index) => (
                        <td key={index}>{formatPercent(percent)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                <div className="other-option-rows">
                  <div className="other-option-row">
                    <span>追打后轮次：</span>
                    <div className="data-screen-actions other-option-actions">
                      {otherLongBetCountOptions.map((value) => (
                        <button
                          className={value === otherLongBetCount ? "selected" : ""}
                          key={value}
                          onClick={() => setOtherLongBetCount(value)}
                          type="button"
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="other-option-row">
                    <span>追打轮次：</span>
                    <div className="data-screen-actions other-option-actions other-round-option-actions">
                      {otherLongRoundOptions.map((value) => (
                        <button
                          className={value === otherLongRound ? "selected" : ""}
                          key={value}
                          onClick={() => setOtherLongRound(value)}
                          type="button"
                        >
                          {value}+
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {otherTab === "numbers" ? (
              <div className="other-numbers">
                <table className="other-table other-numbers-table">
                  <thead>
                    <tr>
                      <th onClick={() => sortOtherNumbers("number")}>
                        号码 <SortMark active={otherNumberSortField === "number"} direction={otherNumberSortDirection} />
                      </th>
                      <th onClick={() => sortOtherNumbers("distance")}>
                        距离 <SortMark active={otherNumberSortField === "distance"} direction={otherNumberSortDirection} />
                      </th>
                      <th onClick={() => sortOtherNumbers("frequency")}>
                        次数 <SortMark active={otherNumberSortField === "frequency"} direction={otherNumberSortDirection} />
                      </th>
                      <th onClick={() => sortOtherNumbers("number")}>
                        号码 <SortMark active={otherNumberSortField === "number"} direction={otherNumberSortDirection} />
                      </th>
                      <th onClick={() => sortOtherNumbers("distance")}>
                        距离 <SortMark active={otherNumberSortField === "distance"} direction={otherNumberSortDirection} />
                      </th>
                      <th onClick={() => sortOtherNumbers("frequency")}>
                        次数 <SortMark active={otherNumberSortField === "frequency"} direction={otherNumberSortDirection} />
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {otherNumberStats.rows.map((row, index) => (
                      <tr key={index}>
                        <OtherNumberCells item={row.left} />
                        <OtherNumberCells item={row.right} />
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="other-max-distance">
                  <strong>最大距离前五名：</strong>
                  {otherNumberStats.maxDistances.map((item, index) => (
                    <span key={`${item.number}-${item.distance}-${index}`}>
                      {item.number}：{item.distance}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {otherTab === "rounds" ? (
              <div className="other-rounds">
                <div className="tabs tabs-top">
                  <button className={otherRoundTab === "bet" ? "selected" : ""} onClick={() => setOtherRoundTab("bet")} type="button">
                    轮次参考数据
                  </button>
                  <button
                    className={otherRoundTab === "summary" ? "selected" : ""}
                    onClick={() => setOtherRoundTab("summary")}
                    type="button"
                  >
                    轮次统计数据
                  </button>
                </div>
                {otherRoundTab === "bet" ? (
                  <table className="other-table other-round-bet-table">
                    <thead>
                      <tr>
                        <th>轮次</th>
                        <th>不出</th>
                        <th>概率</th>
                        {otherRoundFailedRounds.map((round) => (
                          <th key={`f-${round}`}>F{round}</th>
                        ))}
                        {otherRoundFailedRounds.map((round) => (
                          <th key={`fp-${round}`}>概率</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {otherRoundBetStats.map((item) => (
                        <tr key={item.round}>
                          <th>{item.round}</th>
                          <td>{item.notYet}</td>
                          <td>{formatPercent(item.notYetPercentage)}</td>
                          {item.failed.map((count, index) => (
                            <td key={`f-${index}`}>{count}</td>
                          ))}
                          {item.failedPercentages.map((percent, index) => (
                            <td key={`fp-${index}`}>{formatPercent(percent)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="other-table other-round-summary-table">
                    <thead>
                      <tr>
                        <th rowSpan={2}>轮次</th>
                        <th colSpan={3}>组</th>
                        <th colSpan={3}>行</th>
                        <th colSpan={3}>全部</th>
                      </tr>
                      <tr>
                        <th>前</th>
                        <th>本轮</th>
                        <th>后</th>
                        <th>前</th>
                        <th>本轮</th>
                        <th>后</th>
                        <th>前</th>
                        <th>本轮</th>
                        <th>后</th>
                      </tr>
                    </thead>
                    <tbody>
                      {otherRoundSummaryStats.map((item) => (
                        <tr key={item.round}>
                          <th>{item.round}</th>
                          <td>{item.group.before}</td>
                          <td>{item.group.current}</td>
                          <td>{item.group.after}</td>
                          <td>{item.row.before}</td>
                          <td>{item.row.current}</td>
                          <td>{item.row.after}</td>
                          <td>{item.all.before}</td>
                          <td>{item.all.current}</td>
                          <td>{item.all.after}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ) : null}
          </div>
          <footer className="stats-bottom-actions">
            {otherTab === "longs" ? null : (
              <div className="data-screen-actions colrow-scope-actions" aria-label="其它统计范围">
                {colRowScopes.map((value) => (
                  <button
                    className={value === otherScope ? "selected" : ""}
                    key={value}
                    onClick={() => setOtherScope(value)}
                    type="button"
                  >
                    {value < 0 ? "全部" : value}
                  </button>
                ))}
              </div>
            )}
            <div className="tabs tabs-bottom" aria-label="统计页面">
              <button onClick={openGameView} type="button">打法</button>
              <button onClick={openColRowView} type="button">行组</button>
              <button onClick={openFrequencyView} type="button">频率</button>
              <button onClick={openStateView} type="button">状态</button>
              <button onClick={openRefineView} type="button">细化</button>
              <button className="selected" type="button">其它</button>
            </div>
          </footer>
        </section>
      ) : null}

      {canUseSmartSignals && predictionWindowOpen ? (
          <section className="data-screen prediction-screen" aria-label="智能明细">
            <div className="data-screen-head">
              <strong>智能明细</strong>
              <button className="close-button" onClick={() => setPredictionWindowOpen(false)} type="button">x</button>
            </div>
            <div className="repeat-filter-panel smart-entry-mode-toggle prediction-entry-mode-toggle">
              <button className={`signal-toggle${entryMode200 ? " on" : ""}`} onClick={() => { const v = !entryMode200; setEntryMode200(v); localStorage.setItem("londoner.entryMode200", v ? "1" : "0"); }} type="button" />
              <span>前200个数字为历史号码</span>
            </div>
            <div className="tabs tabs-top tabs-solid prediction-tabs">
              <button className={predictionTab === "hotNumber" ? "selected" : ""} onClick={() => { setPredictionTab("hotNumber"); localStorage.setItem("londoner.predictionTab", "hotNumber"); }} type="button">热门</button>
              {canUseQuality124 ? (
                <button className={predictionTab === "quality124" ? "selected" : ""} onClick={() => { setPredictionTab("quality124"); localStorage.setItem("londoner.predictionTab", "quality124"); }} type="button">124EXT</button>
              ) : null}
              <button className={predictionTab === "chase6" ? "selected" : ""} onClick={() => { setPredictionTab("chase6"); localStorage.setItem("londoner.predictionTab", "chase6"); }} type="button">追6</button>
              {canUsePreferredNumber ? (
                <button className={predictionTab === "preferredNumber" ? "selected" : ""} onClick={() => { setPredictionTab("preferredNumber"); localStorage.setItem("londoner.predictionTab", "preferredNumber"); }} type="button">优选号</button>
              ) : null}
            </div>
            <div className="prediction-body">
              {predictionTab === "quality124" && canUseQuality124 ? (
                <>
                  <div className="prediction-roi-table">
                    <div className="prediction-roi-row prediction-roi-header"><span>信号</span><span>总投入</span><span>总赢回</span><span>ROI</span></div>
                    <div className="prediction-roi-row">
                      <strong>{quality124Roi.signals}</strong><strong>{quality124Roi.bet}</strong><strong>{quality124Roi.win}</strong>
                      <strong className="roi-value" style={{ color: quality124Roi.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{quality124Roi.roi >= 0 ? "+" : ""}{quality124Roi.roi.toFixed(1)}%</strong>
                    </div>
                    <div className="prediction-roi-row">
                      <span className="prediction-roi-subheader">200后</span><span>{quality124RoiFrom201.bet}</span><span>{quality124RoiFrom201.win}</span>
                      <strong className="roi-value" style={{ color: quality124RoiFrom201.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{quality124RoiFrom201.roi >= 0 ? "+" : ""}{quality124RoiFrom201.roi.toFixed(1)}%</strong>
                    </div>
                  </div>
                  <div className="tabs tabs-top tabs-solid tabs-full quality124-benchmark-tabs" aria-label="124EXT统计范围" role="tablist">
                    <button
                      aria-selected={quality124BenchmarkTab === "current"}
                      className={quality124BenchmarkTab === "current" ? "selected" : ""}
                      onClick={() => { setQuality124BenchmarkTab("current"); localStorage.setItem("londoner.quality124BenchmarkTab", "current"); }}
                      role="tab"
                      type="button"
                    >
                      当前
                    </button>
                    <button
                      aria-selected={quality124BenchmarkTab === "history"}
                      className={quality124BenchmarkTab === "history" ? "selected" : ""}
                      onClick={() => { setQuality124BenchmarkTab("history"); localStorage.setItem("londoner.quality124BenchmarkTab", "history"); }}
                      role="tab"
                      type="button"
                    >
                      历史
                    </button>
                    <button
                      aria-selected={quality124BenchmarkTab === "recent10"}
                      className={quality124BenchmarkTab === "recent10" ? "selected" : ""}
                      onClick={() => { setQuality124BenchmarkTab("recent10"); localStorage.setItem("londoner.quality124BenchmarkTab", "recent10"); }}
                      role="tab"
                      type="button"
                    >
                      最近10
                    </button>
                  </div>
                  {quality124BenchmarkTab === "current" ? (
                    <div className="prediction-roi-table">
                      <div className="prediction-roi-row prediction-roi-header quality124-tier-row"><span>档位</span><span>信号</span><span>SP100</span><span>ROI</span></div>
                      {QUALITY_124_TIER_ORDER.map((tier) => {
                        const meta = QUALITY_124_TIER_META[tier];
                        const item = quality124From201.tierRois[tier];
                        const stars = ` ${Array.from({ length: 3 }, (_, i) => (i < meta.stars ? "★" : "☆")).join("")}`;
                        return (
                          <div className="prediction-roi-row quality124-tier-row" key={tier}>
                            <strong className="detail-stats-label"><span className="label-text">{meta.label}</span><span className="label-stars">{stars}</span></strong>
                            <span>{item.signals}</span>
                            <span>{formatSp100(item.signals, quality124CurrentBettingSpins)}</span>
                            <strong className="roi-value" style={{ color: item.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{formatSignedPercent(item.roi)}</strong>
                          </div>
                        );
                      })}
                      <div className="prediction-roi-row quality124-tier-row hot-summary-row">
                        <strong className="detail-stats-label"><span className="label-text">汇总</span></strong>
                        <span>{visibleQuality124From201Summary.signals}</span>
                        <span>{formatSp100(visibleQuality124From201Summary.signals, quality124CurrentBettingSpins)}</span>
                        <strong className="roi-value" style={{ color: visibleQuality124From201Summary.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{formatSignedPercent(visibleQuality124From201Summary.roi)}</strong>
                      </div>
                    </div>
                  ) : quality124BenchmarkTab === "history" ? (
                    <div className="hot-recent10-panel">
                      {(() => {
                        const hasData = Boolean(quality124LocalHistoryBenchmark && quality124LocalHistoryBenchmark.sessionCount > 0);
                        const rows = quality124LocalHistoryBenchmark?.rows ?? makeQuality124BenchmarkRows();
                        const total = summarizeSelectedQuality124Rows(rows, quality124TierVisibility);
                        return (
                        <div className="prediction-roi-table">
                          <div className="prediction-roi-row prediction-roi-header quality124-tier-row"><span>档位</span><span>信号</span><span>SP100</span><span>历史ROI</span></div>
                          {rows.map((row) => {
                            const meta = QUALITY_124_TIER_META[row.tier];
                            const stars = ` ${Array.from({ length: 3 }, (_, i) => (i < meta.stars ? "★" : "☆")).join("")}`;
                            return (
                              <div className="prediction-roi-row quality124-tier-row" key={row.tier}>
                                <strong className="detail-stats-label"><span className="label-text">{meta.label}</span><span className="label-stars">{stars}</span></strong>
                                <span>{hasData ? row.stats.signals : "-"}</span>
                                <span>{hasData ? formatSp100(row.stats.signals, quality124LocalHistoryBenchmark?.bettingSpins ?? 0) : "-"}</span>
                                <strong className="roi-value" style={{ color: hasData ? (row.stats.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(row.stats.roi) : "-"}</strong>
                              </div>
                            );
                          })}
                          <div className="prediction-roi-row quality124-tier-row hot-summary-row">
                            <strong className="detail-stats-label"><span className="label-text">汇总</span></strong>
                            <span>{hasData ? total.signals : "-"}</span>
                            <span>{hasData ? formatSp100(total.signals, quality124LocalHistoryBenchmark?.bettingSpins ?? 0) : "-"}</span>
                            <strong className="roi-value" style={{ color: hasData ? (total.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(total.roi) : "-"}</strong>
                          </div>
                        </div>
                        );
                      })()}
                      {quality124LocalHistoryLoading ? (
                        <div className="hot-recent10-loading" aria-live="polite" role="status">
                          <div className="hot-recent10-loading-card">
                            <span className="hot-recent10-spinner" aria-hidden="true" />
                            <span>计算中</span>
                          </div>
                        </div>
                      ) : null}
                      {quality124LocalHistoryError ? <div className="hot-recent10-error">{quality124LocalHistoryError}</div> : null}
                      <button
                        className="primary-action hot-recent10-refresh"
                        disabled={quality124LocalHistoryLoading}
                        onClick={refreshQuality124LocalHistoryBenchmark}
                        type="button"
                      >
                        {quality124LocalHistoryLoading ? "计算中" : "刷新"}
                      </button>
                    </div>
                  ) : (
                    <div className="hot-recent10-panel">
                      {(() => {
                        const hasData = Boolean(quality124Recent10Benchmark && quality124Recent10Benchmark.sessionCount > 0);
                        const rows = quality124Recent10Benchmark?.rows ?? makeQuality124BenchmarkRows();
                        const total = summarizeSelectedQuality124Rows(rows, quality124TierVisibility);
                        return (
                        <div className="prediction-roi-table">
                          <div className="prediction-roi-row prediction-roi-header quality124-tier-row"><span>档位</span><span>信号</span><span>SP100</span><span>最近ROI</span></div>
                          {rows.map((row) => {
                            const meta = QUALITY_124_TIER_META[row.tier];
                            const stars = ` ${Array.from({ length: 3 }, (_, i) => (i < meta.stars ? "★" : "☆")).join("")}`;
                            return (
                              <div className="prediction-roi-row quality124-tier-row" key={row.tier}>
                                <strong className="detail-stats-label"><span className="label-text">{meta.label}</span><span className="label-stars">{stars}</span></strong>
                                <span>{hasData ? row.stats.signals : "-"}</span>
                                <span>{hasData ? formatSp100(row.stats.signals, quality124Recent10Benchmark?.bettingSpins ?? 0) : "-"}</span>
                                <strong className="roi-value" style={{ color: hasData ? (row.stats.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(row.stats.roi) : "-"}</strong>
                              </div>
                            );
                          })}
                          <div className="prediction-roi-row quality124-tier-row hot-summary-row">
                            <strong className="detail-stats-label"><span className="label-text">汇总</span></strong>
                            <span>{hasData ? total.signals : "-"}</span>
                            <span>{hasData ? formatSp100(total.signals, quality124Recent10Benchmark?.bettingSpins ?? 0) : "-"}</span>
                            <strong className="roi-value" style={{ color: hasData ? (total.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(total.roi) : "-"}</strong>
                          </div>
                        </div>
                        );
                      })()}
                      {quality124Recent10Loading ? (
                        <div className="hot-recent10-loading" aria-live="polite" role="status">
                          <div className="hot-recent10-loading-card">
                            <span className="hot-recent10-spinner" aria-hidden="true" />
                            <span>计算中</span>
                          </div>
                        </div>
                      ) : null}
                      {quality124Recent10Error ? <div className="hot-recent10-error">{quality124Recent10Error}</div> : null}
                      <button
                        className="primary-action hot-recent10-refresh"
                        disabled={quality124Recent10Loading}
                        onClick={refreshQuality124Recent10Benchmark}
                        type="button"
                      >
                        {quality124Recent10Loading ? "计算中" : "刷新"}
                      </button>
                    </div>
                  )}
                  <div className="quality124-detail-tier-toggles">
                    <div className="detail-master-toggle-row">
                      <span>124EXT</span>
                      <button className={`signal-toggle${showQuality124 ? " on" : ""}`} onClick={() => { const v = !showQuality124; setShowQuality124(v); localStorage.setItem("londoner.showQuality124", v ? "1" : "0"); }} type="button" />
                    </div>
                    <span className="quality124-tier-filter-toggles">
                      {QUALITY_124_TIER_ORDER.map((tier) => {
                        const meta = QUALITY_124_TIER_META[tier];
                        return (
                          <button
                            className={`${quality124TierVisibility[tier] ? "on" : ""} quality124-tier-${tier}`}
                            key={tier}
                            onClick={() => {
                              setQuality124TierVisibility((current) => {
                                const next = { ...current, [tier]: !current[tier] };
                                localStorage.setItem("londoner.quality124TierVisibility", JSON.stringify(next));
                                return next;
                              });
                            }}
                            type="button"
                          >
                            {meta.label}
                          </button>
                        );
                      })}
                    </span>
                  </div>
                </>
              ) : predictionTab === "preferredNumber" && canUsePreferredNumber ? (
                <>
                  <p className="prediction-desc">Markov Top2 纸面过滤：最近37口纸面预测命中≥2次，且当前号轮盘半径4区域最近37口≥8次时触发；真实下注未中后冷却3口。</p>
                  <p className="prediction-desc">
                    当前区域：{preferredNumberSignals[0]
                      ? `通过（${preferredNumberSignals[0].zoneHits}/${preferredNumberSignals[0].zoneWindow}，半径${preferredNumberSignals[0].zoneRadius}）`
                      : "未触发"}
                  </p>
                  <div className="prediction-roi-table">
                    <div className="prediction-roi-row prediction-roi-header"><span>信号</span><span>总投入</span><span>总赢回</span><span>ROI</span></div>
                    <div className="prediction-roi-row">
                      <strong>优选号</strong><strong>{preferredNumberRoi.bet}</strong><strong>{preferredNumberRoi.win}</strong>
                      <strong className="roi-value" style={{ color: preferredNumberRoi.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{preferredNumberRoi.roi >= 0 ? "+" : ""}{preferredNumberRoi.roi.toFixed(1)}%</strong>
                    </div>
                    <div className="prediction-roi-row">
                      <span className="prediction-roi-subheader">200后</span><span>{preferredNumberRoiFrom201.bet}</span><span>{preferredNumberRoiFrom201.win}</span>
                      <strong className="roi-value" style={{ color: preferredNumberRoiFrom201.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{preferredNumberRoiFrom201.roi >= 0 ? "+" : ""}{preferredNumberRoiFrom201.roi.toFixed(1)}%</strong>
                    </div>
                  </div>
                  <div className="detail-stats-table">
                    <div className="detail-stats-header"><span>类型</span><span>信号</span><span>命中</span><span>未中</span><span>命中率</span></div>
                    <div className="detail-stats-row">
                      <strong className="detail-stats-label">优选号</strong>
                      <span>{preferredNumberRoi.signals}</span><span>{preferredNumberRoi.hits}</span><span>{preferredNumberRoi.signals - preferredNumberRoi.hits}</span>
                      <span>{preferredNumberRoi.signals > 0 ? `${(preferredNumberRoi.hits / preferredNumberRoi.signals * 100).toFixed(1)}%` : "0.0%"}</span>
                    </div>
                  </div>
                  <div className="hot-detail-filter-toggles">
                    <div className="detail-master-toggle-row">
                      <span>优选号</span>
                      <button className={`signal-toggle${showPreferredNumber ? " on" : ""}`} onClick={() => { const v = !showPreferredNumber; setShowPreferredNumber(v); localStorage.setItem("londoner.showPreferredNumber", v ? "1" : "0"); }} type="button" />
                    </div>
                  </div>
                </>
              ) : predictionTab === "chase6" ? (
                <>
                  <div className="prediction-roi-table">
                    <div className="prediction-roi-row prediction-roi-header"><span>信号</span><span>总投入</span><span>总赢回</span><span>ROI</span></div>
                    <div className="prediction-roi-row">
                      <strong>{chaseSixCurrentTotalSummary.signals}</strong><strong>{chaseSixRoi.bet}</strong><strong>{chaseSixRoi.win}</strong>
                      <strong className="roi-value" style={{ color: chaseSixRoi.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{chaseSixRoi.roi >= 0 ? "+" : ""}{chaseSixRoi.roi.toFixed(1)}%</strong>
                    </div>
                    <div className="prediction-roi-row">
                      <span className="prediction-roi-subheader">200后</span><span>{chaseSixRoiFrom201.bet}</span><span>{chaseSixRoiFrom201.win}</span>
                      <strong className="roi-value" style={{ color: chaseSixRoiFrom201.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{chaseSixRoiFrom201.roi >= 0 ? "+" : ""}{chaseSixRoiFrom201.roi.toFixed(1)}%</strong>
                    </div>
                  </div>
                  <div className="tabs tabs-top tabs-solid tabs-full chase6-benchmark-tabs" aria-label="追6统计范围" role="tablist">
                    <button
                      aria-selected={chaseSixBenchmarkTab === "current"}
                      className={chaseSixBenchmarkTab === "current" ? "selected" : ""}
                      onClick={() => { setChaseSixBenchmarkTab("current"); localStorage.setItem("londoner.chaseSixBenchmarkTab", "current"); }}
                      role="tab"
                      type="button"
                    >
                      当前
                    </button>
                    <button
                      aria-selected={chaseSixBenchmarkTab === "history"}
                      className={chaseSixBenchmarkTab === "history" ? "selected" : ""}
                      onClick={() => { setChaseSixBenchmarkTab("history"); localStorage.setItem("londoner.chaseSixBenchmarkTab", "history"); }}
                      role="tab"
                      type="button"
                    >
                      历史
                    </button>
                    <button
                      aria-selected={chaseSixBenchmarkTab === "recent10"}
                      className={chaseSixBenchmarkTab === "recent10" ? "selected" : ""}
                      onClick={() => { setChaseSixBenchmarkTab("recent10"); localStorage.setItem("londoner.chaseSixBenchmarkTab", "recent10"); }}
                      role="tab"
                      type="button"
                    >
                      最近10
                    </button>
                  </div>
                  {chaseSixBenchmarkTab === "current" ? (
                    <div className="prediction-roi-table">
                      <div className="prediction-roi-row prediction-roi-header chase6-benchmark-row"><span>信号</span><span>数量</span><span>SP100</span><span>ROI</span></div>
                      {chaseSixBenchmarkRows.filter((row) => chaseSixVisibleBenchmarkRowIds.includes(row.id)).map((row) => (
                        <div className="prediction-roi-row chase6-benchmark-row" key={row.id}>
                          <span className="prediction-roi-subheader">{chaseSixDisplayLabel(row)}</span>
                          <strong>{row.signals}</strong>
                          <span>{formatSp100(row.signals, chaseSixCurrentBettingSpins)}</span>
                          <strong className="roi-value" style={{ color: row.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{formatSignedPercent(row.roi)}</strong>
                        </div>
                      ))}
                      <div className="prediction-roi-row chase6-benchmark-row hot-summary-row">
                        <span className="prediction-roi-subheader">汇总</span>
                        <strong>{chaseSixCurrentTotalSummary.signals}</strong>
                        <span>{formatSp100(chaseSixCurrentTotalSummary.signals, chaseSixCurrentBettingSpins)}</span>
                        <strong className="roi-value" style={{ color: chaseSixCurrentTotalSummary.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{formatSignedPercent(chaseSixCurrentTotalSummary.roi)}</strong>
                      </div>
                    </div>
                  ) : chaseSixBenchmarkTab === "history" ? (
                    <div className="hot-recent10-panel">
                      {(() => {
                        const hasData = Boolean(chaseSixLocalHistoryBenchmark && chaseSixLocalHistoryBenchmark.sessionCount > 0);
                        const rows = chaseSixLocalHistoryBenchmark?.rows ?? makeChaseSixBenchmarkRows();
                        const summary = summarizeChaseSixRowsForFilter(rows, "全部");
                        return (
                        <div className="prediction-roi-table">
                          <div className="prediction-roi-row prediction-roi-header chase6-benchmark-row"><span>信号</span><span>数量</span><span>SP100</span><span>历史ROI</span></div>
                          {rows.filter((row) => chaseSixVisibleBenchmarkRowIds.includes(row.id)).map((row) => (
                            <div className="prediction-roi-row chase6-benchmark-row" key={row.id}>
                              <span className="prediction-roi-subheader">{chaseSixDisplayLabel(row)}</span>
                              <strong>{hasData ? row.signals : "-"}</strong>
                              <span>{hasData ? formatSp100(row.signals, chaseSixLocalHistoryBenchmark?.bettingSpins ?? 0) : "-"}</span>
                              <strong className="roi-value" style={{ color: hasData ? (row.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(row.roi) : "-"}</strong>
                            </div>
                          ))}
                          <div className="prediction-roi-row chase6-benchmark-row hot-summary-row">
                            <span className="prediction-roi-subheader">汇总</span>
                            <strong>{hasData ? summary.signals : "-"}</strong>
                            <span>{hasData ? formatSp100(summary.signals, chaseSixLocalHistoryBenchmark?.bettingSpins ?? 0) : "-"}</span>
                            <strong className="roi-value" style={{ color: hasData ? (summary.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(summary.roi) : "-"}</strong>
                          </div>
                        </div>
                        );
                      })()}
                      {chaseSixLocalHistoryLoading ? (
                        <div className="hot-recent10-loading" aria-live="polite" role="status">
                          <div className="hot-recent10-loading-card">
                            <span className="hot-recent10-spinner" aria-hidden="true" />
                            <span>计算中</span>
                          </div>
                        </div>
                      ) : null}
                      {chaseSixLocalHistoryError ? <div className="hot-recent10-error">{chaseSixLocalHistoryError}</div> : null}
                      <button
                        className="primary-action hot-recent10-refresh"
                        disabled={chaseSixLocalHistoryLoading}
                        onClick={refreshChaseSixLocalHistoryBenchmark}
                        type="button"
                      >
                        {chaseSixLocalHistoryLoading ? "计算中" : "刷新"}
                      </button>
                    </div>
                  ) : (
                    <div className="hot-recent10-panel">
                      {(() => {
                        const hasData = Boolean(chaseSixRecent10Benchmark && chaseSixRecent10Benchmark.sessionCount > 0);
                        const rows = chaseSixRecent10Benchmark?.rows ?? makeChaseSixBenchmarkRows();
                        const summary = summarizeChaseSixRowsForFilter(rows, "全部");
                        return (
                        <div className="prediction-roi-table">
                          <div className="prediction-roi-row prediction-roi-header chase6-benchmark-row"><span>信号</span><span>数量</span><span>SP100</span><span>最近ROI</span></div>
                          {rows.filter((row) => chaseSixVisibleBenchmarkRowIds.includes(row.id)).map((row) => (
                            <div className="prediction-roi-row chase6-benchmark-row" key={row.id}>
                              <span className="prediction-roi-subheader">{chaseSixDisplayLabel(row)}</span>
                              <strong>{hasData ? row.signals : "-"}</strong>
                              <span>{hasData ? formatSp100(row.signals, chaseSixRecent10Benchmark?.bettingSpins ?? 0) : "-"}</span>
                              <strong className="roi-value" style={{ color: hasData ? (row.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(row.roi) : "-"}</strong>
                            </div>
                          ))}
                          <div className="prediction-roi-row chase6-benchmark-row hot-summary-row">
                            <span className="prediction-roi-subheader">汇总</span>
                            <strong>{hasData ? summary.signals : "-"}</strong>
                            <span>{hasData ? formatSp100(summary.signals, chaseSixRecent10Benchmark?.bettingSpins ?? 0) : "-"}</span>
                            <strong className="roi-value" style={{ color: hasData ? (summary.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(summary.roi) : "-"}</strong>
                          </div>
                        </div>
                        );
                      })()}
                      {chaseSixRecent10Loading ? (
                        <div className="hot-recent10-loading" aria-live="polite" role="status">
                          <div className="hot-recent10-loading-card">
                            <span className="hot-recent10-spinner" aria-hidden="true" />
                            <span>计算中</span>
                          </div>
                        </div>
                      ) : null}
                      {chaseSixRecent10Error ? <div className="hot-recent10-error">{chaseSixRecent10Error}</div> : null}
                      <button
                        className="primary-action hot-recent10-refresh"
                        disabled={chaseSixRecent10Loading}
                        onClick={refreshChaseSixRecent10Benchmark}
                        type="button"
                      >
                        {chaseSixRecent10Loading ? "计算中" : "刷新"}
                      </button>
                    </div>
                  )}
                  <div className="hot-detail-filter-toggles">
                    <div className="detail-master-toggle-row">
                      <span>追6</span>
                      <button className={`signal-toggle${chase6Filter !== "全关" ? " on" : ""}`} onClick={() => { const v = chase6Filter === "全关" ? "全部" : "全关"; setChase6Filter(v); localStorage.setItem("londoner.chase6Filter", v); }} type="button" />
                    </div>
                    <span className="hot-table-filter-toggles">
                      {chase6Filter !== "全关" ? [
                        { value: "全部", label: "全部" },
                        { value: "强", label: "强(包括波浪强)" },
                        { value: "波浪强", label: "波浪强" },
                      ].map((tier) => (
                        <button
                          className={chase6Filter === tier.value ? "on" : ""}
                          key={tier.value}
                          onClick={() => { setChase6Filter(tier.value); localStorage.setItem("londoner.chase6Filter", tier.value); }}
                          type="button"
                        >
                          {tier.label}
                        </button>
                      )) : null}
                    </span>
                  </div>
                </>
              ) : predictionTab === "hotNumber" ? (
                <>
                  <div className="prediction-roi-table">
                    <div className="prediction-roi-row prediction-roi-header"><span>信号</span><span>总投入</span><span>总赢回</span><span>命中</span><span>ROI</span></div>
                    <div className="prediction-roi-row">
                      <strong>{hotVisibleRoi.signals}</strong><strong>{hotVisibleRoi.bet}</strong><strong>{hotVisibleRoi.win}</strong><strong>{hotVisibleRoi.hits}</strong>
                      <strong className="roi-value" style={{ color: hotVisibleRoi.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{hotVisibleRoi.roi >= 0 ? "+" : ""}{hotVisibleRoi.roi.toFixed(1)}%</strong>
                    </div>
                    <div className="prediction-roi-row">
                      <span className="prediction-roi-subheader">200后</span><span>{hotVisibleRoiFrom201.bet}</span><span>{hotVisibleRoiFrom201.win}</span><span>{hotVisibleRoiFrom201.hits}</span>
                      <strong className="roi-value" style={{ color: hotVisibleRoiFrom201.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{hotVisibleRoiFrom201.roi >= 0 ? "+" : ""}{hotVisibleRoiFrom201.roi.toFixed(1)}%</strong>
                    </div>
                  </div>
                  <div className="tabs tabs-top tabs-solid tabs-full hot-benchmark-tabs" aria-label="热门统计范围" role="tablist">
                    <button
                      aria-selected={hotBenchmarkTab === "current"}
                      className={hotBenchmarkTab === "current" ? "selected" : ""}
                      onClick={() => { setHotBenchmarkTab("current"); localStorage.setItem("londoner.hotBenchmarkTab", "current"); }}
                      role="tab"
                      type="button"
                    >
                      当前
                    </button>
                    <button
                      aria-selected={hotBenchmarkTab === "history"}
                      className={hotBenchmarkTab === "history" ? "selected" : ""}
                      onClick={() => { setHotBenchmarkTab("history"); localStorage.setItem("londoner.hotBenchmarkTab", "history"); }}
                      role="tab"
                      type="button"
                    >
                      历史
                    </button>
                    <button
                      aria-selected={hotBenchmarkTab === "recent10"}
                      className={hotBenchmarkTab === "recent10" ? "selected" : ""}
                      onClick={() => { setHotBenchmarkTab("recent10"); localStorage.setItem("londoner.hotBenchmarkTab", "recent10"); }}
                      role="tab"
                      type="button"
                    >
                      最近10
                    </button>
                  </div>
                  {hotBenchmarkTab === "current" ? (
                    <div className="prediction-roi-table">
                      <div className="prediction-roi-row prediction-roi-header hot-calibration-row"><span>档位</span><span>信号</span><span>SP100</span><span>投入</span><span>赢回</span><span>命中</span><span>ROI</span></div>
                      {hotCalibrationBreakdown.map((row) => (
                        <div className="prediction-roi-row hot-calibration-row" key={row.action}>
                          <span className="prediction-roi-subheader">{hotTableCalibrationActionLabel(row.action)}</span>
                          <strong>{row.stats.signals}</strong>
                          <span>{formatSp100(row.stats.signals, hotCurrentBettingSpins)}</span>
                          <span>{row.stats.bet}</span>
                          <span>{row.stats.win}</span>
                          <span>{row.stats.hits}</span>
                          <strong className="roi-value" style={{ color: row.stats.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{formatSignedPercent(row.stats.roi)}</strong>
                        </div>
                      ))}
                      <div className="prediction-roi-row hot-calibration-row hot-summary-row">
                        <span className="prediction-roi-subheader">汇总</span>
                        <strong>{hotSelectedCurrentSummary.signals}</strong>
                        <span>{formatSp100(hotSelectedCurrentSummary.signals, hotCurrentBettingSpins)}</span>
                        <span>{hotSelectedCurrentSummary.bet}</span>
                        <span>{hotSelectedCurrentSummary.win}</span>
                        <span>{hotSelectedCurrentSummary.hits}</span>
                        <strong className="roi-value" style={{ color: hotSelectedCurrentSummary.roi >= 0 ? "#b85a3a" : "#5f9a70" }}>{formatSignedPercent(hotSelectedCurrentSummary.roi)}</strong>
                      </div>
                    </div>
                  ) : hotBenchmarkTab === "history" ? (
                    <div className="hot-recent10-panel">
                      {(() => {
                        const hasData = Boolean(hotLocalHistoryBenchmark && hotLocalHistoryBenchmark.sessionCount > 0);
                        const historyRows = hotLocalHistoryBenchmark?.rows ?? emptyHotCalibrationBreakdown();
                        const summary = summarizeSelectedHotRows(historyRows, hotCalibrationVisibility);
                        return (
                        <div className="prediction-roi-table">
                          <div className="prediction-roi-row prediction-roi-header hot-history-row"><span>档位</span><span>信号</span><span>SP100</span><span>命中</span><span>历史ROI</span></div>
                          {historyRows.map((row) => (
                            <div className="prediction-roi-row hot-history-row" key={row.action}>
                              <span className="prediction-roi-subheader">{hotTableCalibrationActionLabel(row.action)}</span>
                              <strong>{hasData ? row.stats.signals : "-"}</strong>
                              <span>{hasData ? formatSp100(row.stats.signals, hotLocalHistoryBenchmark?.bettingSpins ?? 0) : "-"}</span>
                              <span>{hasData ? row.stats.hits : "-"}</span>
                              <strong className="roi-value" style={{ color: hasData ? (row.stats.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(row.stats.roi) : "-"}</strong>
                            </div>
                          ))}
                          <div className="prediction-roi-row hot-history-row hot-summary-row">
                            <span className="prediction-roi-subheader">汇总</span>
                            <strong>{hasData ? summary.signals : "-"}</strong>
                            <span>{hasData ? formatSp100(summary.signals, hotLocalHistoryBenchmark?.bettingSpins ?? 0) : "-"}</span>
                            <span>{hasData ? summary.hits : "-"}</span>
                            <strong className="roi-value" style={{ color: hasData ? (summary.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(summary.roi) : "-"}</strong>
                          </div>
                        </div>
                        );
                      })()}
                      {hotLocalHistoryLoading ? (
                        <div className="hot-recent10-loading" aria-live="polite" role="status">
                          <div className="hot-recent10-loading-card">
                            <span className="hot-recent10-spinner" aria-hidden="true" />
                            <span>计算中</span>
                          </div>
                        </div>
                      ) : null}
                      {hotLocalHistoryError ? <div className="hot-recent10-error">{hotLocalHistoryError}</div> : null}
                      <button
                        className="primary-action hot-recent10-refresh"
                        disabled={hotLocalHistoryLoading}
                        onClick={refreshHotLocalHistoryBenchmark}
                        type="button"
                      >
                        {hotLocalHistoryLoading ? "计算中" : "刷新"}
                      </button>
                    </div>
                  ) : (
                    <div className="hot-recent10-panel">
                      {(() => {
                        const hasData = Boolean(hotRecent10Benchmark && hotRecent10Benchmark.sessionCount > 0);
                        const recentRows = hotRecent10Benchmark?.rows ?? emptyHotCalibrationBreakdown();
                        const summary = summarizeSelectedHotRows(recentRows, hotCalibrationVisibility);
                        return (
                        <div className="prediction-roi-table">
                          <div className="prediction-roi-row prediction-roi-header hot-history-row"><span>档位</span><span>信号</span><span>SP100</span><span>命中</span><span>最近ROI</span></div>
                          {recentRows.map((row) => (
                            <div className="prediction-roi-row hot-history-row" key={row.action}>
                              <span className="prediction-roi-subheader">{hotTableCalibrationActionLabel(row.action)}</span>
                              <strong>{hasData ? row.stats.signals : "-"}</strong>
                              <span>{hasData ? formatSp100(row.stats.signals, hotRecent10Benchmark?.bettingSpins ?? 0) : "-"}</span>
                              <span>{hasData ? row.stats.hits : "-"}</span>
                              <strong className="roi-value" style={{ color: hasData ? (row.stats.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(row.stats.roi) : "-"}</strong>
                            </div>
                          ))}
                          <div className="prediction-roi-row hot-history-row hot-summary-row">
                            <span className="prediction-roi-subheader">汇总</span>
                            <strong>{hasData ? summary.signals : "-"}</strong>
                            <span>{hasData ? formatSp100(summary.signals, hotRecent10Benchmark?.bettingSpins ?? 0) : "-"}</span>
                            <span>{hasData ? summary.hits : "-"}</span>
                            <strong className="roi-value" style={{ color: hasData ? (summary.roi >= 0 ? "#b85a3a" : "#5f9a70") : "inherit" }}>{hasData ? formatSignedPercent(summary.roi) : "-"}</strong>
                          </div>
                        </div>
                        );
                      })()}
                      {hotRecent10Loading ? (
                        <div className="hot-recent10-loading" aria-live="polite" role="status">
                          <div className="hot-recent10-loading-card">
                            <span className="hot-recent10-spinner" aria-hidden="true" />
                            <span>计算中</span>
                          </div>
                        </div>
                      ) : null}
                      {hotRecent10Error ? <div className="hot-recent10-error">{hotRecent10Error}</div> : null}
                      <button
                        className="primary-action hot-recent10-refresh"
                        disabled={hotRecent10Loading}
                        onClick={refreshHotRecent10Benchmark}
                        type="button"
                      >
                        {hotRecent10Loading ? "计算中" : "刷新"}
                      </button>
                    </div>
                  )}
                  <div className="prediction-roi-table hot-table-feature-table">
                    <div className="prediction-roi-row prediction-roi-header hot-table-feature-title-row"><span>本桌特征</span></div>
                    <div className="prediction-roi-row hot-table-feature-row">
                      <span>{hotTableFeatureShortLabel}</span>
                      <strong>{formatTableMatchLevel(hotTableMatch.level)}</strong>
                      <span>{formatTableMatchMetric(hotTableMatch)}</span>
                    </div>
                    <div className="prediction-roi-row hot-table-feature-row">
                      <span className="prediction-roi-subheader">画像样本</span>
                      <span>{hotTableMatch.profile ? `${hotTableMatch.profile.sessionCount}局` : "-"}</span>
                      <span>{hotTableMatch.profile ? `${hotTableMatch.profile.totalNumbers}口` : "-"}</span>
                    </div>
                  </div>
                  <div className="hot-detail-filter-toggles">
                    <div className="detail-master-toggle-row hot-master-toggle-row">
                      <span className="hot-master-toggle-item">
                        <span>热门</span>
                        <button className={`signal-toggle${showHotNumber ? " on" : ""}`} onClick={() => { const v = !showHotNumber; setShowHotNumber(v); localStorage.setItem("londoner.showHotNumber", v ? "1" : "0"); }} type="button" />
                      </span>
                      <span className="hot-master-toggle-item">
                        <span>命中确认</span>
                        <button
                          aria-label="热门命中确认"
                          className={`signal-toggle${requireHotPaperHit ? " on" : ""}`}
                          onClick={() => {
                            const v = !requireHotPaperHit;
                            setRequireHotPaperHit(v);
                            localStorage.setItem(hotRequirePaperHitKey, v ? "1" : "0");
                            setHotLocalHistoryBenchmark(loadHotLocalHistoryBenchmark(v));
                            setHotRecent10Benchmark(loadHotRecent10Benchmark(v));
                          }}
                          type="button"
                        />
                      </span>
                    </div>
                    <span className="hot-table-filter-toggles">
                      <button className={showHotCalibrationEnhance ? "on" : ""} onClick={() => { const v = !showHotCalibrationEnhance; setShowHotCalibrationEnhance(v); localStorage.setItem("londoner.showHotCalibrationEnhance", v ? "1" : "0"); }} type="button">增强</button>
                      <button className={showHotCalibrationBaseline ? "on" : ""} onClick={() => { const v = !showHotCalibrationBaseline; setShowHotCalibrationBaseline(v); localStorage.setItem("londoner.showHotCalibrationBaseline", v ? "1" : "0"); }} type="button">原始</button>
                      <button className={showHotCalibrationObserve ? "on" : ""} onClick={() => { const v = !showHotCalibrationObserve; setShowHotCalibrationObserve(v); localStorage.setItem("londoner.showHotCalibrationObserve", v ? "1" : "0"); }} type="button">观察</button>
                      <button className={showHotCalibrationHint ? "on" : ""} onClick={() => { const v = !showHotCalibrationHint; setShowHotCalibrationHint(v); localStorage.setItem("londoner.showHotCalibrationHint", v ? "1" : "0"); }} type="button">提示</button>
                      <button className={showHotCalibrationBlock ? "on" : ""} onClick={() => { const v = !showHotCalibrationBlock; setShowHotCalibrationBlock(v); localStorage.setItem("londoner.showHotCalibrationBlock", v ? "1" : "0"); }} type="button">屏蔽</button>
                    </span>
                  </div>
                </>
              ) : (
                <p className="prediction-desc">请选择一个预测方法查看详情。</p>
              )}
            </div>
          </section>
      ) : null}

      {statsViewOpen ? (
        <section className="data-screen" aria-label="统计数据">
          <header className="data-screen-head">
            <strong>{statsTab==="game"?"打法统计":statsTab==="colrow"?"行组距离数据":statsTab==="freq"?"频率 / 距离":statsTab==="state"?"当前状态评分":statsTab==="dist"?"距离统计图":statsTab==="wave"?"波浪数据":statsTab==="numberZone"?"快照":statsTab==="refine"?"行组细化数据":"其它统计数据"}</strong>
            <button className="close-button title-close-button" onClick={() => { setWaveDetailLabel(null); setStatsViewOpen(false); }} type="button">x</button>
          </header>
          <div className="stats-tab-body">
            {statsTab === "game" && (
              <div className="data-table-wrap">
                <table className="data-table game-table">
                  <thead><tr>
                    <th onClick={() => sortGameView("name")}>名称 <SortMark active={gameSortField==="name"} direction={gameSortDirection} /></th>
                    <th>完成</th><th onClick={() => sortGameView("won")}>赢 <SortMark active={gameSortField==="won"} direction={gameSortDirection} /></th>
                    <th>平</th><th>输</th>
                    <th onClick={() => sortGameView("balance")}>结算 <SortMark active={gameSortField==="balance"} direction={gameSortDirection} /></th>
                    <th onClick={() => sortGameView("live")}>实时 <SortMark active={gameSortField==="live"} direction={gameSortDirection} /></th>
                  </tr></thead>
                  <tbody>
                    {numbers.length===0 ? <tr><td className="data-empty" colSpan={7}>暂无可统计的数据</td></tr> :
                     gameStats.map((item)=>(<tr key={item.name}><td>{item.name}</td><td>{item.completed}</td><td className="td-won">{item.won}</td><td className="td-drew">{item.drew}</td><td className="td-lost">{item.lost}</td><td>{item.balance}</td><td>{item.live}</td></tr>))}
                  </tbody>
                </table>
              </div>
            )}
            {statsTab === "colrow" && <StatsColRowTab />}
            {statsTab === "freq" && <StatsFrequencyDistanceTab />}
            {statsTab === "state" && <StatsStateTab />}
            {statsTab === "dist" && <StatsDistanceTab />}
            {statsTab === "wave" && <StatsWaveTab />}
            {statsTab === "numberZone" && <StatsNumberZoneTab />}
            {statsTab === "other" && <StatsOtherTab />}
          </div>
          {statsTab === "colrow" && colRowTab !== "detail" ? (
            <div className="data-screen-actions colrow-scope-actions" aria-label="行组统计范围" style={{borderTop:0,padding:"0 0 8px"}}>
              {colRowScopes.map((value) => (<button className={value===colRowScope?"selected":""} key={value} onClick={()=>setColRowScope(value)} type="button">{value<0?"全部":value}</button>))}
            </div>
          ) : null}
          {statsTab === "freq" && frequencyDistanceTab === "frequency" && frequencyDetailKey === null ? (
            <div className="data-screen-actions frequency-scope-actions" aria-label="频率统计范围" style={{borderTop:0,padding:"0 0 8px"}}>
              {frequencyScopes.map((value, index) => (<button className={index === frequencyScopeIndex ? "selected" : ""} key={value} onClick={() => setFrequencyScopeIndex(index)} type="button">{value}</button>))}
            </div>
          ) : null}
          {statsTab === "other" ? (
            <div className="data-screen-actions colrow-scope-actions" aria-label="其它统计范围" style={{borderTop:0,padding:"0 0 8px"}}>
              {colRowScopes.map((value) => (<button className={value===otherScope?"selected":""} key={value} onClick={()=>setOtherScope(value)} type="button">{value<0?"全部":value}</button>))}
            </div>
          ) : null}
          <footer className="tabs tabs-bottom" aria-label="统计标签">
            <button className={statsTab==="game"?"selected":""} onClick={()=>setStatsTab("game")} type="button">打法</button>
            <button className={statsTab==="colrow"?"selected":""} onClick={()=>{ setStatsTab("colrow"); setStatsGroupTab("colrow"); localStorage.setItem("londoner.statsGroupTab","colrow"); }} type="button">行组</button>
            <button className={statsTab==="freq"?"selected":""} onClick={()=>{ setStatsTab("freq"); setStatsGroupTab("freq"); localStorage.setItem("londoner.statsGroupTab","freq"); }} type="button">频率</button>
            <button className={statsTab==="wave"?"selected":""} onClick={()=>{ setStatsTab("wave"); setStatsGroupTab("wave"); localStorage.setItem("londoner.statsGroupTab","wave"); }} type="button">波浪</button>
            <button className={statsTab==="state"?"selected":""} onClick={()=>setStatsTab("state")} type="button">状态</button>
            <button className={statsTab==="numberZone"?"selected":""} onClick={()=>setStatsTab("numberZone")} type="button">快照</button>
            <button className={statsTab==="other"?"selected":""} onClick={()=>setStatsTab("other")} type="button">其它</button>
          </footer>
        </section>
      ) : null}

      {canUseSimulator && simulatorOpen ? (
        <section
          className={`simulator-screen ${simulatorUsesDesktopLayout ? "desktop-mode desktop-split-pane" : "mobile-mode"} ${simulatorUsesDesktopLayout && !simulatorDesktopAnalysisOpen ? "desktop-game-only" : ""}`}
          aria-label="轮盘模拟"
          style={{
            "--simulator-settlement-duration": `${simulatorSettlementDurationMs}ms`,
            ...(simulatorUsesDesktopLayout ? {
              "--desktop-game-brand-height": `${simulatorDesktopGameBrandHeight}px`,
              "--desktop-game-brand-width": `${Math.min(simulatorDesktopGameWidth, simulatorDesktopDesignWidth * simulatorDesktopScale)}px`,
              "--desktop-game-brand-title-size": `${59.04 * simulatorDesktopScale}px`,
              "--desktop-game-brand-subtitle-size": `${20 * simulatorDesktopScale}px`,
              "--desktop-game-brand-gap": `${10 * simulatorDesktopScale}px`,
              "--desktop-game-brand-line-gap": `${52 * simulatorDesktopScale}px`,
              "--desktop-game-brand-line-height": `${2.94 * simulatorDesktopScale}px`,
              "--desktop-game-brand-line-offset": `${16 * simulatorDesktopScale}px`,
              "--simulator-desktop-game-only-offset": `${simulatorDesktopAnalysisOpen ? 0 : 18 * simulatorDesktopScale}px`,
              "--simulator-desktop-vertical-offset": `${simulatorDesktopGameVerticalOffset}px`,
              "--simulator-desktop-scale": simulatorDesktopScale,
            } : {}),
          } as CSSProperties}
        >
          {simulatorUsesDesktopLayout && simulatorDesktopGameBrandVisible ? (
            <div className="desktop-game-brand" aria-label="Roulette Game, Designed by Sands2018">
              <button type="button" className="desktop-game-brand-copy roulette-brand-return" title="返回大厅" onClick={onReturnToLobby}>
                <strong><span className="desktop-game-brand-title">Roulette Game</span></strong>
                <span className="desktop-game-brand-subtitle">Designed by Sands2018</span>
              </button>
            </div>
          ) : null}
          <div
            className={`simulator-landscape${simulatorRoundPop ? " settling" : ""}`}
          >
            {confirmDialog?.appearance === "simulator-game" ? (
              <div className="simulator-detail-overlay" role="dialog" aria-modal="true" aria-label={confirmDialog.title}>
                <div className="simulator-detail-panel simulator-confirm-panel">
                  <header>
                    <strong>{confirmDialog.title}</strong>
                    <button onClick={() => setConfirmDialog(null)} type="button">X</button>
                  </header>
                  <div className="simulator-detail-grid simulator-confirm-grid">
                    <section>
                      <p className="simulator-confirm-message">{confirmDialog.message}</p>
                      <div className="simulator-confirm-actions">
                        {(() => {
                          const cancelButton = confirmDialog.cancelText ? (
                            <button
                              onClick={() => {
                                const action = confirmDialog.onCancel;
                                setConfirmDialog(null);
                                if (action) void action();
                              }}
                              type="button"
                            >
                              {confirmDialog.cancelText}
                            </button>
                          ) : (
                            <button onClick={() => setConfirmDialog(null)} type="button">取消</button>
                          );
                          const confirmButton = (
                            <button
                              className="primary-action"
                              onClick={() => {
                                const action = confirmDialog.onConfirm;
                                setConfirmDialog(null);
                                void action();
                              }}
                              type="button"
                            >
                              {confirmDialog.confirmText ?? "确定"}
                            </button>
                          );
                          return confirmDialog.confirmFirst || !confirmDialog.cancelText ? (
                            <>
                              {confirmButton}
                              {cancelButton}
                            </>
                          ) : (
                            <>
                              {cancelButton}
                              {confirmButton}
                            </>
                          );
                        })()}
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            ) : null}
            {simulatorDetailOpen ? (
              <div className="simulator-detail-overlay" role="dialog" aria-modal="true" aria-label="模拟明细">
                <div className="simulator-detail-panel">
                  <header>
                    <strong>明细</strong>
                    <button onClick={() => setSimulatorDetailOpen(false)} type="button">X</button>
                  </header>
                  <div className="simulator-detail-grid simulator-settle-detail-grid">
                    <section>
                      {simulatorVisibleLog.length === 0 ? <p>等待开球</p> : (
                        <table className="simulator-log-table">
                          <thead>
                            <tr>
                              <th>局</th>
                              <th>号</th>
                              <th>投注</th>
                              <th>输赢</th>
                              <th>结算</th>
                            </tr>
                          </thead>
                          <tbody>
                            {simulatorVisibleLog.map((item) => (
                              <tr key={`${item.round}-${item.result}-${item.balanceAfter}`}>
                                <td>#{item.round}</td>
                                <td><strong className={`sim-result-${getNumberColor(item.result)}`}>{item.result}</strong></td>
                                <td>{item.stake}</td>
                                <td className={item.net >= 0 ? "positive" : "negative"}>{item.net >= 0 ? "+" : ""}{item.net}</td>
                                <td className={item.balanceAfter >= 0 ? "positive" : "negative"}>{item.balanceAfter >= 0 ? "+" : ""}{item.balanceAfter}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </section>
                  </div>
                </div>
              </div>
            ) : null}
            {simulatorRecentOpen ? (
              <div className="simulator-detail-overlay" role="dialog" aria-modal="true" aria-label="最近号码">
                <div className="simulator-detail-panel simulator-recent-panel">
                  <header>
                    <strong>最近号码</strong>
                    <span>最多 105 个</span>
                    <button aria-label="关闭" onClick={() => setSimulatorRecentOpen(false)} type="button">X</button>
                  </header>
                  <div className="simulator-recent-grid">
                    {numbers.length === 0 ? (
                      <em>暂无号码</em>
                    ) : (
                      numbers.slice(-105).reverse().map((value, index) => (
                        <span className={`sim-result-${getNumberColor(value)}${index === 0 ? " latest" : ""}`} key={`${numbers.length}-recent-${index}-${value}`}>
                          {value}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : null}
            <div className="simulator-main">
              <section className={`simulator-table-wrap${simulatorRacetrackOpen ? " racetrack-open" : ""}${simulatorRoundPop ? " settling" : ""}`}>
                {simulatorRacetrackOpen ? (
                  <div className="simulator-racetrack" aria-label="欧洲轮盘号码盘">
                    <svg
                      aria-label="号码顺序及分区范围"
                      className="simulator-racetrack-svg"
                      preserveAspectRatio="xMidYMid meet"
                      role="group"
                      viewBox={`0 0 ${simulatorRacetrackGeometry.width} ${simulatorRacetrackGeometry.height}`}
                    >
                      <g className="simulator-racetrack-sectors">
                        {simulatorRacetrackSectorSegments.map((segment) => {
                          const definition = simulatorCallBetDefinitions.find((item) => item.id === segment.betId);
                          if (!definition) return null;
                          const isSectorHighlighted = simulatorRacetrackHighlight !== null
                            && simulatorRacetrackHighlight.length === definition.numbers.length
                            && definition.numbers.every((number) => simulatorRacetrackHighlight.includes(number));
                          const numberOuterRadius = simulatorRacetrackGeometry.radius + simulatorRacetrackGeometry.numberBandWidth / 2;
                          const baseWidth = segment.lane === "main"
                            ? simulatorRacetrackGeometry.sectorBandWidth
                            : simulatorRacetrackGeometry.smallZeroBandWidth;
                          const width = simulatorUsesDesktopLayout
                            ? baseWidth - (segment.lane === "main" ? 4 : 3)
                            : baseWidth;
                          const outerRadius = numberOuterRadius + simulatorRacetrackGeometry.sectorBandGap + baseWidth;
                          const radius = outerRadius - width / 2
                            + (simulatorUsesDesktopLayout && segment.lane === "overlap" ? 2 : 0);
                          const labelPoint = simulatorStadiumPoint(segment.labelCell / simulatorEuropeanWheelOrder.length, radius);
                          return (
                            <g
                              aria-label={`${definition.label}，${definition.unitCount}注，共${definition.unitCount * simulatorSelectedChip}`}
                              className={`simulator-racetrack-sector simulator-racetrack-sector-${segment.betId} simulator-racetrack-sector-${segment.lane}${isSectorHighlighted ? " is-highlighted" : ""}`}
                              key={`racetrack-sector-${segment.segmentId}`}
                              onBlur={() => setSimulatorRacetrackHighlight(null)}
                              onClick={() => placeSimulatorCallBet(definition)}
                              onFocus={() => setSimulatorRacetrackHighlight(definition.numbers)}
                              onKeyDown={(event) => {
                                if (event.key !== "Enter" && event.key !== " ") return;
                                event.preventDefault();
                                placeSimulatorCallBet(definition);
                              }}
                              onPointerEnter={() => setSimulatorRacetrackHighlight(definition.numbers)}
                              onPointerLeave={() => setSimulatorRacetrackHighlight(null)}
                              role="button"
                              tabIndex={0}
                            >
                              <path d={simulatorStadiumBandPath(
                                segment.startCell / simulatorEuropeanWheelOrder.length,
                                segment.endCell / simulatorEuropeanWheelOrder.length,
                                radius,
                                width,
                              )} />
                              <text
                                dominantBaseline="middle"
                                dy={segment.lane === "main" ? "0.14em" : undefined}
                                textAnchor="middle"
                                transform={`rotate(${labelPoint.angle.toFixed(1)} ${labelPoint.x.toFixed(1)} ${labelPoint.y.toFixed(1)})`}
                                x={labelPoint.x}
                                y={labelPoint.y}
                              >
                                {segment.label}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                      <g className="simulator-racetrack-cells">
                        {simulatorEuropeanWheelOrder.map((value, index) => {
                          const total = simulatorEuropeanWheelOrder.length;
                          const neighbours = simulatorWheelNeighbours(value);
                          const isHighlighted = simulatorRacetrackHighlight?.includes(value) ?? false;
                          const numberRadius = simulatorRacetrackGeometry.radius + (simulatorUsesDesktopLayout ? 15 : 12.5);
                          const numberBandWidth = simulatorRacetrackGeometry.numberBandWidth - (simulatorUsesDesktopLayout ? 14 : 17);
                          const point = simulatorStadiumPoint(index / total, numberRadius);
                          return (
                            <g
                              aria-label={simulatorRacetrackNumberInteractionEnabled ? `邻号5：${neighbours.join("、")}` : `${value}号`}
                              className={`simulator-racetrack-cell simulator-racetrack-cell-${getNumberColor(value)}${simulatorRacetrackHighlight ? (isHighlighted ? " is-highlighted" : " is-muted") : ""}`}
                              key={`racetrack-${value}`}
                              onBlur={simulatorRacetrackNumberInteractionEnabled ? () => setSimulatorRacetrackHighlight(null) : undefined}
                              onClick={simulatorRacetrackNumberInteractionEnabled ? () => placeSimulatorNeighbourBet(value) : undefined}
                              onFocus={simulatorRacetrackNumberInteractionEnabled ? () => setSimulatorRacetrackHighlight(neighbours) : undefined}
                              onKeyDown={simulatorRacetrackNumberInteractionEnabled ? (event) => {
                                if (event.key !== "Enter" && event.key !== " ") return;
                                event.preventDefault();
                                placeSimulatorNeighbourBet(value);
                              } : undefined}
                              onPointerEnter={simulatorRacetrackNumberInteractionEnabled ? () => setSimulatorRacetrackHighlight(neighbours) : undefined}
                              onPointerLeave={simulatorRacetrackNumberInteractionEnabled ? () => setSimulatorRacetrackHighlight(null) : undefined}
                              role={simulatorRacetrackNumberInteractionEnabled ? "button" : undefined}
                              tabIndex={simulatorRacetrackNumberInteractionEnabled ? 0 : undefined}
                            >
                              <path d={simulatorStadiumBandPath(
                                (index - 0.5) / total,
                                (index + 0.5) / total,
                                numberRadius,
                                numberBandWidth,
                              )} />
                              <text
                                dominantBaseline="middle"
                                textAnchor="middle"
                                transform={`rotate(${point.angle.toFixed(1)} ${point.x.toFixed(1)} ${point.y.toFixed(1)})`}
                                x={point.x}
                                y={point.y}
                              >
                                {value}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    </svg>
                  </div>
                ) : null}
                <div className={`sim-table-felt${simulatorRoundPop ? " settling" : ""}`} onClickCapture={handleSimulatorTableClick}>
                  <button
                    aria-label={simulatorAutoRunning ? `自动游戏，${simulatorAutoCountdown}秒后出号` : "开始自动游戏"}
                    aria-pressed={simulatorAutoRunning}
                    className={`simulator-no-bet-zone sim-table-side-action sim-table-side-action-play${simulatorAutoRunning ? " is-countdown" : ""}`}
                    disabled={!simulatorAutoRunning && simulatorRoundPop !== null}
                    onClick={startSimulatorAutoPlay}
                    type="button"
                  >
                    {simulatorAutoRunning ? (
                      <span className="simulator-auto-countdown">{simulatorAutoCountdown}</span>
                    ) : (
                      <Play aria-hidden="true" fill="currentColor" size={14} strokeWidth={0} />
                    )}
                  </button>
                  <button
                    aria-label="停止自动游戏"
                    aria-pressed={simulatorAutoRunning}
                    className={`simulator-no-bet-zone sim-table-side-action sim-table-side-action-stop${simulatorAutoRunning ? " is-active" : ""}`}
                    disabled={!simulatorAutoRunning}
                    onClick={stopSimulatorAutoPlay}
                    type="button"
                  >
                    <Square aria-hidden="true" fill="currentColor" size={12} strokeWidth={0} />
                  </button>
                  <button className="simulator-no-bet-zone sim-table-side-action sim-table-side-action-return" onClick={handleSimulatorAnalysisAction} type="button">分析</button>
                  <button className="simulator-no-bet-zone sim-table-side-action sim-table-side-action-200" disabled={simulatorAutoRunning || simulatorNumbers.length < 200} onClick={jumpSimulatorTo200} type="button">200</button>
                  <div className="simulator-table">
                    <div className="sim-zero-zone">
                      <button
                        className={`sim-number sim-zero${simulatorRoundPop?.result === 0 ? " sim-number-round-winner" : ""}`}
                        data-sim-kind="straight"
                        data-sim-label="单号 0"
                        data-sim-numbers={simulatorEncodeNumbers([0])}
                        data-sim-payout={35}
                        onClick={() => handleSimulatorNumberClick(0)}
                        type="button"
                      >
                        <span>0</span>
                        {renderSimulatorChip("straight", [0])}
                      </button>
                      <div className="sim-zero-hotspots" aria-label="0区三数下注位">
                        {(() => {
                          const amount = getSimulatorBetAmount("split", simulatorZeroThreeSplitBet.numbers);
                          return (
                            <button
                              aria-label="下注2数 0/3"
                              className={`sim-zero-split-spot ${amount > 0 ? "has-chip" : ""}`}
                              data-sim-kind="split"
                              data-sim-label="2数 0/3"
                              data-sim-numbers={simulatorEncodeNumbers(simulatorZeroThreeSplitBet.numbers)}
                              data-sim-payout={simulatorZeroThreeSplitBet.payout}
                              onClick={() => placeSimulatorBet("split", "2数 0/3", simulatorZeroThreeSplitBet.numbers, simulatorZeroThreeSplitBet.payout)}
                              type="button"
                            >
                              {amount > 0 ? renderSimulatorTableChip(amount, simulatorZeroThreeSplitBet.numbers) : <span className="sim-hotspot-mark" />}
                            </button>
                          );
                        })()}
                        {simulatorZeroTrioBets.map((bet, index) => {
                          const amount = getSimulatorBetAmount("zero-trio", bet.numbers);
                          return (
                            <button
                              aria-label={`下注3个数 ${bet.label}`}
                              className={`sim-zero-trio-spot sim-zero-trio-spot-${index} ${amount > 0 ? "has-chip" : ""}`}
                              data-sim-kind="zero-trio"
                              data-sim-label={bet.label}
                              data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                              data-sim-payout={bet.payout}
                              key={bet.label}
                              onClick={() => placeSimulatorBet("zero-trio", bet.label, bet.numbers, bet.payout)}
                              type="button"
                            >
                              {amount > 0 ? renderSimulatorTableChip(amount, bet.numbers) : <span className="sim-hotspot-mark" />}
                            </button>
                          );
                        })}
                        {(() => {
                          const amount = getSimulatorBetAmount("first-four", simulatorFirstFourBet.numbers);
                          return (
                            <button
                              aria-label="下注4个数 0-1-2-3"
                              className={`sim-zero-first-four-spot ${amount > 0 ? "has-chip" : ""}`}
                              data-sim-kind="first-four"
                              data-sim-label={simulatorFirstFourBet.label}
                              data-sim-numbers={simulatorEncodeNumbers(simulatorFirstFourBet.numbers)}
                              data-sim-payout={simulatorFirstFourBet.payout}
                              onClick={() => placeSimulatorBet("first-four", simulatorFirstFourBet.label, simulatorFirstFourBet.numbers, simulatorFirstFourBet.payout)}
                              type="button"
                            >
                              {amount > 0 ? renderSimulatorTableChip(amount, simulatorFirstFourBet.numbers) : <span className="sim-hotspot-mark" />}
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="sim-number-area">
                      <div className="sim-grid-layer">
                        <div className="sim-number-grid">
                          {boardRows.map((row) => row.map((value) => (
                            <button
                              className={`sim-number sim-${getNumberColor(value)}${simulatorRoundPop?.result === value ? " sim-number-round-winner" : ""}`}
                              data-sim-kind="straight"
                              data-sim-label={`单号 ${value}`}
                              data-sim-numbers={simulatorEncodeNumbers([value])}
                              data-sim-payout={35}
                              key={value}
                              onClick={() => handleSimulatorNumberClick(value)}
                              type="button"
                            >
                              <span>{value}</span>
                              {renderSimulatorChip("straight", [value])}
                            </button>
                          )))}
                        </div>
                        <div className="sim-hotspot-layer" aria-label="桌面下注位">
                          {[...simulatorHorizontalSplitBets, ...simulatorVerticalSplitBets].map((bet) => {
                            const amount = getSimulatorBetAmount("split", bet.numbers);
                            return (
                              <button
                                aria-label={`下注2数 ${bet.label}`}
                                className={`sim-hotspot sim-split-spot ${amount > 0 ? "has-chip" : ""}`}
                                data-sim-kind="split"
                                data-sim-label={`2数 ${bet.label}`}
                                data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                                data-sim-payout={bet.payout}
                                key={`split-${bet.label}`}
                                onClick={() => placeSimulatorBet("split", `2数 ${bet.label}`, bet.numbers, bet.payout)}
                                style={{ left: `${bet.left}%`, top: `${bet.top}%` }}
                                type="button"
                              >
                                {amount > 0 ? renderSimulatorTableChip(amount, bet.numbers) : <span className="sim-hotspot-mark" />}
                              </button>
                            );
                          })}
                          {simulatorCornerBets.map((bet) => {
                            const amount = getSimulatorBetAmount("corner", bet.numbers);
                            return (
                              <button
                                aria-label={`下注4角 ${bet.label}`}
                                className={`sim-hotspot sim-corner-spot ${amount > 0 ? "has-chip" : ""}`}
                                data-sim-kind="corner"
                                data-sim-label={`4角 ${bet.label}`}
                                data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                                data-sim-payout={bet.payout}
                                key={`corner-${bet.label}`}
                                onClick={() => placeSimulatorBet("corner", `4角 ${bet.label}`, bet.numbers, bet.payout)}
                                style={{ left: `${bet.left}%`, top: `${bet.top}%` }}
                                type="button"
                              >
                                {amount > 0 ? renderSimulatorTableChip(amount, bet.numbers) : <span className="sim-hotspot-mark" />}
                              </button>
                            );
                          })}
                          {simulatorStreetBets.map((bet, index) => {
                            const amount = getSimulatorBetAmount("street", bet.numbers);
                            return (
                              <button
                                aria-label={`下注3个数 ${bet.label}`}
                                className={`sim-hotspot sim-street-spot ${amount > 0 ? "has-chip" : ""}`}
                                data-sim-kind="street"
                                data-sim-label={`3数 ${bet.label}`}
                                data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                                data-sim-payout={bet.payout}
                                key={bet.label}
                                onClick={() => placeSimulatorBet("street", `3数 ${bet.label}`, bet.numbers, bet.payout)}
                                style={{ left: `${((index + 0.5) / 12) * 100}%`, top: "100%" }}
                                type="button"
                              >
                                {amount > 0 ? renderSimulatorTableChip(amount, bet.numbers) : <span className="sim-hotspot-mark" />}
                              </button>
                            );
                          })}
                          {simulatorSixBets.map((bet, index) => {
                            const amount = getSimulatorBetAmount("six", bet.numbers);
                            return (
                              <button
                                aria-label={`下注6个数 ${bet.label}`}
                                className={`sim-hotspot sim-six-spot ${amount > 0 ? "has-chip" : ""}`}
                                data-sim-kind="six"
                                data-sim-label={`6数 ${bet.label}`}
                                data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                                data-sim-payout={bet.payout}
                                key={bet.label}
                                onClick={() => placeSimulatorBet("six", `6数 ${bet.label}`, bet.numbers, bet.payout)}
                                style={{ left: `${((index + 1) / 12) * 100}%`, top: "100%" }}
                                type="button"
                              >
                                {amount > 0 ? renderSimulatorTableChip(amount, bet.numbers) : <span className="sim-hotspot-mark" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="sim-row-bets">
                      {simulatorRowBets.map((bet) => (
                        <button
                          data-sim-kind="row"
                          data-sim-label={bet.label}
                          data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                          data-sim-payout={bet.payout}
                          key={bet.label}
                          onClick={() => placeSimulatorBet("row", bet.label, bet.numbers, bet.payout)}
                          type="button"
                        >
                          <span className="sim-row-label">2 to 1</span>
                          {renderSimulatorChip("row", bet.numbers)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="sim-bet-band sim-dozens">
                    {simulatorDozenBets.map((bet, index) => (
                      <button
                        data-sim-kind="dozen"
                        data-sim-label={bet.label}
                        data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                        data-sim-payout={bet.payout}
                        key={bet.label}
                        onClick={() => placeSimulatorBet("dozen", bet.label, bet.numbers, bet.payout)}
                        type="button"
                      >
                        {["1st 12", "2nd 12", "3rd 12"][index]}
                        {renderSimulatorChip("dozen", bet.numbers)}
                      </button>
                    ))}
                  </div>
                  <div className="sim-bet-band sim-outside">
                    {[
                      simulatorOutsideBets[0],
                      simulatorOutsideBets[3],
                      simulatorOutsideBets[5],
                      simulatorOutsideBets[4],
                      simulatorOutsideBets[2],
                      simulatorOutsideBets[1],
                    ].map((bet) => (
                      <button
                        className={bet.label === "红" ? "sim-outside-red" : bet.label === "黑" ? "sim-outside-black" : ""}
                        data-sim-kind="outside"
                        data-sim-label={bet.label}
                        data-sim-numbers={simulatorEncodeNumbers(bet.numbers)}
                        data-sim-payout={bet.payout}
                        key={bet.label}
                        onClick={() => placeSimulatorBet("outside", bet.label, bet.numbers, bet.payout)}
                        type="button"
                      >
                        {bet.label === "小 1-18" ? "1-18" : bet.label === "大 19-36" ? "19-36" : bet.label === "单" ? "ODD" : bet.label === "双" ? "EVEN" : ""}
                        {renderSimulatorChip("outside", bet.numbers)}
                      </button>
                    ))}
                    <div
                      aria-label={`当前第 ${simulatorProgressCurrent} 局，共 ${simulatorNumbers.length} 局`}
                      className="sim-outside-progress"
                      role="status"
                    >
                      <span className="sim-outside-progress-current" aria-hidden="true">
                        <strong>{simulatorProgressCurrent}</strong>
                      </span>
                      <span className="sim-outside-progress-total" aria-hidden="true">
                        <strong>{simulatorNumbers.length}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <footer className="simulator-chip-tray" aria-label="筹码">
                {simulatorRoundPop ? (
                  <div className="simulator-settlement-overlay" aria-hidden="true">
                    <div className="simulator-settlement-card" key={simulatorRoundPop.id}>
                      <strong className={`simulator-settlement-number sim-result-${getNumberColor(simulatorRoundPop.result)}`}>
                        <span>{simulatorRoundPop.result}</span>
                      </strong>
                      <div className="simulator-settlement-copy">
                        <span className="simulator-settlement-line"><span className="simulator-settlement-label">投注</span><strong>{simulatorRoundPop.stake}</strong></span>
                        <span className={`simulator-settlement-line simulator-settlement-win ${simulatorRoundPop.net > 0 ? "positive" : simulatorRoundPop.net < 0 ? "negative" : "zero"}`}>
                          <span className="simulator-settlement-label">赢回</span><strong>{simulatorRoundPop.winReturn}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}
                <div className="simulator-chip-picker-wrap">
                  <div className="simulator-chip-picker-label">请选择面值</div>
                  <div className="simulator-chip-picker">
                  <div className="simulator-chip-picker-row">
                    {simulatorChips.slice(0, 3).map((chip) => (
                      <button
                        className={`simulator-chip simulator-chip-${chip} ${simulatorSelectedChip === chip ? "selected" : ""}`}
                        key={chip}
                        onClick={() => setSimulatorSelectedChip(chip)}
                        type="button"
                      >
                        <span>{chip}</span>
                      </button>
                    ))}
                  </div>
                  <div className="simulator-chip-picker-row simulator-chip-picker-row-offset">
                    {simulatorChips.slice(3).map((chip) => (
                      <button
                        className={`simulator-chip simulator-chip-${chip} ${simulatorSelectedChip === chip ? "selected" : ""}`}
                        key={chip}
                        onClick={() => setSimulatorSelectedChip(chip)}
                        type="button"
                      >
                        <span>{chip}</span>
                      </button>
                    ))}
                  </div>
                  </div>
                </div>
                <div className="simulator-chip-actions">
                  <button
                    aria-label="开下一口"
                    className={`sim-action-play${simulatorUsesDesktopLayout ? " simulator-desktop-tooltip" : ""}`}
                    data-tooltip={simulatorUsesDesktopLayout ? "开下一口" : undefined}
                    disabled={simulatorAutoRunning || simulatorRoundPop !== null}
                    onClick={settleSimulatorRound}
                    title={simulatorUsesDesktopLayout ? undefined : "开下一口"}
                    type="button"
                  >
                    <Play aria-hidden="true" fill="currentColor" size={15} strokeWidth={2.5} />
                  </button>
                </div>
                <div ref={simulatorBottomFeedRef} className="simulator-bottom-feed" aria-label="模拟信息">
                  <div className="simulator-feed-actions simulator-feed-top" aria-label="最近号码和分析">
                    <button
                      aria-label="查看最近号码"
                      className="simulator-recent-numbers"
                      onClick={() => setSimulatorRecentOpen(true)}
                      type="button"
                    >
                      {numbers.length === 0 ? <em>暂无号码</em> : numbers.slice(-(simulatorUsesDesktopLayout ? 10 : simulatorMobileRecentCount)).reverse().map((value, index) => (
                        <strong className={`sim-result-${getNumberColor(value)}${index === 0 ? " latest" : ""}`} key={`${numbers.length}-${index}-${value}`}>{value}</strong>
                      ))}
                    </button>
                  </div>
                  <div className="simulator-feed-actions simulator-feed-bottom" aria-label="模拟功能">
                    <button
                      aria-label="撤销下注"
                      className={simulatorUsesDesktopLayout ? "simulator-desktop-tooltip" : undefined}
                      data-tooltip={simulatorUsesDesktopLayout ? "撤销下注" : undefined}
                      disabled={simulatorRoundPop !== null || simulatorBetPlacements.length === 0}
                      onClick={undoSimulatorBet}
                      title={simulatorUsesDesktopLayout ? undefined : "撤销下注"}
                      type="button"
                    >
                      <Undo2 aria-hidden="true" size={15} strokeWidth={2.4} />
                    </button>
                    <button
                      aria-label="清空下注"
                      className={`sim-feed-clear${simulatorUsesDesktopLayout ? " simulator-desktop-tooltip" : ""}`}
                      data-tooltip={simulatorUsesDesktopLayout ? "清空下注" : undefined}
                      disabled={simulatorRoundPop !== null}
                      onClick={clearSimulatorBets}
                      title={simulatorUsesDesktopLayout ? undefined : "清空下注"}
                      type="button"
                    >AC</button>
                    <button
                      aria-label="重复上一把下注"
                      className={simulatorUsesDesktopLayout ? "simulator-desktop-tooltip" : undefined}
                      data-tooltip={simulatorUsesDesktopLayout ? "重复上一把下注" : undefined}
                      disabled={simulatorRoundPop !== null || simulatorLastBets.length === 0}
                      onClick={repeatSimulatorLastBets}
                      title={simulatorUsesDesktopLayout ? undefined : "重复上一把下注"}
                      type="button"
                    >
                      <span aria-hidden="true" className="simulator-feed-symbol simulator-repeat-symbol">↻</span>
                    </button>
                    <button
                      aria-label="当前赌注加倍"
                      className={simulatorUsesDesktopLayout ? "simulator-desktop-tooltip" : undefined}
                      data-tooltip={simulatorUsesDesktopLayout ? "当前赌注加倍" : undefined}
                      disabled={simulatorRoundPop !== null || simulatorBets.length === 0}
                      onClick={doubleSimulatorBets}
                      title={simulatorUsesDesktopLayout ? undefined : "当前赌注加倍"}
                      type="button"
                    >
                      <span aria-hidden="true" className="simulator-feed-symbol">x2</span>
                    </button>
                    <button
                      aria-label="打开结算明细"
                      className={`sim-feed-detail${simulatorUsesDesktopLayout ? " simulator-desktop-tooltip" : ""}`}
                      data-tooltip={simulatorUsesDesktopLayout ? "结算明细" : undefined}
                      onClick={() => setSimulatorDetailOpen(true)}
                      title={simulatorUsesDesktopLayout ? undefined : "结算明细"}
                      type="button"
                    >
                      <List aria-hidden="true" size={16} strokeWidth={2.3} />
                    </button>
                    <button
                      aria-label={simulatorRacetrackOpen ? "收起转盘" : "展开转盘"}
                      aria-pressed={simulatorRacetrackOpen}
                      className={`sim-feed-racetrack${simulatorUsesDesktopLayout ? " simulator-desktop-tooltip" : ""}`}
                      data-tooltip={simulatorUsesDesktopLayout ? (simulatorRacetrackOpen ? "收起转盘" : "展开转盘") : undefined}
                      onClick={() => {
                        setSimulatorRacetrackHighlight(null);
                        setSimulatorRacetrackOpen((value) => !value);
                      }}
                      title={simulatorUsesDesktopLayout ? undefined : (simulatorRacetrackOpen ? "收起转盘" : "展开转盘")}
                      type="button"
                    >转盘</button>
                    {simulatorUsesDesktopLayout ? (
                      <button
                        aria-label="清除投注信息"
                        className="sim-feed-reset simulator-desktop-tooltip"
                        data-tooltip="清除投注信息"
                        disabled={simulatorAutoRunning}
                        onClick={confirmSimulatorBettingReset}
                        type="button"
                      >清除</button>
                    ) : null}
                  </div>
                </div>
                <div className="simulator-bottom-status" aria-label="模拟上一轮、投注和胜负">
                  <div onPointerUp={(event) => handleSimulatorStatusPointerUp("previous", event)}>
                    <span>上一轮</span>
                    <strong>{simulatorDisplayedPreviousRoundStake} / {simulatorDisplayedPreviousRoundWinReturn}</strong>
                  </div>
                  <div onPointerUp={(event) => handleSimulatorStatusPointerUp("stake", event)}>
                    <span>投注</span>
                    <strong>{simulatorDisplayedStake} / {simulatorDisplayedTotalBetAmount}</strong>
                  </div>
                  <div onPointerUp={(event) => handleSimulatorStatusPointerUp("balance", event)}>
                    <span>胜负</span>
                    <strong className={simulatorDisplayedBalance >= 0 ? "positive" : "negative"}>{simulatorDisplayedBalance >= 0 ? "+" : ""}{simulatorDisplayedBalance}</strong>
                  </div>
                </div>
              </footer>
            </div>
          </div>
        </section>
      ) : null}

      {shotViewOpen ? (
        <section className="shot-screen" aria-label="Shot">
          <video ref={shotVideoRef} className="shot-hidden-video" autoPlay muted playsInline />
          <div className="shot-panel">
            <header>
              <strong>Find</strong>
              <button onClick={closeShotView} type="button">X</button>
            </header>
            <div className="shot-stage" aria-label="Test mode">
              <div className="shot-fake-display">
                <span>NOT READY</span>
                <strong>Not Found</strong>
                <em>Please try again</em>
              </div>
              <p>{shotStatus}</p>
              <small>{shotCount} articals found</small>
            </div>
            <div className="shot-actions">
              <button disabled={shotBusy || !shotStreamRef.current} onClick={captureShot} type="button">Find</button>
              <button disabled={shotBusy} onClick={() => void startShotCamera()} type="button">Restart</button>
            </div>
          </div>
        </section>
      ) : null}

      {configViewOpen ? (
          <section className="data-screen config-screen" aria-label="配置">
            <header className="data-screen-head">
              <strong>配置</strong>
              <button className="close-button" onClick={() => setConfigViewOpen(false)} type="button">x</button>
            </header>
            <div className={`config-screen-main ${configTab !== "table" ? "config-screen-main-actions" : ""}`}>
              <div className="tabs tabs-top">
                <button className={configTab === "game" ? "selected" : ""} onClick={() => setConfigTab("game")} type="button">打法</button>
                <button className={configTab === "interval" ? "selected" : ""} onClick={() => setConfigTab("interval")} type="button">区间</button>
                <button className={configTab === "table" ? "selected" : ""} onClick={() => setConfigTab("table")} type="button">桌子</button>
                <button className={configTab === "other" ? "selected" : ""} onClick={() => setConfigTab("other")} type="button">其它</button>
              </div>
              {configTab === "interval" ? (
              <div className="config-body config-body-natural" style={{ gridTemplateColumns: "1fr" }}>
                <section className="config-card config-bets">
                  <h2><span>统计窗口</span></h2>
                  <div className="config-option-list config-option-list-inline">
                    <label className="config-option-row">
                      <input
                        name="statistics-window-mode"
                        type="radio"
                        checked={draftWindowMode === "classic"}
                        onChange={() => setDraftWindowMode("classic")}
                      />
                      <span>传统数字序列</span>
                    </label>
                    <label className="config-option-row">
                      <input
                        name="statistics-window-mode"
                        type="radio"
                        checked={draftWindowMode === "fibonacci"}
                        onChange={() => setDraftWindowMode("fibonacci")}
                      />
                      <span>斐波那契数字序列</span>
                    </label>
                  </div>
                </section>
                <section className="config-card config-bets home-stats-config" aria-labelledby="home-stats-config-title">
                  <h2 id="home-stats-config-title"><span>首页基础数据区间</span></h2>
                  <div className="home-stats-options">
                    <button type="button" role="switch" className="home-stats-default" aria-checked={draftHomeStatsUseDefault} onClick={() => setDraftHomeStatsUseDefault((value) => !value)}>
                      <span className="home-stats-default-track" aria-hidden="true" />
                      <span>使用默认</span>
                    </button>
                    {!draftHomeStatsUseDefault && (
                      <div className="home-stats-interval-fields">
                        {draftHomeStatsValues.map((value, index) => (
                          <label key={index}>
                            <span>区间 {index + 1}</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              aria-label={`第 ${index + 1} 个区间`}
                              aria-invalid={draftHomeStatsValidation.invalidIndex === index}
                              aria-describedby={draftHomeStatsValidation.error ? "home-stats-interval-error" : undefined}
                              value={value}
                              onChange={(event) => setDraftHomeStatsValues((values) => values.map((item, i) => i === index ? event.target.value : item))}
                            />
                          </label>
                        ))}
                        <label>
                          <span>区间 8</span>
                          <input type="text" value="全部" readOnly aria-label="全部区间" />
                        </label>
                      </div>
                    )}
                    {!draftHomeStatsUseDefault && draftHomeStatsValidation.error && (
                      <p id="home-stats-interval-error" className="home-stats-hint is-error" role="alert">{draftHomeStatsValidation.error}</p>
                    )}
                  </div>
                </section>
              </div>
              ) : configTab === "other" ? (
              <div className="config-body config-body-natural" style={{ gridTemplateColumns: "1fr" }}>
                <section className="config-card config-bets">
                  <h2><span>快照</span></h2>
                  <div className="config-option-list config-option-list-inline">
                    <label className="config-option-row">
                      <input
                        checked={draftThreeNumberHighlightMode === "dim"}
                        name="three-number-highlight-mode"
                        onChange={() => setDraftThreeNumberHighlightMode("dim")}
                        type="radio"
                      />
                      <span>最远项变暗显示</span>
                    </label>
                    <label className="config-option-row">
                      <input
                        checked={draftThreeNumberHighlightMode === "highlight"}
                        name="three-number-highlight-mode"
                        onChange={() => setDraftThreeNumberHighlightMode("highlight")}
                        type="radio"
                      />
                      <span>最远项高亮显示</span>
                    </label>
                  </div>
                </section>
                <section className="config-card config-bets">
                  <h2><span>显示</span></h2>
                  {sharedLogin ? (
                    <>
                      <div className="config-device-mode-options" role="radiogroup" aria-label="设备模式">
                        {([
                          ["auto", "自动"],
                          ["desktop", "电脑"],
                          ["mobile", "手机"],
                          ["iphone", "模拟iPhone"],
                        ] as const).map(([value, label]) => (
                          <label className="config-option-row config-tool-toggle" key={value}>
                            <input
                              aria-label={label}
                              checked={value === "iphone" ? draftSimulateIPhone : !draftSimulateIPhone && draftSimulatorDeviceMode === value}
                              name="simulator-device-mode"
                              onChange={() => {
                                setDraftSimulateIPhone(value === "iphone");
                                if (value !== "iphone") setDraftSimulatorDeviceMode(value);
                              }}
                              type="radio"
                              value={value}
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                      <label className={`config-analysis-scale${draftSimulatorDeviceMode === "desktop" && !draftSimulateIPhone ? "" : " disabled"}`}>
                        <span>缩放</span>
                        <input
                          aria-valuetext={`${Math.round(draftSimulatorDesktopAnalysisZoom * 100)}%`}
                          disabled={draftSimulatorDeviceMode !== "desktop" || draftSimulateIPhone}
                          max={simulatorDesktopAnalysisZoomMaximum}
                          min={simulatorDesktopAnalysisZoomMinimum}
                          onChange={(event) => setDraftSimulatorDesktopAnalysisZoom(Number.parseFloat(event.target.value))}
                          step={simulatorDesktopAnalysisZoomStep}
                          type="range"
                          value={draftSimulatorDesktopAnalysisZoom}
                        />
                        <strong>{Math.round(draftSimulatorDesktopAnalysisZoom * 100)}%</strong>
                      </label>
                    </>
                  ) : (
                    <label className="config-option-row config-iphone-toggle">
                      <input
                        aria-label="模拟iPhone"
                        checked={draftSimulateIPhone}
                        onChange={(event) => setDraftSimulateIPhone(event.target.checked)}
                        type="checkbox"
                      />
                      <span>模拟iPhone</span>
                    </label>
                  )}
                </section>
                {sharedLogin ? (
                  <section className="config-card config-bets">
                    <h2><span>游戏</span></h2>
                    <div className="config-game-animation-row">
                      <span className="config-game-animation-label">动画速度</span>
                      <div className="config-option-list config-option-list-inline" role="radiogroup" aria-label="游戏动画速度">
                        <label className="config-option-row">
                          <input
                            checked={draftSimulatorAnimationSpeed === "slow"}
                            name="simulator-animation-speed"
                            onChange={() => setDraftSimulatorAnimationSpeed("slow")}
                            type="radio"
                          />
                          <span>慢</span>
                        </label>
                        <label className="config-option-row">
                          <input
                            checked={draftSimulatorAnimationSpeed === "fast"}
                            name="simulator-animation-speed"
                            onChange={() => setDraftSimulatorAnimationSpeed("fast")}
                            type="radio"
                          />
                          <span>快</span>
                        </label>
                      </div>
                    </div>
                  </section>
                ) : null}
                {sharedConnected ? (
                  <section className="config-card config-bets">
                    <h2><span>工具</span></h2>
                    <div className="config-tool-actions">
                      <button onClick={() => { setConfigViewOpen(false); setShotViewOpen(true); }} type="button">Test</button>
                    </div>
                  </section>
                ) : null}
              </div>
            ) : configTab === "table" ? (
            <>
              <div className="tabs tabs-top config-table-tabs">
                <button className={configTableTab === "local" ? "selected" : ""} onClick={() => setConfigTableTab("local")} type="button">本地</button>
                <button className={configTableTab === "shared" ? "selected" : ""} onClick={() => { setConfigTableTab("shared"); ensureSharedConnected((u, p) => void reloadTransferData(u, p)); }} type="button">共享</button>
              </div>
              {configTableTab === "local" ? (
                <>
                  <div className="config-body config-body-table" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", flex: 1, overflow: "hidden" }}>
                    <section className="config-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
                      <h2><span>赌场</span></h2>
                      <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
                        <div className="location-list">
                          {userCasinos().length === 0 ? (
                            <div className="config-empty">暂无赌场</div>
                          ) : (
                            userCasinos().map((casino) => (
                              <button
                                key={casino.id}
                                className={draftSelectedCasinoId === casino.id ? "selected" : ""}
                                onClick={() => { setDraftSelectedCasinoId(casino.id); setDraftSelectedTableId(""); }}
                                type="button"
                              >
                                <span>{casino.name}</span>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    </section>
                    <section className="config-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
                      <h2><span>桌子</span></h2>
                      <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
                        <div className="location-list">
                          {!draftSelectedCasinoId ? (
                            <div className="config-empty">请先选择赌场</div>
                          ) : userTables(draftSelectedCasinoId).length === 0 ? (
                            <div className="config-empty">暂无桌子</div>
                          ) : (
                            userTables(draftSelectedCasinoId).map((table) => (
                              <button
                                key={table.id}
                                className={draftSelectedTableId === table.id ? "selected" : ""}
                                onClick={() => setDraftSelectedTableId(table.id)}
                                type="button"
                              >
                                <span>{table.name}</span>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    </section>
                  </div>
                  <div className="config-table-actions">
                    <button onClick={addCasino} type="button" className="table-action">添加</button>
                    <button disabled={!draftSelectedCasinoId} onClick={() => { const c = userCasinos().find((x) => x.id === draftSelectedCasinoId); if (c) renameCasino(c); }} type="button" className="table-action">更名</button>
                    <button disabled={!draftSelectedCasinoId} onClick={() => { const c = userCasinos().find((x) => x.id === draftSelectedCasinoId); if (c) deleteCasino(c); }} type="button" className="table-action">删除</button>
                    <button disabled={!draftSelectedCasinoId} onClick={addTable} type="button" className="table-action">添加</button>
                    <button disabled={!draftSelectedTableId} onClick={() => { const t = userTables(draftSelectedCasinoId).find((x) => x.id === draftSelectedTableId); if (t) renameTable(t); }} type="button" className="table-action">更名</button>
                    <button disabled={!draftSelectedTableId} onClick={() => { const t = userTables(draftSelectedCasinoId).find((x) => x.id === draftSelectedTableId); if (t) deleteTable(t); }} type="button" className="table-action">删除</button>
                  </div>
                  <div className="config-table-export-actions">
                    <button disabled={sharedLoading || userCasinos().length === 0} onClick={() => { ensureSharedConnected((u, p) => void exportTablesToTransfer(u, p)); }} type="button" className="table-action">导出</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="config-table-shared-body">
                    {sharedConnected ? (
                      <div className="data-table-wrap shared-data-table-wrap transfer-table-data-wrap">
                        <table className="data-table transfer-table-data-table">
                          <thead>
                            <tr>
                              <th>名称</th>
                              <th>上传者</th>
                              <th>上传时间</th>
                            </tr>
                          </thead>
                          <tbody>
                            {tableTransferSession ? (
                              <tr
                                className={tableTransferSelected ? "selected" : ""}
                                onClick={() => setTableTransferSelected((value) => !value)}
                              >
                                <td>桌子数据</td>
                                <td>{tableTransferSession.uploader}</td>
                                <td>{formatSessionTime(tableTransferSession.createdAt)}</td>
                              </tr>
                            ) : (
                              <tr>
                                <td className="data-empty" colSpan={3}>暂无桌子数据</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="shared-data-empty">
                        <strong>{sharedEmergency ? "当前为本机应急模式" : "共享桌子尚未连接"}</strong>
                        <span>连接后可以查看云端桌子数据。</span>
                      <button onClick={openSharedLogin} type="button">连接共享库</button>
                      </div>
                    )}
                  </div>
                  <div className="data-screen-actions transfer-table-actions config-table-shared-actions">
                    <button disabled={!sharedConnected || sharedLoading || !tableTransferSelected || !tableTransferSession} onClick={removeTableTransferData} type="button">删除</button>
                    <button disabled={!sharedConnected || sharedLoading || !tableTransferSelected || !tableTransferSession} onClick={importTableTransferData} type="button">导入本地</button>
                  </div>
                </>
              )}
            </>
            ) : (
            <div className="config-body">
              <section className="config-card config-bets">
                <h2>
                  <button
                    aria-label="全选打法"
                    className={`config-select-all ${
                      allGameBets.length > 0 && selectedBetKeys.length === allGameBets.length ? "selected" : ""
                    }`}
                    onClick={toggleAllBets}
                    type="button"
                  />
                  <span>打法</span>
                </h2>
                <div className="config-check-list">
                  {allGameBets.map((bet) => {
                    const key = formatGameBet(bet);
                    return (
                      <button
                        className={`${selectedBetKeys.includes(key) ? "selected" : ""} ${
                          isDefaultGameBet(bet) ? "default-item" : ""
                        }`}
                        key={key}
                        onClick={() => toggleBetSelection(bet)}
                        type="button"
                      >
                        <span>{key}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="config-card config-rounds">
                <h2>
                  <button
                    aria-label="全选轮"
                    className={`config-select-all ${
                      gameRounds.length > 0 && selectedRounds.length === gameRounds.length ? "selected" : ""
                    }`}
                    onClick={toggleAllRounds}
                    type="button"
                  />
                  <span>轮</span>
                </h2>
                <div className="config-check-list compact">
                  {gameRounds.map((round) => (
                    <button
                      className={selectedRounds.includes(round) ? "selected" : ""}
                      key={round}
                      onClick={() => toggleRoundSelection(round)}
                      type="button"
                    >
                      <span>{round}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="config-card config-acr">
                <h2>
                  <button
                    aria-label="全选行组选项"
                    className={`config-select-all ${
                      gameAcrOptions.length > 0 && selectedAcrModes.length === gameAcrOptions.length ? "selected" : ""
                    }`}
                    onClick={toggleAllAcrModes}
                    type="button"
                  />
                  <span>行组选项</span>
                </h2>
                <div className="config-check-list">
                  {gameAcrOptions.map((mode) => (
                    <button
                      className={selectedAcrModes.includes(mode) ? "selected" : ""}
                      key={mode}
                      onClick={() => toggleAcrSelection(mode)}
                      type="button"
                    >
                      <span>{mode}</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
            )}
            </div>
            {configTab !== "table" ? (
              <footer className="config-actions">
                <button onClick={saveConfigView} disabled={configTab === "interval" && !draftHomeStatsUseDefault && draftHomeStatsValidation.error !== null} type="button">确定</button>
                <button onClick={() => setConfigViewOpen(false)} type="button">取消</button>
                {configTab === "game" ? <button onClick={openBetsManage} type="button">管理</button> : null}
              </footer>
            ) : null}
          </section>
      ) : null}

      {betsManageOpen ? (
        <div className="config-backdrop manage-backdrop" role="dialog" aria-modal="true" aria-label="打法管理">
          <section className="config-dialog manage-dialog">
            <header className="config-dialog-head">
              <strong>打法管理</strong>
              <button className="close-button" onClick={() => setBetsManageOpen(false)} type="button">x</button>
            </header>
            <div className="config-body manage-body">
              <section className="manage-list-panel">
                <div className="manage-list">
                  {allGameBets.map((bet) => {
                    const key = formatGameBet(bet);
                    return (
                      <button
                        className={`${selectedManageBetKeys.includes(key) ? "selected" : ""} ${
                          isDefaultGameBet(bet) ? "default-item" : ""
                        }`}
                        key={key}
                        onClick={() => toggleManageBetSelection(bet)}
                        type="button"
                      >
                        <span>{key}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
              <aside className="manage-side-actions">
                <button onClick={addManagedBet} type="button">添加</button>
                <button
                  disabled={selectedManageBetKeys.length < 1 || selectedManageBetKeys.length >= allGameBets.length}
                  onClick={deleteManagedBets}
                  type="button"
                >
                  删除
                </button>
                <button onClick={restoreManagedBets} type="button">预定义回归</button>
                <button onClick={() => setBetsManageOpen(false)} type="button">完成</button>
              </aside>
            </div>
          </section>
        </div>
      ) : null}

      {toolsOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel tools-panel">
            <div className="modal-head">
              <strong>数据文本整理工具</strong>
              <button className="close-button" onClick={() => setToolsOpen(false)} type="button">X</button>
            </div>
            <div className="tools-stack">
              <textarea
                className="data-textarea tools-textarea"
                onChange={(event) => setToolsText(event.target.value)}
                value={toolsText}
              />
              <label className="tools-check">
                <input
                  checked={toolsKeepBreaks}
                  onChange={(event) => setToolsKeepBreaks(event.target.checked)}
                  type="checkbox"
                />
                保留换行
              </label>
              <div className="modal-actions tools-actions">
                <button onClick={normalizeToolsText} type="button">整理</button>
                <button onClick={reverseToolsText} type="button">反序</button>
                <button onClick={() => void copyToolsText()} type="button">复制</button>
                <button onClick={() => setToolsOpen(false)} type="button">退出</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {activeDialog ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div className="modal-head">
              <strong>{activeDialog === "save" ? "保存" : activeDialog === "connect" ? "接上" : importMode === "files" ? "导入" : "输入"}</strong>
              <button className="close-button" onClick={() => setActiveDialog(null)} type="button">X</button>
            </div>

            {dialogMessage ? <div className="modal-message">{dialogMessage}</div> : null}

            {activeDialog === "save" ? (
              <div className="modal-stack">
                <label className="field-label">
                  名称
                  <input value={saveName} onChange={(event) => setSaveName(event.target.value)} />
                </label>
                <button className="primary-action" onClick={saveSession} type="button">保存当前数据</button>
              </div>
            ) : null}

            {activeDialog === "import" || activeDialog === "connect" ? (
              <div className="modal-stack">
                <textarea
                  className="data-textarea"
                  onChange={(event) => setDataText(event.target.value)}
                  value={dataText}
                />
                <div className={
                  activeDialog === "connect" || (activeDialog === "import" && importMode !== "files")
                    ? "modal-actions single-action"
                    : "modal-actions import-actions"
                }>
                  <button
                    className="primary-action"
                    onClick={activeDialog === "connect" ? connectInputData : importMode === "files" ? importFilesFromText : importData}
                    type="button"
                  >
                    {activeDialog === "connect" ? "接上" : importMode === "files" ? "导入" : "输入"}
                  </button>
                  {activeDialog === "import" && importMode === "files" ? (
                    <>
                      <button className="primary-action" onClick={() => fileInputRef.current?.click()} type="button">从文件导入</button>
                      <input
                        accept=".json"
                        onChange={importFromFile}
                        ref={fileInputRef}
                        style={{ display: "none" }}
                        type="file"
                      />
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}

          </div>
        </div>
      ) : null}

      {noticeDialog ? (
        <MessageDialog title={noticeDialog.title} onClose={() => setNoticeDialog(null)} backdropClassName="message-top-layer">
          {noticeDialog.message}
        </MessageDialog>
      ) : null}

      {confirmDialog && confirmDialog.appearance !== "simulator-game" ? (
        <MessageDialog
          title={confirmDialog.title}
          onClose={() => setConfirmDialog(null)}
          actions={
            (() => {
              const cancelButton = confirmDialog.cancelText ? (
                <button
                  onClick={() => {
                    const action = confirmDialog.onCancel;
                    setConfirmDialog(null);
                    if (action) void action();
                  }}
                  type="button"
                >
                  {confirmDialog.cancelText}
                </button>
              ) : (
                <button onClick={() => setConfirmDialog(null)} type="button">取消</button>
              );
              const confirmButton = (
              <button
                className="primary-action"
                onClick={() => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  void action();
                }}
                type="button"
              >
                {confirmDialog.confirmText ?? "确定"}
              </button>
              );
              return confirmDialog.confirmFirst || !confirmDialog.cancelText ? (
                <>
                  {confirmButton}
                  {cancelButton}
                </>
              ) : (
                <>
                  {cancelButton}
                  {confirmButton}
                </>
              );
            })()
          }
        >
          {confirmDialog.message}
        </MessageDialog>
      ) : null}

      {sessionMergeDialog ? (() => {
        const { left, right, result } = sessionMergeDialog;
        const target = sessionMergeDialog.targetId === left.id ? left : right;
        const removed = target.id === left.id ? right : left;
        const conflicts = result.alignment?.conflicts ?? [];
        const tolerant = result.tolerantAlignment;
        const allIssueA = tolerant ? sessionMergeDialog.issueChoices.every((choice) => choice === "a") : sessionMergeDialog.conflictChoice === "a";
        const allIssueB = tolerant ? sessionMergeDialog.issueChoices.every((choice) => choice === "b") : sessionMergeDialog.conflictChoice === "b";
        const mergedLength = result.safeToMerge
          ? result.merged?.length
          : tolerant
            ? buildNumberMergeV2TolerantUnionWithChoices(tolerant, sessionMergeDialog.issueChoices).length
          : result.alignment
            ? buildNumberMergeV2Union(left.numbers, right.numbers, result.alignment, sessionMergeDialog.conflictChoice).length
            : undefined;
        const issueCount = tolerant ? tolerant.issues.length : conflicts.length;
        return (
          <MessageDialog
            actions={
              <>
                <button className="primary-action" onClick={() => void applySessionMerge()} type="button">确认合并</button>
                <button onClick={() => setSessionMergeDialog(null)} type="button">取消</button>
              </>
            }
            onClose={() => setSessionMergeDialog(null)}
            panelClassName="merge-message-panel"
            title="合并本地数据"
          >
            <div className="merge-dialog-stack">
              <div className="merge-analysis-summary">
                <strong>{formatSessionMergeRelationship(result)}</strong>
                <span>
                  重叠 {tolerant?.overlapLength ?? result.alignment?.overlapLength ?? 0} 个
                  {issueCount > 0 ? `，${tolerant ? formatMergeIssueSummary(tolerant.issues) : `发现 ${issueCount} 个冲突`}` : "，没有冲突"}
                  {tolerant ? `；匹配率 ${(tolerant.matchRate * 100).toFixed(1)}%` : ""}
                  {mergedLength !== undefined ? `；合并后 ${mergedLength} 个` : ""}
                </span>
              </div>

              {issueCount > 0 ? (
                <section className="merge-choice-section">
                  <span>{tolerant ? "问题位置采用哪条数据" : "冲突位置采用哪条数据"}</span>
                  <div className="merge-choice-buttons">
                    <button
                      aria-pressed={allIssueA}
                      className={allIssueA ? "selected" : ""}
                      onClick={() => setSessionMergeDialog((current) => current ? {
                        ...current,
                        conflictChoice: "a",
                        issueChoices: current.result.tolerantAlignment?.issues.map(() => "a") ?? current.issueChoices,
                      } : current)}
                      type="button"
                    >
                      采用 A
                    </button>
                    <button
                      aria-pressed={allIssueB}
                      className={allIssueB ? "selected" : ""}
                      onClick={() => setSessionMergeDialog((current) => current ? {
                        ...current,
                        conflictChoice: "b",
                        issueChoices: current.result.tolerantAlignment?.issues.map(() => "b") ?? current.issueChoices,
                      } : current)}
                      type="button"
                    >
                      采用 B
                    </button>
                  </div>
                  <div className={`merge-conflict-list ${tolerant ? "merge-issue-list" : ""}`}>
                    {tolerant ? (
                      <>
                        {tolerant.issues.map((issue, index) => (
                          <div className="merge-issue-item" key={`${issue.kind}-${issue.indexA}-${issue.indexB}-${index}`}>
                            <strong>{formatMergeEditIssue(issue, "A", "B")}</strong>
                            <span>{formatMergeIssueContext(issue, "A", left.numbers, "B", right.numbers)}</span>
                            <div className="merge-issue-actions">
                              <button
                                aria-pressed={(sessionMergeDialog.issueChoices[index] ?? sessionMergeDialog.conflictChoice) === "a"}
                                className={(sessionMergeDialog.issueChoices[index] ?? sessionMergeDialog.conflictChoice) === "a" ? "selected" : ""}
                                onClick={() => setSessionMergeDialog((current) => current ? {
                                  ...current,
                                  issueChoices: current.issueChoices.map((choice, choiceIndex) => choiceIndex === index ? "a" : choice),
                                } : current)}
                                type="button"
                              >
                                采用 A
                              </button>
                              <button
                                aria-pressed={(sessionMergeDialog.issueChoices[index] ?? sessionMergeDialog.conflictChoice) === "b"}
                                className={(sessionMergeDialog.issueChoices[index] ?? sessionMergeDialog.conflictChoice) === "b" ? "selected" : ""}
                                onClick={() => setSessionMergeDialog((current) => current ? {
                                  ...current,
                                  issueChoices: current.issueChoices.map((choice, choiceIndex) => choiceIndex === index ? "b" : choice),
                                } : current)}
                                type="button"
                              >
                                采用 B
                              </button>
                            </div>
                          </div>
                        ))}
                      </>
                    ) : (
                      <>
                        {conflicts.slice(0, 6).map((conflict) => (
                          <span key={`${conflict.indexA}-${conflict.indexB}`}>
                            A 第 {conflict.indexA + 1} 个：{conflict.valueA}；B 第 {conflict.indexB + 1} 个：{conflict.valueB}
                          </span>
                        ))}
                        {conflicts.length > 6 ? <span>另有 {conflicts.length - 6} 个冲突未展开。</span> : null}
                      </>
                    )}
                  </div>
                </section>
              ) : null}

              <section className="merge-choice-section">
                <span>合并结果保存到哪条数据</span>
                <div className="merge-target-grid">
                  {([
                    { label: "A", session: left },
                    { label: "B", session: right },
                  ] satisfies Array<{ label: string; session: SavedSession }>).map(({ label, session: item }) => {
                    const selected = sessionMergeDialog.targetId === item.id;
                    return (
                      <button
                        aria-pressed={selected}
                        className={selected ? "selected" : ""}
                        key={item.id}
                        onClick={() => setSessionMergeDialog((current) => current ? { ...current, targetId: item.id } : current)}
                        type="button"
                      >
                        <span>{label} · {item.numbers.length} 个</span>
                        <strong>{item.name}</strong>
                      </button>
                    );
                  })}
                </div>
              </section>

              <p className="merge-delete-warning">
                确认后将更新“{target.name}”，并删除“{removed.name}”。此操作会直接修改本地数据。
              </p>
            </div>
          </MessageDialog>
        );
      })() : null}

      {transferConnectDialog ? (() => {
        const { incoming, result } = transferConnectDialog;
        const tolerant = result.tolerantAlignment;
        const conflicts = result?.alignment?.conflicts ?? [];
        const mergedLength = tolerant
          ? buildNumberMergeV2TolerantUnionWithChoices(tolerant, transferConnectDialog.issueChoices).length
          : result?.alignment
            ? buildNumberMergeV2Union(numbers, incoming.numbers, result.alignment, transferConnectDialog.conflictChoice).length
            : undefined;
        const summaryTitle = tolerant
          ? "发现输入数据可容错接上"
          : result ? formatSessionMergeRelationship(result) : "发现接上冲突";
        const overlapLength = tolerant?.overlapLength ?? result?.alignment?.overlapLength ?? 0;
        const conflictCount = tolerant ? tolerant.issues.length : conflicts.length;
        const allIssueCurrent = tolerant ? transferConnectDialog.issueChoices.every((choice) => choice === "a") : transferConnectDialog.conflictChoice === "a";
        const allIssueIncoming = tolerant ? transferConnectDialog.issueChoices.every((choice) => choice === "b") : transferConnectDialog.conflictChoice === "b";
        return (
          <MessageDialog
            actions={
              <>
                <button className="primary-action" onClick={applyTransferConnectConflict} type="button">确认接上</button>
                <button onClick={() => setTransferConnectDialog(null)} type="button">取消</button>
              </>
            }
            onClose={() => setTransferConnectDialog(null)}
            panelClassName="merge-message-panel"
            title="接上输入数据"
          >
            <div className="merge-dialog-stack">
              <div className="merge-analysis-summary">
                <strong>{summaryTitle}</strong>
                <span>
                  当前 {numbers.length} 个，输入 {incoming.numbers.length} 个；
                  重叠 {overlapLength} 个
                  {conflictCount > 0 ? `，${tolerant ? formatMergeIssueSummary(tolerant.issues, "当前", "输入") : `发现 ${conflictCount} 个冲突`}` : "，没有冲突"}
                  {tolerant ? `；匹配率 ${(tolerant.matchRate * 100).toFixed(1)}%` : ""}
                  {mergedLength !== undefined ? `；接上后 ${mergedLength} 个` : ""}
                </span>
              </div>

              <section className="merge-choice-section">
                <span>{tolerant ? "问题位置采用哪边数据" : "冲突位置采用哪边数据"}</span>
                <div className="merge-choice-buttons">
                  <button
                    aria-pressed={allIssueCurrent}
                    className={allIssueCurrent ? "selected" : ""}
                    onClick={() => setTransferConnectDialog((current) => current ? {
                      ...current,
                      conflictChoice: "a",
                      issueChoices: current.result.tolerantAlignment?.issues.map(() => "a") ?? current.issueChoices,
                    } : current)}
                    type="button"
                  >
                    采用当前
                  </button>
                  <button
                    aria-pressed={allIssueIncoming}
                    className={allIssueIncoming ? "selected" : ""}
                    onClick={() => setTransferConnectDialog((current) => current ? {
                      ...current,
                      conflictChoice: "b",
                      issueChoices: current.result.tolerantAlignment?.issues.map(() => "b") ?? current.issueChoices,
                    } : current)}
                    type="button"
                  >
                    采用输入
                  </button>
                </div>
                <div className={`merge-conflict-list ${tolerant ? "merge-issue-list" : ""}`}>
                  {tolerant ? (
                    <>
                      {tolerant.issues.map((issue, index) => (
                        <div className="merge-issue-item" key={`${issue.kind}-${issue.indexA}-${issue.indexB}-${index}`}>
                          <strong>{formatMergeEditIssue(issue, "当前", "输入")}</strong>
                          <span>{formatMergeIssueContext(issue, "当前", numbers, "输入", incoming.numbers)}</span>
                          <div className="merge-issue-actions">
                            <button
                              aria-pressed={(transferConnectDialog.issueChoices[index] ?? transferConnectDialog.conflictChoice) === "a"}
                              className={(transferConnectDialog.issueChoices[index] ?? transferConnectDialog.conflictChoice) === "a" ? "selected" : ""}
                              onClick={() => setTransferConnectDialog((current) => current ? {
                                ...current,
                                issueChoices: current.issueChoices.map((choice, choiceIndex) => choiceIndex === index ? "a" : choice),
                              } : current)}
                              type="button"
                            >
                              采用当前
                            </button>
                            <button
                              aria-pressed={(transferConnectDialog.issueChoices[index] ?? transferConnectDialog.conflictChoice) === "b"}
                              className={(transferConnectDialog.issueChoices[index] ?? transferConnectDialog.conflictChoice) === "b" ? "selected" : ""}
                              onClick={() => setTransferConnectDialog((current) => current ? {
                                ...current,
                                issueChoices: current.issueChoices.map((choice, choiceIndex) => choiceIndex === index ? "b" : choice),
                              } : current)}
                              type="button"
                            >
                              采用输入
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    <>
                      {conflicts.slice(0, 6).map((conflict) => (
                        <span key={`${conflict.indexA}-${conflict.indexB}`}>
                          当前第 {conflict.indexA + 1} 个：{conflict.valueA}；输入第 {conflict.indexB + 1} 个：{conflict.valueB}
                        </span>
                      ))}
                      {conflicts.length > 6 ? <span>另有 {conflicts.length - 6} 个冲突未展开。</span> : null}
                    </>
                  )}
                </div>
              </section>

              <p className="merge-delete-warning">
                确认后只更新当前正在打的数据；如当前数据已保存，本次接上会成为未保存修改。
              </p>
            </div>
          </MessageDialog>
        );
      })() : null}

      {sharedLoginOpen ? (
        <MessageDialog
          title="登录"
          onClose={closeSharedLogin}
          actions={
            <>
              <button
                className="primary-action"
                disabled={sharedLoginPending || !draftSharedUsername.trim() || !draftSharedPassword}
                onClick={() => void connectSharedData()}
                type="button"
              >
                {sharedLoginPending ? "登录中" : "登录"}
              </button>
              {!sharedEmergency ? (
                <button disabled={sharedLoginPending || !draftSharedUsername.trim() || !draftSharedPassword} onClick={() => void connectEmergencyMode()} type="button">应急登录</button>
              ) : null}
              <button onClick={closeSharedLogin} type="button">取消</button>
            </>
          }
        >
          <div className="modal-stack">
            <label className="field-label">
              用户名
              <input
                autoComplete="username"
                onChange={(event) => setDraftSharedUsername(event.target.value)}
                readOnly={sharedLoginPending}
                value={draftSharedUsername}
              />
            </label>
            <label className="field-label">
              密码
              <input
                autoComplete="current-password"
                onChange={(event) => setDraftSharedPassword(event.target.value)}
                readOnly={sharedLoginPending}
                type="password"
                value={draftSharedPassword}
              />
            </label>
          </div>
        </MessageDialog>
      ) : null}

      {promptDialog ? (
        <MessageDialog
          title={promptDialog.title}
          onClose={() => setPromptDialog(null)}
          actions={
            <>
              <button
                className="primary-action"
                onClick={() => {
                  const action = promptDialog.onConfirm;
                  const value = promptValue;
                  setPromptDialog(null);
                  void action(value);
                }}
                type="button"
              >
                {promptDialog.confirmText ?? "确定"}
              </button>
              <button onClick={() => setPromptDialog(null)} type="button">取消</button>
            </>
          }
        >
          <label className="field-label">
            {promptDialog.message}
            <input value={promptValue} onChange={(event) => setPromptValue(event.target.value)} />
          </label>
        </MessageDialog>
      ) : null}
      {editDialogOpen ? (
        <MessageDialog
          title="编辑数据"
          onClose={() => setEditDialogOpen(false)}
          actions={
            <>
              <button
                className="primary-action"
                onClick={() => { void saveEditSession(); }}
                type="button"
              >
                确定
              </button>
              <button onClick={() => setEditDialogOpen(false)} type="button">取消</button>
            </>
          }
        >
          <label className="field-label">
            名称
            <input value={editName} onChange={(event) => setEditName(event.target.value)} />
          </label>
          <label className="field-label">
            ID（上传者）
            <input value={editUploader} onChange={(event) => setEditUploader(event.target.value)} />
          </label>
          <label className="field-label">
            数据时间
            <input type="datetime-local" value={editTime} onChange={(event) => setEditTime(event.target.value)} />
          </label>
          <label className="field-label">
            桌子
            <select value={editTableId} onChange={(event) => setEditTableId(event.target.value)}>
              <option value="">未归属</option>
              {tableSelectOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </select>
          </label>
        </MessageDialog>
      ) : null}
      {tableCalibrationOpen ? (
        <MessageDialog
          title="校准当前桌号"
          onClose={() => setTableCalibrationOpen(false)}
          actions={
            <>
              <button
                className="primary-action"
                onClick={() => void applyTableCalibration()}
                type="button"
              >
                应用
              </button>
              <button onClick={() => setTableCalibrationOpen(false)} type="button">取消</button>
            </>
          }
        >
          <div className="modal-stack">
            <div className="table-calibration-summary">
              <div><span>当前采用</span><strong>{currentTableUsageLabel}</strong><em>{formatHotTableMetric(hotTableSupport)}</em></div>
              <div><span>自动建议</span><strong>{autoTableSuggestionLabel}</strong><em>{formatHotTableMetric(autoHotTableSupport)}</em></div>
            </div>
            <label className="field-label">
              手工指定桌号
              <select value={tableCalibrationValue} onChange={(event) => setTableCalibrationValue(event.target.value)}>
                <option value="">未归属</option>
                {tableSelectOptions.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
            <p className="table-calibration-note">
              手工指定会覆盖自动建议。未保存当前局会先临时指定，保存时写入桌号；已保存数据会立即更新本地桌号。
            </p>
          </div>
        </MessageDialog>
      ) : null}
      <div className="key-pop-overlay" aria-hidden="true">
        {keyPops.map((pop, i) => (
          <span
            key={pop.id}
            className="key-pop"
            style={{ zIndex: i }}
            onAnimationEnd={() => setKeyPops(prev => prev.filter(p => p.id !== pop.id))}
          >{pop.value}</span>
        ))}
      </div>
    </main>
  );
}

interface SegmentedStatGroupProps {
  items: Array<{ label: string; value: number }>;
  max: number;
}

function SegmentedStatGroup({ items, max }: SegmentedStatGroupProps) {
  return (
    <div className="segmented-stat">
      <div className="segmented-labels" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((item) => (
          <span className="segmented-stat-item" key={item.label}>
            <b>{item.label}</b>
            <strong>{item.value}</strong>
          </span>
        ))}
      </div>
      <div className="segmented-bars" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map((item) => (
          <span className="segmented-bar-cell" key={item.label}>
            <em className="stat-bar" style={{ width: `${(item.value / max) * 100}%` }} />
          </span>
        ))}
      </div>
    </div>
  );
}

function SortMark({ active, direction }: { active: boolean; direction: SortDirection }) {
  return <span className={`sort-mark ${active ? "active" : ""}`}>{direction === "asc" ? "▲" : "▼"}</span>;
}

function OtherNumberCells({ item }: { item?: OtherNumberItem }) {
  if (!item) {
    return (
      <>
        <td />
        <td />
        <td />
      </>
    );
  }

  return (
    <>
      <td className={`other-number-cell ${item.number === 0 ? "zero" : ""} ${item.isAverage ? "average" : ""}`}>
        {item.isAverage ? "平均" : item.number}
      </td>
      <td>{formatStatNumber(item.distance, item.isAverage)}</td>
      <td>{formatStatNumber(item.frequency, item.isAverage)}</td>
    </>
  );
}

function formatStatNumber(value: number, isAverage?: boolean) {
  return isAverage ? value.toFixed(1) : Math.round(value);
}

function formatPercent(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

function formatSignedPercent(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatSp100(signals: number, denominatorSpins: number): string {
  if (denominatorSpins <= 0) return "0.00";
  return ((signals / denominatorSpins) * 100).toFixed(2);
}

function formatSessionMergeRelationship(result: NumberMergeV2Result): string {
  if (result.tolerantAlignment) {
    switch (result.tolerantAlignment.relationship) {
      case "identical": return "两条数据可容错视为相同";
      case "a-contains-b": return "A 可以容错包含 B";
      case "b-contains-a": return "B 可以容错包含 A";
      case "a-then-b": return "B 可以容错接在 A 后面";
      case "b-then-a": return "A 可以容错接在 B 后面";
    }
  }

  const relationship = result.relationship === "conflict"
    ? result.alignment?.relationship
    : result.relationship;

  switch (relationship) {
    case "identical": return result.relationship === "conflict" ? "两条数据几乎相同，但存在冲突" : "两条数据完全相同";
    case "a-contains-b": return result.relationship === "conflict" ? "A 基本包含 B，但存在冲突" : "A 完整包含 B";
    case "b-contains-a": return result.relationship === "conflict" ? "B 基本包含 A，但存在冲突" : "B 完整包含 A";
    case "a-then-b": return result.relationship === "conflict" ? "B 可以接在 A 后面，但存在冲突" : "B 可以接在 A 后面";
    case "b-then-a": return result.relationship === "conflict" ? "A 可以接在 B 后面，但存在冲突" : "A 可以接在 B 后面";
    default: return "无法确定合并关系";
  }
}

function formatMergeEditIssue(issue: NumberMergeEditIssue, labelA: string, labelB: string): string {
  if (issue.kind === "a-extra") {
    return `${labelA} 第 ${issue.indexA + 1} 个多出：${issue.valueA}`;
  }
  if (issue.kind === "b-extra") {
    return `${labelB} 第 ${issue.indexB + 1} 个多出：${issue.valueB}`;
  }
  return `${labelA} 第 ${issue.indexA + 1} 个：${issue.valueA}；${labelB} 第 ${issue.indexB + 1} 个：${issue.valueB}`;
}

function formatMergeIssueContext(
  issue: NumberMergeEditIssue,
  labelA: string,
  valuesA: readonly number[],
  labelB: string,
  valuesB: readonly number[],
): string {
  return `${labelA}附近：${formatNumberContext(valuesA, issue.indexA)}；${labelB}附近：${formatNumberContext(valuesB, issue.indexB)}`;
}

function formatNumberContext(values: readonly number[], index: number): string {
  if (values.length === 0) return "无";
  const clamped = Math.min(Math.max(index, 0), values.length - 1);
  const start = Math.max(0, clamped - 2);
  const end = Math.min(values.length, clamped + 3);
  const position = index >= values.length ? "末尾后" : `第 ${index + 1} 个`;
  const text = values.slice(start, end).map((value, offset) => {
    const actualIndex = start + offset;
    return actualIndex === clamped ? `[${value}]` : String(value);
  }).join(" ");
  return `${position}：${text}`;
}

function formatMergeIssueSummary(
  issues: readonly NumberMergeEditIssue[],
  labelA = "A",
  labelB = "B",
): string {
  const aExtra = issues.filter((issue) => issue.kind === "a-extra").length;
  const bExtra = issues.filter((issue) => issue.kind === "b-extra").length;
  const substitutions = issues.filter((issue) => issue.kind === "substitution").length;
  const parts = [
    aExtra > 0 ? `${labelA}多 ${aExtra}` : "",
    bExtra > 0 ? `${labelB}多 ${bExtra}` : "",
    substitutions > 0 ? `不同 ${substitutions}` : "",
  ].filter(Boolean);
  return `发现 ${issues.length} 个问题${parts.length > 0 ? `（${parts.join("，")}）` : ""}`;
}

interface MessageDialogProps {
  actions?: ReactNode;
  backdropClassName?: string;
  children: ReactNode;
  onClose: () => void;
  panelClassName?: string;
  title: string;
}

function MessageDialog({ actions, backdropClassName = "", children, onClose, panelClassName = "", title }: MessageDialogProps) {
  return (
    <div className={`modal-backdrop ${backdropClassName}`.trim()} role="dialog" aria-modal="true">
      <div className={`message-panel ${panelClassName}`.trim()}>
        <div className="modal-head">
          <strong>{title}</strong>
          <button className="close-button" onClick={onClose} type="button">X</button>
        </div>
        <div className="message-body">{children}</div>
        <div className="message-actions">
          {actions ?? <button className="primary-action" onClick={onClose} type="button">确定</button>}
        </div>
      </div>
    </div>
  );
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }
  return rows;
}

function formatTableShortName(label: string | undefined): string {
  if (!label) return "";
  const parts = label.split(" / ");
  return parts[parts.length - 1] || label;
}

function formatAutoTableShortName(tableIdOrLabel: string | undefined): string {
  if (!tableIdOrLabel) return "";
  const label = formatTableShortName(tableIdOrLabel);
  const autoIdMatch = label.match(/^auto_(\d+)$/i);
  if (autoIdMatch) return `自-${autoIdMatch[1].padStart(3, "0")}`;
  const shortMatch = label.match(/^自[-:：]?(\d+)$/);
  if (shortMatch) return `自-${shortMatch[1].padStart(3, "0")}`;
  const legacyMatch = label.match(/^自动画像(\d+)$/);
  if (legacyMatch) return `自-${legacyMatch[1].padStart(3, "0")}`;
  return label;
}

function formatSessionTableLabel(
  session: SavedSession,
  assignment: TableAssignment | undefined,
  manualLabelById: ReadonlyMap<string, string>,
  tableNameById: ReadonlyMap<string, string>,
): string {
  if (session.tableId) {
    return `★${formatTableShortName(manualLabelById.get(session.tableId)) || tableNameById.get(session.tableId) || "已归桌"}`;
  }
  if (assignment?.source === "auto" && assignment.effectiveTableId) {
    return formatAutoTableShortName(tableNameById.get(assignment.effectiveTableId))
      || formatAutoTableShortName(assignment.effectiveTableId);
  }
  return "";
}

function compareSessionsChronologically(left: SavedSession, right: SavedSession): number {
  const leftTime = getSessionDataTimeMs(left);
  const rightTime = getSessionDataTimeMs(right);
  const timeDiff = (Number.isFinite(leftTime) ? leftTime : 0) - (Number.isFinite(rightTime) ? rightTime : 0);
  if (timeDiff !== 0) return timeDiff;
  const leftIndex = left.importIndex ?? Number.MAX_SAFE_INTEGER;
  const rightIndex = right.importIndex ?? Number.MAX_SAFE_INTEGER;
  if (leftIndex !== rightIndex) return leftIndex - rightIndex;
  const nameDiff = left.name.localeCompare(right.name, "zh-Hans-CN");
  if (nameDiff !== 0) return nameDiff;
  return left.id.localeCompare(right.id);
}

function emptyHotRoi(): HotNumberRoi {
  return { signals: 0, bet: 0, win: 0, hits: 0, roi: 0 };
}

function emptyQuality124Roi(): Quality124Roi {
  return { signals: 0, bet: 0, win: 0, hits: 0, roi: 0 };
}

function addQuality124RoiTotals(target: Quality124Roi, value: Quality124Roi): void {
  target.signals += value.signals;
  target.bet += value.bet;
  target.win += value.win;
  target.hits += value.hits;
  target.roi = target.bet > 0 ? ((target.win - target.bet) / target.bet) * 100 : 0;
}

function makeQuality124BenchmarkRows(): Quality124BenchmarkRow[] {
  return QUALITY_124_TIER_ORDER.map((tier) => ({ tier, stats: emptyQuality124Roi() }));
}

function summarizeSelectedQuality124Rows(
  rows: readonly Quality124BenchmarkRow[],
  visibility: Readonly<Record<Quality124Tier, boolean>>,
): Quality124Roi {
  const summary = emptyQuality124Roi();
  for (const row of rows) {
    if (visibility[row.tier]) addQuality124RoiTotals(summary, row.stats);
  }
  return summary;
}

function calculateQuality124SavedBenchmark(
  savedSessions: readonly SavedSession[],
  currentSessionId: string | null,
  options: { maxSessions?: number; minSessionTime?: number } = {},
): Quality124SavedBenchmark {
  const sorted = savedSessions
    .filter((session) => session.id !== currentSessionId)
    .filter((session) => session.numbers.length > 0)
    .filter((session) => {
      if (typeof options.minSessionTime !== "number") return true;
      const time = getSessionDataTimeMs(session);
      return Number.isFinite(time) && time >= options.minSessionTime;
    })
    .sort(compareSessionsChronologically);
  const recentStart = typeof options.maxSessions === "number" ? Math.max(0, sorted.length - options.maxSessions) : 0;
  const rows = makeQuality124BenchmarkRows();
  const byTier = new Map(rows.map((row) => [row.tier, row.stats]));
  const total = emptyQuality124Roi();
  let bettingSpins = 0;

  for (let index = recentStart; index < sorted.length; index += 1) {
    const session = sorted[index];
    const analysis = analyzeQuality124(session.numbers, REPEAT_INITIAL_ROUNDS);
    addQuality124RoiTotals(total, analysis.totalRoi);
    for (const tier of QUALITY_124_TIER_ORDER) {
      const stats = byTier.get(tier);
      if (stats) addQuality124RoiTotals(stats, analysis.tierRois[tier]);
    }
    bettingSpins += Math.max(0, session.numbers.length - REPEAT_INITIAL_ROUNDS);
  }

  return {
    rows,
    total,
    sessionCount: sorted.length - recentStart,
    bettingSpins,
    calculatedAt: new Date().toISOString(),
  };
}

function makeChaseSixBenchmarkRows(): ChaseSixBenchmarkRow[] {
  return chaseSixBenchmarkRowIds.map(emptyChaseSixBenchmarkRow);
}

function addChaseSixBenchmarkRowTotals(target: ChaseSixBenchmarkRow, value: ChaseSixBenchmarkRow): void {
  target.signals += value.signals;
  target.bet += value.bet;
  target.win += value.win;
  target.hits += value.hits;
  target.roi = target.bet > 0 ? ((target.win - target.bet) / target.bet) * 100 : 0;
}

function calculateChaseSixSavedBenchmark(
  savedSessions: readonly SavedSession[],
  currentSessionId: string | null,
  options: { maxSessions?: number; minSessionTime?: number } = {},
): ChaseSixSavedBenchmark {
  const sorted = savedSessions
    .filter((session) => session.id !== currentSessionId)
    .filter((session) => session.numbers.length > 0)
    .filter((session) => {
      if (typeof options.minSessionTime !== "number") return true;
      const time = getSessionDataTimeMs(session);
      return Number.isFinite(time) && time >= options.minSessionTime;
    })
    .sort(compareSessionsChronologically);
  const recentStart = typeof options.maxSessions === "number" ? Math.max(0, sorted.length - options.maxSessions) : 0;
  const rows = makeChaseSixBenchmarkRows();
  const byId = new Map(rows.map((row) => [row.id, row]));
  let bettingSpins = 0;

  for (let index = recentStart; index < sorted.length; index += 1) {
    const session = sorted[index];
    const breakdown = analyzeChaseSixSignalBreakdown(session.numbers, 200, REPEAT_INITIAL_ROUNDS);
    for (const row of breakdown.rows) {
      const stats = byId.get(row.id);
      if (stats) addChaseSixBenchmarkRowTotals(stats, row);
    }
    bettingSpins += Math.max(0, session.numbers.length - REPEAT_INITIAL_ROUNDS);
  }

  return {
    rows,
    sessionCount: sorted.length - recentStart,
    bettingSpins,
    calculatedAt: new Date().toISOString(),
  };
}

function summarizeChaseSixRowsForFilter(
  rows: readonly ChaseSixBenchmarkRow[],
  filter: string,
): ChaseSixBenchmarkRow {
  if (filter === "全关") return emptyChaseSixBenchmarkRow("total");
  const id: ChaseSixBenchmarkRowId = filter === "波浪强" ? "waveStrong" : filter === "强" ? "strong" : "total";
  return rows.find((row) => row.id === id) ?? emptyChaseSixBenchmarkRow(id);
}

function isHotEnvironmentSampleVisible(
  numbers: readonly RouletteNumber[],
  sample: HotNumberEnvironmentSample,
  profiles: readonly TableProfile[],
  calibrationState: HotTableCalibrationState,
  forcedTableId: string | undefined,
  visibility: Readonly<Record<HotTableCalibrationAction, boolean>>,
): boolean {
  const prefix = numbers.slice(0, sample.position);
  const support = evaluateHotNumberTableSupport(prefix, sample.signal.number, profiles, forcedTableId);
  const calibration = evaluateHotTableCalibration(support, calibrationState);
  return visibility[calibration.action];
}

function summarizeVisibleHotEvents(
  numbers: readonly RouletteNumber[],
  events: readonly HotNumberSignalEvent[],
  profiles: readonly TableProfile[],
  calibrationState: HotTableCalibrationState,
  forcedTableId: string | undefined,
  visibility: Readonly<Record<HotTableCalibrationAction, boolean>>,
  roiStartIndex: number,
): HotNumberRoi {
  const stats = emptyHotRoi();
  for (const event of events) {
    if (event.position < roiStartIndex) continue;
    const prefix = numbers.slice(0, event.position);
    const support = evaluateHotNumberTableSupport(prefix, event.signal.number, profiles, forcedTableId);
    const calibration = evaluateHotTableCalibration(support, calibrationState);
    if (visibility[calibration.action]) addHotRoi(stats, event.hit);
  }
  return stats;
}

function emptyHotCalibrationBreakdown(): HotCalibrationBreakdownRow[] {
  return hotCalibrationActionOrder.map((action) => ({ action, stats: emptyHotRoi() }));
}

function addHotRoi(stats: HotNumberRoi, hit: boolean): void {
  stats.signals += 1;
  stats.bet += 1;
  if (hit) {
    stats.hits += 1;
    stats.win += 36;
  }
  stats.roi = stats.bet > 0 ? ((stats.win - stats.bet) / stats.bet) * 100 : 0;
}

function addHotRoiTotals(target: HotNumberRoi, value: HotNumberRoi): void {
  target.signals += value.signals;
  target.bet += value.bet;
  target.win += value.win;
  target.hits += value.hits;
  target.roi = target.bet > 0 ? ((target.win - target.bet) / target.bet) * 100 : 0;
}

function addHotCalibrationBreakdownTotals(target: HotCalibrationBreakdownRow[], value: readonly HotCalibrationBreakdownRow[]): void {
  const byAction = new Map(target.map((row) => [row.action, row.stats]));
  for (const row of value) {
    const stats = byAction.get(row.action);
    if (stats) addHotRoiTotals(stats, row.stats);
  }
}

function summarizeSelectedHotRows(
  rows: readonly HotCalibrationBreakdownRow[],
  visibility: Readonly<Record<HotTableCalibrationAction, boolean>>,
): HotNumberRoi {
  const summary = emptyHotRoi();
  for (const row of rows) {
    if (visibility[row.action]) addHotRoiTotals(summary, row.stats);
  }
  return summary;
}

function summarizeHotCalibrationEvents(
  session: SavedSession,
  numbers: readonly RouletteNumber[],
  events: readonly HotNumberSignalEvent[],
  priorAutoTableState: ReturnType<typeof buildAutoTableProfileState> | null,
  profiles: readonly TableProfile[],
  calibrationState: HotTableCalibrationState,
  forcedTableId: string | undefined,
  roiStartIndex: number,
): HotCalibrationBreakdownRow[] {
  const rows = emptyHotCalibrationBreakdown();
  const statsByAction = new Map(rows.map((row) => [row.action, row.stats]));

  for (const event of events) {
    if (event.position < roiStartIndex) continue;
    const prefix = numbers.slice(0, event.position);
    const prefixAssignment = forcedTableId || !priorAutoTableState
      ? null
      : assignSessionToAutoTableProfileState({ ...session, numbers: prefix }, priorAutoTableState);
    const effectiveTableId = forcedTableId ?? prefixAssignment?.effectiveTableId;
    const support = evaluateHotNumberTableSupport(prefix, event.signal.number, profiles, effectiveTableId);
    const calibration = evaluateHotTableCalibration(support, calibrationState);
    const stats = statsByAction.get(calibration.action);
    if (stats) addHotRoi(stats, event.hit);
  }

  return rows;
}

function calculateHotSavedBenchmark(
  savedSessions: readonly SavedSession[],
  casinoTables: readonly CasinoTable[],
  currentSessionId: string | null,
  options: { maxSessions?: number; minSessionTime?: number; requirePaperHitAfterRoiStart?: boolean } = {},
): HotRecent10Benchmark {
  const sorted = savedSessions
    .filter((session) => session.id !== currentSessionId)
    .filter((session) => session.numbers.length > 0)
    .filter((session) => {
      if (typeof options.minSessionTime !== "number") return true;
      const time = getSessionDataTimeMs(session);
      return Number.isFinite(time) && time >= options.minSessionTime;
    })
    .sort(compareSessionsChronologically);
  const recentStart = typeof options.maxSessions === "number" ? Math.max(0, sorted.length - options.maxSessions) : 0;
  const rows = emptyHotCalibrationBreakdown();
  let bettingSpins = 0;

  for (let index = recentStart; index < sorted.length; index += 1) {
    const session = sorted[index];
    const priorSessions = sorted.slice(0, index);
    const priorAutoTableState = buildAutoTableProfileState(priorSessions, casinoTables);
    const profiles = buildTableProfiles(priorAutoTableState.profileSessions, priorAutoTableState.tables);
    const calibrationSessions = priorSessions.map((prior) => ({
      id: prior.id,
      name: prior.name,
      numbers: prior.numbers,
      updatedTms: prior.updatedTms,
      dataTms: getSessionDataTms(prior),
      importIndex: prior.importIndex,
      tableId: priorAutoTableState.assignmentsById.get(prior.id)?.effectiveTableId ?? prior.tableId,
    }));
    const calibrationState = buildHotTableCalibrationState(
      calibrationSessions,
      priorAutoTableState.tables,
      { requirePaperHitAfterRoiStart: options.requirePaperHitAfterRoiStart ?? false },
    );
    const forcedTableId = session.tableId;
    const hot = analyzeHotNumbers(session.numbers, REPEAT_INITIAL_ROUNDS, {
      requirePaperHitAfterRoiStart: options.requirePaperHitAfterRoiStart ?? false,
    });
    const breakdown = summarizeHotCalibrationEvents(
      session,
      session.numbers,
      hot.events,
      priorAutoTableState,
      profiles,
      calibrationState,
      forcedTableId,
      REPEAT_INITIAL_ROUNDS,
    );
    addHotCalibrationBreakdownTotals(rows, breakdown);
    bettingSpins += Math.max(0, session.numbers.length - REPEAT_INITIAL_ROUNDS);
  }

  return {
    rows,
    sessionCount: sorted.length - recentStart,
    bettingSpins,
    calculatedAt: new Date().toISOString(),
    requirePaperHitAfterRoiStart: options.requirePaperHitAfterRoiStart ?? false,
  };
}

function formatHotTableBadge(calibration: HotTableCalibrationDecision): string {
  return hotTableCalibrationActionLabel(calibration.action);
}

function formatHotTableSupportLevel(support: HotTableSupport): string {
  if (support.level === "strong") return "强";
  if (support.level === "support") return "支持";
  if (support.level === "watch") return "观察";
  if (support.level === "conflict") return "冲突";
  if (support.level === "unknown") return "未知";
  return "";
}

function formatHotTableName(support: HotTableSupport): string {
  return formatAutoTableShortName(support.profile?.tableName) || "未识别";
}

function formatHotTableMetric(support: HotTableSupport): string {
  if (support.rank !== null) return `R${support.rank} / z${support.z.toFixed(1)}`;
  if (support.match.profile) return `相似度 ${support.match.similarity.toFixed(2)}`;
  return "-";
}

function formatHotTableCalibrationMetric(
  calibration: HotTableCalibrationDecision,
  support: HotTableSupport,
): string {
  if (calibration.stats) {
    return `${calibration.stats.signals}信号 / ${calibration.stats.roi >= 0 ? "+" : ""}${calibration.stats.roi.toFixed(1)}%`;
  }
  return formatHotTableMetric(support);
}

function formatHotTableCalibrationSource(calibration: HotTableCalibrationDecision): string {
  if (calibration.scope === "table") return "同桌画像";
  if (calibration.scope === "venue") return "同场地";
  return "原始热门";
}

function formatHotTableCalibrationSample(calibration: HotTableCalibrationDecision): string {
  if (calibration.sample === "tier") return "同特征档";
  if (calibration.sample === "overall") return "整体样本";
  return "样本不足";
}

function formatHotTableCalibrationBucket(calibration: HotTableCalibrationDecision): string {
  return calibration.bucket?.label ?? "-";
}

function formatHotTableCalibrationStats(calibration: HotTableCalibrationDecision): string {
  const stats = calibration.stats;
  if (!stats) return "-";
  return `${stats.signals}信号 / 命中${stats.hits}`;
}

function formatHotTableCalibrationActionNote(calibration: HotTableCalibrationDecision): string {
  if (calibration.action === "enhance") return "首页增强显示";
  if (calibration.action === "observe") return "首页观察显示";
  if (calibration.action === "hint") return "默认仅详情提示";
  if (calibration.action === "block") return "默认屏蔽";
  return "沿用原始热门";
}

function formatTableMatchLevel(level: HotTableSupport["match"]["level"]): string {
  if (level === "confirmed") return "强";
  if (level === "probable") return "中";
  if (level === "weak") return "弱";
  return "无";
}

function formatTableMatchMetric(match: TableMatch): string {
  if (!match.profile) return "-";
  return `相似度 ${match.similarity.toFixed(2)} / gap ${match.gap.toFixed(2)}`;
}

function hotTableSignalClass(calibration: HotTableCalibrationDecision): string {
  if (calibration.action === "enhance") return "repeat-hot-table-strong";
  if (calibration.action === "observe") return "repeat-hot-table-support";
  if (calibration.action === "block") return "repeat-hot-table-conflict";
  return "";
}

function hotTableBadgeClass(calibration: HotTableCalibrationDecision): string {
  return `hot-table-badge-${calibration.action}`;
}

function shouldShowHotTableSignal(
  calibration: HotTableCalibrationDecision,
  visibility: Readonly<Record<HotTableCalibrationAction, boolean>>,
): boolean {
  return visibility[calibration.action] ?? true;
}

function sessionTableSortKey(session: SavedSession, assignments: ReadonlyMap<string, TableAssignment>): string {
  const assignment = assignments.get(session.id);
  const sourcePrefix = assignment?.source === "manual" ? "0" : assignment?.source === "auto" ? "1" : "2";
  return `${sourcePrefix}:${assignment?.effectiveTableId ?? session.tableId ?? ""}`;
}

function sortSessions(
  sessions: SavedSession[],
  field: DataSortField,
  direction: SortDirection,
  assignments: ReadonlyMap<string, TableAssignment> = new Map<string, TableAssignment>(),
): SavedSession[] {
  const multiplier = direction === "asc" ? 1 : -1;
  return [...sessions].sort((left, right) => {
    let result = 0;
    if (field === "count") {
      result = left.numbers.length - right.numbers.length;
    } else if (field === "time") {
      result = getSessionDataTimeMs(left) - getSessionDataTimeMs(right);
    } else if (field === "sharedUploader") {
      result = (left.sharedUploader ?? "").localeCompare(right.sharedUploader ?? "");
    } else if (field === "table") {
      result = sessionTableSortKey(left, assignments).localeCompare(sessionTableSortKey(right, assignments));
    } else {
      result = left.name.localeCompare(right.name, "zh-Hans-CN");
    }
    return result * multiplier;
  });
}

function makeUniqueSessionName(baseName: string, sessions: SavedSession[]): string {
  const names = new Set(sessions.map((session) => session.name));
  if (!names.has(baseName)) return baseName;

  let index = 2;
  let next = `${baseName} (${index})`;
  while (names.has(next)) {
    index += 1;
    next = `${baseName} (${index})`;
  }
  return next;
}

function formatSharedError(error: unknown): string {
  if (error instanceof SharedRequestError && error.kind === "timeout") return "共享库响应超时，请重试。";
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("Invalid shared access code")) return "访问密码不正确。";
  if (message.includes("Invalid shared user")) return "用户名或密码不正确。";
  if (message.includes("Delete permission denied")) return "当前用户没有删除权限。";
  if (message.includes("Failed to fetch")) return "无法连接共享库，请检查网络或 Supabase 配置。";
  if (message.includes("Could not find the function")) return "共享库尚未初始化，请先在 Supabase 执行建表 SQL。";
  return message || "共享数据操作失败。";
}

function formatSharedLoginFailure(error: unknown): string {
  let detail = "未知错误";
  let message = "登录服务请求失败，请稍后重试。";
  if (error instanceof SharedRequestError) {
    if (error.kind === "network") {
      message = "此设备无法连接共享库，请尝试切换 Wi-Fi 或移动数据。";
      detail = "网络请求失败";
    } else if (error.kind === "timeout") {
      message = "共享库响应超时，请稍后重试。";
      detail = "请求超时";
    } else if (error.kind === "http") {
      detail = `HTTP ${error.status}`;
      if (error.status === 540) message = "共享库项目已暂停，请联系管理员恢复。";
      else if (error.status === 429) message = "共享库请求过于频繁，请稍后重试。";
      else if (error.status === 401 || error.status === 403) message = "共享库拒绝了请求，请联系管理员检查配置。";
      else if (isSharedServiceUnavailable(error)) message = "共享库服务暂时不可用，请稍后重试。";
    } else {
      detail = "响应格式异常";
    }
  }
  return `${message}\n诊断：${detail} · ${new Date().toISOString()}`;
}

function sortRefineRows(
  rows: ReturnType<typeof calculateColRowCompare>,
  field: RefineSortField,
  direction: SortDirection,
) {
  const multiplier = direction === "asc" ? 1 : -1;
  return [...rows].sort((left, right) => {
    let result = 0;
    if (field === "succeeded") {
      result = left.succeeded - right.succeeded;
    } else if (field === "failureRate") {
      result = left.failureRate - right.failureRate;
    } else {
      result = left.key - right.key;
    }
    return result * multiplier;
  });
}

function buildColRowCompareRows(
  rawDistances: readonly number[][],
  scopeValue: number,
  roundStart: number,
  roundBet: number,
  sortField: RefineSortField,
  sortDirection: SortDirection,
) {
  const scope = scopeValue < 0 ? Number.POSITIVE_INFINITY : scopeValue;
  const rows = calculateColRowCompare(rawDistances, scope, roundStart, roundBet);
  return sortRefineRows(rows, sortField, sortDirection);
}

function makeLocalDateTms(year: number, month: number, day: number, hour = 0, minute = 0): number | null {
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    date.getFullYear() !== year
    || date.getMonth() !== month - 1
    || date.getDate() !== day
    || date.getHours() !== hour
    || date.getMinutes() !== minute
  ) {
    return null;
  }
  return date.getTime();
}

function inferSessionDataTmsFromName(name: string): number | null {
  const match = name.match(/(?:^|[^\d])(\d{4})(\d{2})(\d{2})[-_ ]?(\d{2})(\d{2})(?:[^\d]|$)/u);
  if (!match) return null;
  return makeLocalDateTms(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
  );
}

function parseLooseDateTimeToTms(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : value;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const compact = trimmed.match(/^(\d{4})(\d{2})(\d{2})[-_ ]?(\d{2})(\d{2})$/u);
  if (compact) {
    return makeLocalDateTms(
      Number(compact[1]),
      Number(compact[2]),
      Number(compact[3]),
      Number(compact[4]),
      Number(compact[5]),
    );
  }
  if (/^\d+$/u.test(trimmed)) return parseLooseDateTimeToTms(Number(trimmed));

  const normalized = trimmed
    .replace(/^(\d{4})[.](\d{1,2})[.](\d{1,2})/u, (_all, year, month, day) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`)
    .replace(/^(\d{4})-(\d{1,2})-(\d{1,2})/u, (_all, year, month, day) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`)
    .replace(" ", "T");
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

function getImportedDataTms(item: unknown): number | undefined {
  if (typeof item !== "object" || item === null) return undefined;
  const record = item as Record<string, unknown>;
  const inferredFromName = typeof record.Name === "string"
    ? inferSessionDataTmsFromName(record.Name)
    : typeof record.name === "string"
      ? inferSessionDataTmsFromName(record.name)
      : null;
  return parseLooseDateTimeToTms(record.DataTms)
    ?? parseLooseDateTimeToTms(record.dataTms)
    ?? parseLooseDateTimeToTms(record.DataTime)
    ?? parseLooseDateTimeToTms(record.dataTime)
    ?? inferredFromName
    ?? undefined;
}

function getEditableSessionDataTms(session: SavedSession): number {
  return getSessionDataTms(session);
}

function getSessionDataTimeMs(session: SavedSession): number {
  return getSessionDataTms(session);
}

function validateSessionName(name: string, sessions: SavedSession[], currentId?: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "名称不能为空";

  const logicalLength = Array.from(trimmed).reduce(
    (length, char) => length + (char.charCodeAt(0) > 255 ? 2 : 1),
    0,
  );
  if (logicalLength > 24) return "名称不能超过24个字符（1个中文占2个字符）";

  if (!/^[\w\-\u0100-\uffff]+$/u.test(trimmed)) {
    return "名称中有非法字符（名称只能包含英文字母、数字、减号、下划线、中文）";
  }

  const duplicated = sessions.some(
    (session) => session.id !== currentId && session.name.toLowerCase() === trimmed.toLowerCase(),
  );
  return duplicated ? "该名称已经存在，请重新输入" : null;
}

function parseSessionImport(text: string, existingSessions: SavedSession[]): { imported: SavedSession[]; skipped: number } {
  const raw = JSON.parse(text) as unknown;
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("数据格式不正确，请检查。");
  }

  const names = new Set(existingSessions.map((session) => session.name.toLowerCase()));
  const incomingNames = new Set<string>();
  const imported: SavedSession[] = [];
  let skipped = 0;

  for (let index = 0; index < raw.length; index += 1) {
    const item = raw[index];
    if (!isImportItem(item)) throw new Error("数据格式不正确，请检查。");

    const name = item.Name.trim();
    const nameError = validateSessionName(name, existingSessions);
    if (nameError && nameError !== "该名称已经存在，请重新输入") {
      throw new Error(nameError);
    }

    const normalizedName = name.toLowerCase();
    if (names.has(normalizedName) || incomingNames.has(normalizedName)) {
      skipped += 1;
      continue;
    }
    incomingNames.add(normalizedName);

    const parsed = parseNumbersText(item.Numbers);
    if (parsed.invalidTokens.length > 0 || parsed.numbers.length === 0) {
      throw new Error("号码数据有问题，请检查。");
    }

    const time = parseLooseDateTimeToTms((item as { updatedTms?: unknown }).updatedTms)
      ?? parseLooseDateTimeToTms(item.tms)
      ?? parseLooseDateTimeToTms((item as { updatedAt?: unknown }).updatedAt)
      ?? parseLooseDateTimeToTms((item as { SaveTime?: unknown }).SaveTime)
      ?? Date.now() + index;
    const importIdx = typeof (item as { ImportIndex?: number }).ImportIndex === "number"
      ? (item as { ImportIndex?: number }).ImportIndex : index;
    const sharedUploader = typeof (item as { SharedUploader?: string }).SharedUploader === "string"
      ? (item as { SharedUploader?: string }).SharedUploader
      : typeof (item as { SharedId?: string }).SharedId === "string"
      ? (item as { SharedId?: string }).SharedId
      : "";
    const rawTableId = (item as { TableId?: unknown; tableId?: unknown }).TableId
      ?? (item as { TableId?: unknown; tableId?: unknown }).tableId;
    const tableId = typeof rawTableId === "string"
      ? sanitizeManualTableId(rawTableId)
      : undefined;
    imported.push({
      id: crypto.randomUUID?.() ?? `${Date.now()}-${index}`,
      name,
      numbers: parsed.numbers,
      updatedTms: time,
      dataTms: getImportedDataTms(item),
      importIndex: importIdx,
      sharedUploader,
      tableId,
    });
  }

  return { imported, skipped };
}

function isImportItem(item: unknown): item is { Name: string; Numbers: string; tms?: number } {
  return (
    typeof item === "object" &&
    item !== null &&
    "Name" in item &&
    "Numbers" in item &&
    typeof (item as { Name?: unknown }).Name === "string" &&
    typeof (item as { Numbers?: unknown }).Numbers === "string"
  );
}

function formatSessionTime(value: string | number): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (item: number) => item.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
}

/** Convert milliseconds to datetime-local input format (YYYY-MM-DDTHH:MM). */
function tmsToDatetimeLocal(tms: number): string {
  const date = new Date(tms);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface NumberButtonProps {
  className?: string;
  value: RouletteNumber;
  onClick: (value: RouletteNumber) => void;
}

function NumberButton({ className = "", value, onClick }: NumberButtonProps) {
  return (
    <button
      className={`number-key number-${getNumberColor(value)} ${className}`}
      onClick={() => onClick(value)}
      type="button"
    >
      {value}
    </button>
  );
}

function ColRowDetailView({ items }: { items: readonly ColRowWave[] }) {
  return (
    <div className="colrow-detail">
      {items.map((item) => (
        <div className="colrow-detail-row" key={item.key}>
          <strong>{item.label}</strong>
          <p>
            <span className={`colrow-current ${item.current === 0 ? "zero" : ""}`}>{item.current}</span>
            {item.distances.length > 0 ? `, ${item.distances.join(", ")}` : <span className="muted-text">暂无距离数据</span>}
          </p>
        </div>
      ))}
    </div>
  );
}

function ColRowChartView({ items, scope }: { items: readonly ColRowWave[]; scope: number }) {
  const orderedItems = [0, 4, 1, 5, 2, 6, 3, 7]
    .map((key) => items.find((item) => item.key === key))
    .filter((item): item is ColRowWave => Boolean(item));
  const rows = chunk(orderedItems, 2);

  return (
    <div className="colrow-chart-grid">
      {rows.map((row, rowIndex) => (
        <div className="colrow-chart-row" key={rowIndex}>
          {row.map((item) => (
            <section className="colrow-chart-cell" key={item.key}>
              <strong>{item.label}</strong>
              <ColRowMiniChart item={item} scope={scope} />
            </section>
          ))}
        </div>
      ))}
    </div>
  );
}

function ColRowMiniChart({ item, scope }: { item: ColRowWave; scope: number }) {
  const isAggregate = item.key === 3 || item.key === 7;
  const base = Math.max(1, Math.max(1, scope) * (isAggregate ? 0.5 : 0.5 / 3));
  const chart = { x: 10, y: 2, width: 360, height: 216 };
  const step = chart.width / (colRowSummaryHeaders.length + 1);

  return (
    <svg className="colrow-chart-svg" viewBox="0 0 380 270" role="img" aria-label={`${item.label}统计图`}>
      <rect x={chart.x} y={chart.y} width={chart.width} height={chart.height} fill="#fff" stroke="#7f7f7f" strokeWidth="1" />
      {[0, 1, 2, 3, 4, 5].map((line) => {
        const y = chart.y + (chart.height / 5) * line;
        return (
          <line
            key={line}
            x1={chart.x}
            x2={chart.x + chart.width}
            y1={y}
            y2={y}
            stroke={line === 0 || line === 5 ? "#1f1f1f" : "#9f9f9f"}
            strokeWidth="1"
          />
        );
      })}
      {item.summary.map((value, index) => {
        const x = chart.x + step * (index + 1);
        const rawHeight = (value / base) * chart.height;
        const isOverflow = rawHeight > chart.height;
        const height = Math.max(1, Math.min(chart.height, rawHeight));
        const width = isOverflow ? 20 * (rawHeight / chart.height) : 20;
        return (
          <rect
            fill={isOverflow ? "#cfa999" : isAggregate ? "#ff9977" : "#a9cf99"}
            height={height}
            key={colRowSummaryHeaders[index]}
            rx="1.5"
            width={width}
            x={x - width / 2}
            y={chart.y + chart.height - height}
          />
        );
      })}
      {colRowSummaryHeaders.map((header, index) => {
        const x = chart.x + step * (index + 1);
        return (
          <text
            fill="#20241f"
            fontFamily="var(--ui-font-family)"
            fontSize="31"
            key={header}
            textAnchor="middle"
            x={x}
            y={chart.y + chart.height + 38}
          >
            {header}
          </text>
        );
      })}
    </svg>
  );
}

interface ColRowSummaryViewProps {
  items: readonly ColRowWave[];
  results: readonly ColRowExploreResult[];
  selectedRounds: readonly number[];
  selectedRows: readonly number[];
  toggleRound: (round: number) => void;
  toggleRow: (index: number) => void;
}

function ColRowSummaryView({
  items,
  results,
  selectedRounds,
  selectedRows,
  toggleRound,
  toggleRow,
}: ColRowSummaryViewProps) {
  const selectableItems = items.filter((item) => item.key !== 3 && item.key !== 7);
  return (
    <div className="colrow-summary-stack">
      <table className="colrow-summary-table">
        <thead>
          <tr>
            <th aria-label="行组" />
            {colRowSummaryHeaders.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.key}>
              <th>{item.label}</th>
              {item.summary.map((value, index) => (
                <td key={colRowSummaryHeaders[index]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <section className="colrow-explore" aria-label="行组探索">
        <div className="colrow-explore-panel colrow-explore-rows">
          <header>行组</header>
          <div>
            {selectableItems.map((item) => (
              <button
                className={selectedRows.includes(item.key) ? "selected" : ""}
                key={item.key}
                onClick={() => toggleRow(item.key)}
                type="button"
              >
                <span className="checkmark" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="colrow-explore-panel colrow-explore-rounds">
          <header>轮次</header>
          <div>
            {colRowExploreRoundOptions.map((round) => (
              <button
                className={selectedRounds.includes(round) ? "selected" : ""}
                key={round}
                onClick={() => toggleRound(round)}
                type="button"
              >
                <span className="checkmark" />
                <span>{round}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="colrow-explore-panel colrow-explore-results">
          <header>筹码10元输赢</header>
          <div>
            {results.length > 0 ? (
              results.map((result) => (
                <p className={result.value > 0 ? "win" : result.value < 0 ? "lose" : "draw"} key={result.key}>
                  <span>{result.label}</span>
                  <strong>{result.value}元</strong>
                </p>
              ))
            ) : (
              <p className="muted-text">请选择行组和轮次</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

interface FrequencyOverviewChartProps {
  frequencyScopes: readonly FrequencyScope[];
  frequencyStats: FrequencyStats;
  onSelect: (key: number) => void;
  scopeIndex: number;
}

interface DistanceChartProps {
  detail: 1 | 8;
  distances: readonly number[][];
  onSelect?: (key: number) => void;
  selectedKey: number;
}

function DistanceOverviewChart({
  distances,
  onSelect,
}: {
  distances: readonly number[][];
  onSelect: (key: number) => void;
}) {
  return (
    <div className="distance-overview">
      {Array.from({ length: 8 }, (_, key) => (
        <button className="distance-overview-item" key={key} onClick={() => onSelect(key)} type="button">
          <DistanceChart detail={8} distances={distances} selectedKey={key} />
        </button>
      ))}
    </div>
  );
}

function DistanceSingleChart({
  distances,
  selectedKey,
}: {
  distances: readonly number[][];
  selectedKey: number;
}) {
  return (
    <div className="distance-detail-panel">
      <DistanceChart detail={1} distances={distances} selectedKey={selectedKey} />
    </div>
  );
}

function DistanceChart({ detail, distances, selectedKey }: DistanceChartProps) {
  const width = 1080;
  const height = detail === 1 ? 1000 : 190;
  const x0 = detail !== 8 ? 60 : 0;
  const rectX = detail === 1 ? 30 : 10;
  const rectY = detail === 1 ? 50 : 15;
  const rectW = width - rectX * 2 - x0;
  const rectH = height - rectY * 2;
  const maxPoints = selectedKey % 4 === 3 ? 216 : 72;
  const values = distances[selectedKey] ?? [];
  const startIndex = Math.max(0, values.length - maxPoints);
  const points = values.slice(startIndex).map((distance, index) => {
    const displayed = Math.min(Math.max(distance - 1, 0), 15);
    const x = x0 + rectX + (index * rectW) / (maxPoints - 1);
    const y = height - rectY - (displayed * rectH) / 15;
    return { x, y };
  });
  const seriesColor = selectedKey % 4 === 3 ? "#ee9274" : "#a9cf99";
  const seriesPoints = points.map((point) => `${point.x},${point.y}`).join(" ");
  const label = colRowLongLabels[selectedKey] ?? "";
  const labelX = detail === 8 ? 30 : x0 + rectX + (detail === 1 ? 30 : 20);
  const labelY = detail === 8 ? 70 : rectY + (detail === 1 ? 43 : 30) + rectH / 15;

  return (
    <svg
      className={`distance-svg distance-svg-${detail}`}
      role="img"
      aria-label={`${label}距离统计图`}
      viewBox={`0 0 ${width} ${height}`}
    >
      <g className="distance-grid">
        <line x1={x0 + rectX} x2={x0 + rectX} y1={rectY} y2={height - rectY} />
        <line x1={x0 + rectX + rectW} x2={x0 + rectX + rectW} y1={rectY} y2={height - rectY} />
        {Array.from({ length: 16 }, (_, index) => {
          const y = rectY + (index * rectH) / 15;
          const shouldDraw = detail !== 8 || index % 5 === 0;
          if (!shouldDraw) return null;
          const labelValue = 15 - index;
          return (
            <g key={index}>
              <line className={index % 5 === 0 ? "major" : ""} x1={x0 + rectX} x2={x0 + rectX + rectW} y1={y} y2={y} />
              {detail !== 8 && (detail === 1 || index % 5 === 0) ? (
                <text className="distance-axis-label" x={rectX} y={y - 6}>
                  {labelValue}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
      {seriesPoints ? (
        <polyline className="distance-series" fill="none" points={seriesPoints} stroke={seriesColor} />
      ) : null}
      {selectedKey % 4 !== 3
        ? points.map((point, index) => (
            <g className="distance-marker" key={index} stroke={seriesColor}>
              <line x1={point.x - 5} x2={point.x + 5} y1={point.y - 5} y2={point.y + 5} />
              <line x1={point.x - 5} x2={point.x + 5} y1={point.y + 5} y2={point.y - 5} />
            </g>
          ))
        : null}
      <text className="distance-band-label" x={labelX} y={labelY}>
        {label}
      </text>
    </svg>
  );
}

function getFrequencyComparisonScopeIndex(scopeIndex: number, frequencyScopes: readonly FrequencyScope[]) {
  const comparisonIndex = scopeIndex + 2;
  return comparisonIndex < frequencyScopes.length ? comparisonIndex : -1;
}

function formatFrequencySignedValue(value: number | null) {
  return value === null ? "-" : `${value >= 0 ? "+" : ""}${value.toFixed(1)}`;
}

function getFrequencyCurrentLabelData(
  frequencyStats: FrequencyStats,
  bandIndex: number,
  scopeIndex: number,
  frequencyScopes: readonly FrequencyScope[],
) {
  const zScore = latestSeriesNumber(frequencyStats.zScores[bandIndex]?.[scopeIndex]);
  if (zScore === null) return null;
  const longScopeIndex = getFrequencyComparisonScopeIndex(scopeIndex, frequencyScopes);
  if (longScopeIndex < 0) {
    return { comparisonScope: null, delta: null, zScore };
  }
  const longZScore = latestSeriesNumber(frequencyStats.zScores[bandIndex]?.[longScopeIndex]);
  const delta = longZScore === null ? null : zScore - longZScore;
  return { comparisonScope: frequencyScopes[longScopeIndex] ?? null, delta, zScore };
}

function frequencyValueClass(value: number | null) {
  if (value === null) return "neutral";
  if (value > 0.05) return "positive";
  if (value < -0.05) return "negative";
  return "neutral";
}

function FrequencyCurrentLabel({
  comparisonScope,
  delta,
  x,
  y,
  zScore,
}: {
  comparisonScope: FrequencyScope | null;
  delta: number | null;
  x: number;
  y: number;
  zScore: number;
}) {
  return (
    <text className="frequency-current-label" textAnchor="end" x={x} y={y}>
      <tspan className="frequency-current-title frequency-current-title-z">z</tspan>
      <tspan className={`frequency-current-value frequency-current-value-z ${frequencyValueClass(zScore)}`}>
        {formatFrequencySignedValue(zScore)}
      </tspan>
      {comparisonScope !== null ? (
        <>
          <tspan dx="12" className="frequency-current-title frequency-current-title-delta">{`Δ${comparisonScope}`}</tspan>
          <tspan className={`frequency-current-value frequency-current-value-delta ${frequencyValueClass(delta)}`}>
            {formatFrequencySignedValue(delta)}
          </tspan>
        </>
      ) : null}
    </text>
  );
}

function getFrequencyLineColor(colorMode: "aggregate" | "signed", value: number) {
  if (colorMode === "aggregate") {
    return "#747474";
  }
  if (value >= 0) {
    return "#9f827b";
  }
  return "#80947b";
}

function FrequencyOverviewChart({ frequencyScopes, frequencyStats, onSelect, scopeIndex }: FrequencyOverviewChartProps) {
  const chart = {
    height: 1900,
    maxPoints: 180,
    width: 935,
    x0: 18,
    x1: 917,
    y0: 20,
  };
  const height100 = chart.height / 20;
  const height50 = height100 / 2;
  const bases = Array.from({ length: 8 }, (_, index) => chart.y0 + height100 * (2 * index + 1));
  const seriesLength = frequencyStats.frequencies[0]?.[scopeIndex]?.length ?? 0;
  const startIndex = Math.max(0, seriesLength - chart.maxPoints);

  return (
    <svg className="frequency-svg frequency-overview-svg" viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label="频率统计图">
      <FrequencyGrid
        horizontalCount={31}
        verticalCount={10}
        x0={chart.x0}
        x1={chart.x1}
        y0={chart.y0}
        y1={chart.y0 + height50 * 31}
      />
      {frequencyStats.frequencies.map((item, bandIndex) => {
        const isAggregate = bandIndex === 3 || bandIndex === 7;
        const base = bases[bandIndex];
        const values = item[scopeIndex] ?? [];
        const labelData = getFrequencyCurrentLabelData(frequencyStats, bandIndex, scopeIndex, frequencyScopes);
        return (
          <g key={bandIndex}>
            <FrequencySeries
              base={base}
              colorMode={isAggregate ? "aggregate" : "signed"}
              height100={height100}
              maxPoints={chart.maxPoints}
              startIndex={startIndex}
              values={values}
              zValues={frequencyStats.zScores[bandIndex]?.[scopeIndex]}
            />
            <text className="frequency-band-label" x="25" y={base - height50 - 5}>
              {frequencyBandLabels[bandIndex]}
            </text>
            {labelData !== null && values.length > 0 ? (
              <FrequencyCurrentLabel
                comparisonScope={labelData.comparisonScope}
                delta={labelData.delta}
                x={chart.x1 - 8}
                y={base - height50 - 5}
                zScore={labelData.zScore}
              />
            ) : null}
            {!isAggregate ? (
              <rect
                aria-label={`${frequencyBandLabels[bandIndex]}明细`}
                className="frequency-hit-area"
                height={height100 * 2}
                onClick={() => onSelect(bandIndex)}
                role="button"
                tabIndex={0}
                width={chart.width}
                x="0"
                y={base - height100}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

interface FrequencyDetailChartProps {
  frequencyScopes: readonly FrequencyScope[];
  frequencyStats: FrequencyStats;
  onBack: () => void;
  selectedKey: number;
}

function FrequencyDetailChart({ frequencyScopes, frequencyStats, onBack, selectedKey }: FrequencyDetailChartProps) {
  const chart = {
    height: 1840,
    maxPoints: 180,
    width: 935,
    x0: 18,
    x1: 917,
    y0: 8,
  };
  const height100 = chart.height / (frequencyScopes.length * 2 + 4);
  const height50 = height100 / 2;
  const bases = frequencyScopes.map((_, index) => chart.y0 + height100 * (2 * index + 1));

  return (
    <svg
      aria-label={`${frequencyBandLabels[selectedKey]}各区间频率图`}
      className="frequency-svg frequency-detail-svg"
      onClick={onBack}
      role="img"
      viewBox={`0 0 ${chart.width} ${chart.height}`}
    >
      <FrequencyGrid
        horizontalCount={4 * frequencyScopes.length}
        verticalCount={10}
        x0={chart.x0}
        x1={chart.x1}
        y0={chart.y0}
        y1={chart.y0 + height50 * 4 * frequencyScopes.length}
      />
      {frequencyScopes.map((scope, scopeIndex) => {
        const values = frequencyStats.frequencies[selectedKey]?.[scopeIndex] ?? [];
        const zValues = frequencyStats.zScores[selectedKey]?.[scopeIndex] ?? [];
        const zScore = latestSeriesNumber(zValues);
        const startIndex = Math.max(0, values.length - chart.maxPoints);
        const base = bases[scopeIndex];
        return (
          <g key={scope}>
            <FrequencySeries
              base={base}
              colorMode="signed"
              height100={height100}
              maxPoints={chart.maxPoints}
              startIndex={startIndex}
              values={values}
              zValues={zValues}
            />
            <text className="frequency-band-label" x="25" y={base - height50 - 5}>
              {scope}
            </text>
            {zScore !== null ? (
              <FrequencyCurrentLabel comparisonScope={null} delta={null} x={chart.x1 - 8} y={base - height50 - 5} zScore={zScore} />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

interface FrequencyGridProps {
  horizontalCount: number;
  verticalCount: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

function FrequencyGrid({ horizontalCount, verticalCount, x0, x1, y0, y1 }: FrequencyGridProps) {
  return (
    <g className="frequency-grid">
      {Array.from({ length: horizontalCount + 1 }, (_, index) => {
        const y = y0 + ((y1 - y0) / horizontalCount) * index;
        return <line key={`h-${index}`} x1={x0} x2={x1} y1={y} y2={y} />;
      })}
      {Array.from({ length: verticalCount + 1 }, (_, index) => {
        const x = x0 + ((x1 - x0) / verticalCount) * index;
        return <line key={`v-${index}`} x1={x} x2={x} y1={y0} y2={y1} />;
      })}
    </g>
  );
}

interface FrequencySeriesProps {
  base: number;
  colorMode: "aggregate" | "signed";
  height100: number;
  maxPoints: number;
  startIndex: number;
  values: readonly number[];
  zValues?: readonly number[];
}

function FrequencySeries({ base, colorMode, height100, maxPoints, startIndex, values, zValues }: FrequencySeriesProps) {
  const padLeft = values.length < maxPoints ? maxPoints - values.length : 0;
  return (
    <g>
      {values.slice(startIndex).map((value, index) => {
        const x = 20 + (padLeft + index) * 5;
        const color = getFrequencyLineColor(colorMode, value);
        return (
          <line
            className="frequency-line"
            key={`${index}-${value}`}
            stroke={color}
            x1={x}
            x2={x}
            y1={base}
            y2={base - (value * height100) / 100}
          />
        );
      })}
    </g>
  );
}
