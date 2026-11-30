/**
 * Shared domain models — they mirror the JSON returned by the API (server/src/domain/*).
 * Change both sides together.
 * Dates are ISO 8601 strings in UTC (e.g. "2026-11-02T07:30:00.000Z"); display them in local time.
 */

export type Driver = {
  id: string;
  /** Matricule chauffeur, e.g. "CH-1042" */
  matricule: string;
  firstName: string;
  lastName: string;
  depot: Depot;
  notificationsEnabled: boolean;
};

export type Depot = {
  id: string;
  name: string;
  phone: string;
};

export type ServiceStatus = 'planned' | 'in_progress' | 'done';

/** One trip on a line (a "service" in the mockups). */
export type Service = {
  id: string;
  line: string;
  from: string;
  to: string;
  departureAt: string;
  arrivalAt: string;
  busNumber: string;
  stopsCount: number;
  status: ServiceStatus;
  /** True once the vehicle check was submitted (required before starting). */
  vehicleChecked: boolean;
  startedAt?: string;
  endedAt?: string;
  startOdometerKm?: number;
};

/** "skipped" = not served on a finished service. */
export type StopStatus = 'served' | 'next' | 'upcoming' | 'skipped';

export type Stop = {
  id: string;
  /** 1-based order on the route. */
  position: number;
  name: string;
  scheduledAt: string;
  status: StopStatus;
  servedAt?: string;
  isTerminus: boolean;
  coords: Coordinates;
};

export type Coordinates = { latitude: number; longitude: number };

export type FuelLevel = 'quarter' | 'half' | 'three_quarters' | 'full';

export type VehicleCheckItem =
  'tires' | 'brakes' | 'lights' | 'mirrors' | 'doors_ramp' | 'cleanliness';

export type VehicleCheck = {
  checkedItems: VehicleCheckItem[];
  odometerKm: number;
  fuelLevel: FuelLevel;
};

/** End-of-service report (preview while in progress, final once done). */
export type ServiceReport = {
  serviceId: string;
  line: string;
  from: string;
  to: string;
  scheduledDepartureAt: string;
  scheduledArrivalAt: string;
  startedAt: string;
  endedAt: string;
  /** Arrival delay vs schedule in minutes (negative = early). */
  arrivalDelayMinutes: number;
  durationMinutes: number;
  stopsServed: number;
  stopsTotal: number;
  distanceKm: number;
  incidentsCount: number;
  startOdometerKm: number;
  endOdometerKm?: number;
  status: ServiceStatus;
};

export type IncidentType =
  'delay' | 'breakdown' | 'accident' | 'passenger' | 'road_blocked' | 'other';

export type IncidentStatus = 'open' | 'resolved';

export type Incident = {
  id: string;
  type: IncidentType;
  createdAt: string;
  line: string;
  serviceId?: string;
  description?: string;
  status: IncidentStatus;
  depotReply?: string;
  location?: { label: string; coords?: Coordinates };
};

export type NewIncident = Pick<Incident, 'type' | 'description' | 'location'> & {
  /** Defaults (server side) to the service in progress. */
  serviceId?: string;
};

export type Message = {
  id: string;
  author: 'driver' | 'depot';
  sentAt: string;
  text?: string;
  /** Set when the message is an incident card ("Signalement envoyé") */
  incidentId?: string;
};

export type WorkDaySummary = {
  /** Local day, "YYYY-MM-DD" */
  date: string;
  line: string;
  servicesCount: number;
  drivingMinutes: number;
  status: 'done';
};
