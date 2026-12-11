export type Role = "CUSTOMER" | "DOCTOR" | "MANAGER" | "ADMIN";

export interface AuthUser {
  authenticated: boolean;
  userId?: number;
  email?: string;
  role?: Role;
  status?: string;
  mustChangePassword?: boolean;
}

export interface Specialisation {
  id: number;
  name: string;
  description: string | null;
}

export interface Room {
  id: number;
  roomNumber: string;
  roomName: string | null;
  locationDescription: string | null;
  isActive: boolean;
}

export interface Doctor {
  id: number;
  userId: number;
  specialisationId: number;
  specialisationName: string;
  slmcNumber: string;
  qualifications: string;
  displayName: string;
  consultationFee: number;
  bio: string | null;
}

export interface Session {
  id: number;
  doctorId: number;
  doctorName: string;
  specialisationId: number;
  specialisationName: string;
  roomId: number | null;
  roomNumber: string | null;
  roomName: string | null;
  sessionDate: string;
  startTime: string;
  endTime: string;
  sessionType: "PHYSICAL" | "ONLINE";
  capacity: number;
  minutesPerPatient: number;
  delayMinutes: number;
  currentServingNumber: number;
  bookedCount: number;
  numbersLeft: number;
  consultationFee: number;
  status: "SCHEDULED" | "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
}

export interface Appointment {
  id: number;
  bookingReference: string;
  patientId: number;
  patientName: string;
  sessionId: number;
  doctorId: number;
  doctorName: string;
  specialisationName: string;
  sessionDate: string;
  startTime: string;
  sessionType: "PHYSICAL" | "ONLINE";
  roomNumber: string | null;
  sessionStatus: string;
  currentServingNumber: number;
  appointmentNumber: number;
  patientsAhead: number;
  estimatedTime: string;
  reasonForVisit: string | null;
  status: "BOOKED" | "ARRIVED" | "IN_CONSULTATION" | "COMPLETED" | "NO_SHOW" | "CANCELLED";
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  paymentMethod: "CASH" | "CARD" | null;
  amount: number;
  bookedAt: string;
}

export interface Consultation {
  id: number | null;
  appointmentId: number;
  bookingReference: string;
  patientName: string;
  doctorName: string;
  diagnosis: string | null;
  advice: string | null;
  prescription: string | null;
  consultationNotes: string | null;
  finalized: boolean;
  createdAt: string | null;
  endedAt: string | null;
}

export interface ChatMessage {
  id: number;
  appointmentId: number;
  senderId: number;
  senderRole: string;
  senderName: string;
  message: string;
  sentAt: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  message: string;
  notificationType: string;
  isRead: boolean;
  createdAt: string;
}

export interface FeedbackItem {
  id: number;
  appointmentId: number;
  rating: number;
  comment: string | null;
  status: "PENDING" | "APPROVED" | "HIDDEN";
  createdAt: string;
}

export interface NoticeItem {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  expiresAt: string | null;
  isPublished: boolean;
}

export interface UserItem {
  id: number;
  email: string;
  role: Role;
  status: string;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: number;
  userId: number | null;
  action: string;
  eventTimestamp: string;
  ipAddress: string | null;
  details: string | null;
}

export interface PatientProfile {
  id: number;
  userId: number;
  fullName: string;
  nic: string;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  phone: string;
  address: string | null;
}
