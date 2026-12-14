import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { API_BASE_URL, MOBILE_CLIENT_HEADER, MOBILE_CLIENT_VALUE, STORAGE_KEYS } from "@/constants/config";
import { getAuthToken } from "@/api/client";
import { getStoredItem, setStoredItem, deleteStoredItem } from "@/utils/storage";

export const GUARD_LOCATION_TASK = "societyai-guard-location-task";
const LOCATION_INTERVAL_MS = 45_000;
const MAX_QUEUE_SIZE = 200;

export type GuardPosition = {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  recordedAt?: string;
};

type QueuedLocation = GuardPosition & { eventId: string; dutyId: string };

function eventId() {
  return `loc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function readDutyId(): Promise<string | null> {
  const raw = await getStoredItem(STORAGE_KEYS.guardDuty);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { dutyId?: unknown };
    return typeof parsed.dutyId === "string" ? parsed.dutyId : null;
  } catch {
    return null;
  }
}

async function readQueue(): Promise<QueuedLocation[]> {
  const raw = await getStoredItem(STORAGE_KEYS.guardLocationQueue);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is QueuedLocation => Boolean(item && typeof item === "object" && typeof (item as QueuedLocation).eventId === "string" && typeof (item as QueuedLocation).dutyId === "string")) : [];
  } catch {
    return [];
  }
}

async function writeQueue(queue: QueuedLocation[]) {
  if (queue.length === 0) {
    await deleteStoredItem(STORAGE_KEYS.guardLocationQueue);
    return;
  }
  await setStoredItem(STORAGE_KEYS.guardLocationQueue, JSON.stringify(queue.slice(-MAX_QUEUE_SIZE)));
}

async function authToken(): Promise<string | null> {
  const inMemory = getAuthToken();
  if (inMemory) return inMemory;
  const raw = await getStoredItem(STORAGE_KEYS.session);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as { token?: unknown };
    return typeof session.token === "string" ? session.token : null;
  } catch {
    return null;
  }
}

async function sendLocation(location: QueuedLocation): Promise<boolean> {
  const token = await authToken();
  if (!token) return false;
  try {
    const response = await fetch(`${API_BASE_URL}/guard/location`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, [MOBILE_CLIENT_HEADER]: MOBILE_CLIENT_VALUE },
      body: JSON.stringify({ ...location, recordedAt: location.recordedAt, idempotencyKey: location.eventId, source: "mobile" }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function enqueueGuardLocation(location: GuardPosition & { dutyId: string }) {
  const queue = await readQueue();
  queue.push({ ...location, eventId: eventId(), recordedAt: location.recordedAt ?? new Date().toISOString() });
  await writeQueue(queue);
}

export async function flushGuardLocationQueue(): Promise<{ sent: number; remaining: number }> {
  const queue = await readQueue();
  if (queue.length === 0) return { sent: 0, remaining: 0 };
  const remaining: QueuedLocation[] = [];
  let sent = 0;
  for (const location of queue) {
    if (await sendLocation(location)) sent += 1;
    else remaining.push(location);
  }
  await writeQueue(remaining);
  return { sent, remaining: remaining.length };
}

export async function getCurrentGuardPosition(): Promise<GuardPosition | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== Location.PermissionStatus.GRANTED) return null;
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy ?? undefined, altitude: position.coords.altitude ?? undefined, speed: position.coords.speed ?? undefined, heading: position.coords.heading ?? undefined, recordedAt: new Date(position.timestamp).toISOString() };
  } catch {
    return null;
  }
}

export async function startGuardLocationTracking(dutyId: string): Promise<{ tracking: boolean; reason?: string }> {
  if (Platform.OS === "web") return { tracking: false, reason: "Background location is available only in an Android/iOS development build." };
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== Location.PermissionStatus.GRANTED) return { tracking: false, reason: "Foreground location permission was not granted." };
  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== Location.PermissionStatus.GRANTED) return { tracking: false, reason: "Background location permission was not granted. Duty is active, but background tracking is unavailable." };
  await setStoredItem(STORAGE_KEYS.guardDuty, JSON.stringify({ dutyId }));
  if (!(await Location.hasStartedLocationUpdatesAsync(GUARD_LOCATION_TASK))) {
    await Location.startLocationUpdatesAsync(GUARD_LOCATION_TASK, { accuracy: Location.Accuracy.Balanced, timeInterval: LOCATION_INTERVAL_MS, distanceInterval: 50, pausesUpdatesAutomatically: false, showsBackgroundLocationIndicator: true, foregroundService: { notificationTitle: "SocietyAI Watchman duty", notificationBody: "Location sharing is active during your duty.", notificationColor: "#167C5A" } });
  }
  await flushGuardLocationQueue();
  return { tracking: true };
}

export async function stopGuardLocationTracking() {
  if (Platform.OS !== "web" && await Location.hasStartedLocationUpdatesAsync(GUARD_LOCATION_TASK)) await Location.stopLocationUpdatesAsync(GUARD_LOCATION_TASK);
  await deleteStoredItem(STORAGE_KEYS.guardDuty);
  return flushGuardLocationQueue();
}

export async function isGuardLocationTracking(): Promise<boolean> {
  return Platform.OS !== "web" && await Location.hasStartedLocationUpdatesAsync(GUARD_LOCATION_TASK);
}

if (Platform.OS !== "web") {
  TaskManager.defineTask(GUARD_LOCATION_TASK, async ({ data, error }) => {
    if (error) return;
    const dutyId = await readDutyId();
    if (!dutyId) return;
    const payload = data as { locations?: Location.LocationObject[] } | undefined;
    for (const point of payload?.locations ?? []) await enqueueGuardLocation({ dutyId, latitude: point.coords.latitude, longitude: point.coords.longitude, accuracy: point.coords.accuracy ?? undefined, altitude: point.coords.altitude ?? undefined, speed: point.coords.speed ?? undefined, heading: point.coords.heading ?? undefined, recordedAt: new Date(point.timestamp).toISOString() });
    await flushGuardLocationQueue();
  });
}
