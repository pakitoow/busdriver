/**
 * Data access layer. Every screen gets its data through these functions —
 * never call fetch() from a screen. The API lives in server/ (see README).
 */
import type {
  Driver,
  Incident,
  Message,
  NewIncident,
  Service,
  ServiceReport,
  Stop,
  VehicleCheck,
  WorkDaySummary,
} from '@/types/models';

import { request } from './http';

export { ApiError, errorMessage } from './http';

const id = encodeURIComponent;

// Auth -----------------------------------------------------------------------

export function login(matricule: string, password: string) {
  return request<{ token: string; driver: Driver }>('POST', '/auth/login', {
    matricule,
    password,
  });
}

export function logout(): Promise<void> {
  return request('POST', '/auth/logout');
}

export function getMe(): Promise<Driver> {
  return request('GET', '/me');
}

export function updateSettings(settings: { notificationsEnabled: boolean }): Promise<Driver> {
  return request('PATCH', '/me/settings', settings);
}

export function getWorkHistory(days = 3): Promise<WorkDaySummary[]> {
  return request('GET', `/me/history?days=${days}`);
}

// Planning -------------------------------------------------------------------

/** Services between two local days ("YYYY-MM-DD", both included). */
export function getServices(from: string, to: string = from): Promise<Service[]> {
  return request('GET', `/services?from=${from}&to=${to}`);
}

export function getService(serviceId: string): Promise<Service> {
  return request('GET', `/services/${id(serviceId)}`);
}

/** The service in progress, or null. */
export function getCurrentService(): Promise<Service | null> {
  return request('GET', '/services/current');
}

// Trip -----------------------------------------------------------------------

export function getStops(serviceId: string): Promise<Stop[]> {
  return request('GET', `/services/${id(serviceId)}/stops`);
}

export function submitVehicleCheck(serviceId: string, check: VehicleCheck): Promise<Service> {
  return request('POST', `/services/${id(serviceId)}/vehicle-check`, check);
}

export function startService(serviceId: string): Promise<Service> {
  return request('POST', `/services/${id(serviceId)}/start`);
}

/** Marks the next stop as served; returns the updated stops. */
export function serveStop(serviceId: string, position: number): Promise<Stop[]> {
  return request('POST', `/services/${id(serviceId)}/stops/${position}/serve`);
}

/** Shares the bus position with the depot (only while in service). */
export function sendPosition(
  serviceId: string,
  coords: { latitude: number; longitude: number }
): Promise<void> {
  return request('POST', `/services/${id(serviceId)}/position`, coords);
}

export function getServiceReport(serviceId: string): Promise<ServiceReport> {
  return request('GET', `/services/${id(serviceId)}/report`);
}

export function finishService(serviceId: string, endOdometerKm: number): Promise<ServiceReport> {
  return request('POST', `/services/${id(serviceId)}/finish`, { endOdometerKm });
}

// Incidents ------------------------------------------------------------------

export function getIncidents(): Promise<Incident[]> {
  return request('GET', '/incidents');
}

export function reportIncident(incident: NewIncident): Promise<Incident> {
  return request('POST', '/incidents', incident);
}

// Messages -------------------------------------------------------------------

export function getMessages(): Promise<Message[]> {
  return request('GET', '/messages');
}

export function sendMessage(text: string): Promise<Message> {
  return request('POST', '/messages', { text });
}

export async function getUnreadCount(): Promise<number> {
  const { count } = await request<{ count: number }>('GET', '/messages/unread-count');
  return count;
}

export function markMessagesRead(): Promise<void> {
  return request('POST', '/messages/read');
}
