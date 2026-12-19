import { z } from "zod";
import { ConnectorType, VehicleType } from "@prisma/client";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email address required").toLowerCase(),
  phone: z.string().trim().min(8, "Valid phone number required").max(20).optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  role: z.enum(["EV_USER", "STATION_OWNER"]).default("EV_USER"),
  language: z.enum(["en", "ta"]).default("en"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email address required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email address required").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  language: z.enum(["en", "ta"]).optional(),
});

export const vehicleSchema = z.object({
  make: z.string().trim().min(2).max(50),
  model: z.string().trim().min(1).max(60),
  vehicleType: z.nativeEnum(VehicleType),
  connectorType: z.nativeEnum(ConnectorType),
  batteryCapacityKwh: z.coerce.number().min(1).max(300),
  estimatedFullRangeKm: z.coerce.number().min(10).max(1500),
  registrationNo: z.string().trim().max(25).optional().or(z.literal("")),
  isDefault: z.boolean().optional(),
});

export const connectorInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  connectorType: z.nativeEnum(ConnectorType),
  powerKw: z.coerce.number().min(1).max(500),
  pricePerKwh: z.coerce.number().min(1).max(200),
  totalPorts: z.coerce.number().int().min(1).max(20),
  availablePorts: z.coerce.number().int().min(0).max(20).optional(),
  isOperational: z.boolean().optional(),
});

export const stationCreateSchema = z.object({
  name: z.string().trim().min(3, "Station name must be at least 3 characters").max(120),
  description: z.string().trim().min(10, "Please provide a clear description").max(1000),
  address: z.string().trim().min(5, "Complete address is required").max(250),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pinCode: z.string().trim().min(4).max(12),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  operatingHours: z.string().trim().min(2).max(80).default("24/7"),
  images: z.array(z.string().trim().min(1)).max(8).default([]),
  amenities: z.array(z.string().trim().min(1)).max(15).default([]),
  vehicleTypes: z.array(z.nativeEnum(VehicleType)).min(1, "Select at least one supported EV type"),
  connectors: z.array(connectorInputSchema).min(1, "Add at least one charging connector"),
});

export const bookingCreateSchema = z.object({
  stationId: z.string().trim().min(5),
  connectorId: z.string().trim().min(5),
  vehicleId: z.string().trim().optional().nullable(),
  vehicleLabel: z.string().trim().min(2, "Enter your vehicle make/model").max(100),
  vehicleNumber: z.string().trim().max(25).optional().or(z.literal("")),
  slotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Start time must be HH:MM"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "End time must be HH:MM"),
  portNumber: z.coerce.number().int().min(1).max(20).default(1),
  estimatedKwh: z.coerce.number().min(1).max(200),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Review must be at least 5 characters").max(600),
});

export const supportRequestSchema = z.object({
  stationId: z.string().trim().optional().nullable(),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  type: z.enum(["SUPPORT", "EMERGENCY_ASSISTANCE", "REPORT_STATION"]).default("SUPPORT"),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(8).max(1500),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  batteryPercent: z.coerce.number().int().min(0).max(100).optional().nullable(),
  estimatedRangeKm: z.coerce.number().min(0).max(1000).optional().nullable(),
});
