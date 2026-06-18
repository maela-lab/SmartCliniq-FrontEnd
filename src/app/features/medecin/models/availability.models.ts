export interface TimeSlot {
  id: string;
  date: string; // Format: YYYY-MM-DD
  startTime: string; // Format: HH:mm
  endTime: string; // Format: HH:mm
  isAvailable: boolean;
  createdAt: Date;
}

export interface AvailabilityFormData {
  date: string;
  startTime: string;
  endTime: string;
}

export interface AvailabilityResponse {
  success: boolean;
  message: string;
  data?: TimeSlot[];
}
