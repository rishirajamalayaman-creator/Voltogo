-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('EV_USER', 'STATION_OWNER', 'ADMIN');

-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('TWO_WHEELER', 'THREE_WHEELER', 'FOUR_WHEELER', 'SUV_COMMERCIAL');

-- CreateEnum
CREATE TYPE "ConnectorType" AS ENUM ('CCS2', 'TYPE_2', 'CHADEMO', 'BHARAT_DC_001', 'BHARAT_AC_001', 'GBT');

-- CreateEnum
CREATE TYPE "StationStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "SlotStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'OCCUPIED', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'PAID', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "SupportType" AS ENUM ('SUPPORT', 'EMERGENCY_ASSISTANCE', 'REPORT_STATION');

-- CreateEnum
CREATE TYPE "SupportStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "Users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'EV_USER',
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "emailVerifyToken" TEXT,
    "resetPasswordToken" TEXT,
    "resetPasswordExpires" TIMESTAMP(3),
    "language" TEXT NOT NULL DEFAULT 'en',
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "make" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "vehicleType" "VehicleType" NOT NULL,
    "connectorType" "ConnectorType" NOT NULL,
    "batteryCapacityKwh" DOUBLE PRECISION NOT NULL,
    "estimatedFullRangeKm" DOUBLE PRECISION NOT NULL,
    "registrationNo" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChargingStations" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pinCode" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "operatingHours" TEXT NOT NULL DEFAULT '24/7',
    "status" "StationStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "images" TEXT[],
    "amenities" TEXT[],
    "vehicleTypes" "VehicleType"[],
    "avgRating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalReviews" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChargingStations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChargingConnectors" (
    "id" TEXT NOT NULL,
    "stationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "connectorType" "ConnectorType" NOT NULL,
    "powerKw" DOUBLE PRECISION NOT NULL,
    "pricePerKwh" DOUBLE PRECISION NOT NULL,
    "totalPorts" INTEGER NOT NULL DEFAULT 1,
    "availablePorts" INTEGER NOT NULL DEFAULT 1,
    "isOperational" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChargingConnectors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChargingSlots" (
    "id" TEXT NOT NULL,
    "stationId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "slotDate" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "portNumber" INTEGER NOT NULL DEFAULT 1,
    "status" "SlotStatus" NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChargingSlots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bookings" (
    "id" TEXT NOT NULL,
    "bookingCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stationId" TEXT NOT NULL,
    "connectorId" TEXT NOT NULL,
    "vehicleId" TEXT,
    "vehicleLabel" TEXT NOT NULL,
    "vehicleNumber" TEXT,
    "connectorType" "ConnectorType" NOT NULL,
    "slotDate" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "portNumber" INTEGER NOT NULL DEFAULT 1,
    "activeLockKey" TEXT,
    "estimatedKwh" DOUBLE PRECISION NOT NULL,
    "pricePerKwh" DOUBLE PRECISION NOT NULL,
    "energyAmount" DOUBLE PRECISION NOT NULL,
    "platformFee" DOUBLE PRECISION NOT NULL,
    "gstAmount" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "cancellationReason" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payments" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "provider" TEXT NOT NULL DEFAULT 'RAZORPAY',
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "receiptNumber" TEXT NOT NULL,
    "failureReason" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reviews" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stationId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favorites" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favorites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'SYSTEM',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "link" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportRequests" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "stationId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "type" "SupportType" NOT NULL DEFAULT 'SUPPORT',
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "batteryPercent" INTEGER,
    "estimatedRangeKm" DOUBLE PRECISION,
    "status" "SupportStatus" NOT NULL DEFAULT 'OPEN',
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportRequests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Users_emailVerifyToken_key" ON "Users"("emailVerifyToken");

-- CreateIndex
CREATE UNIQUE INDEX "Users_resetPasswordToken_key" ON "Users"("resetPasswordToken");

-- CreateIndex
CREATE INDEX "Users_role_idx" ON "Users"("role");

-- CreateIndex
CREATE INDEX "Vehicles_userId_idx" ON "Vehicles"("userId");

-- CreateIndex
CREATE INDEX "ChargingStations_status_isOpen_idx" ON "ChargingStations"("status", "isOpen");

-- CreateIndex
CREATE INDEX "ChargingStations_city_idx" ON "ChargingStations"("city");

-- CreateIndex
CREATE INDEX "ChargingStations_pinCode_idx" ON "ChargingStations"("pinCode");

-- CreateIndex
CREATE INDEX "ChargingStations_latitude_longitude_idx" ON "ChargingStations"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "ChargingStations_ownerId_idx" ON "ChargingStations"("ownerId");

-- CreateIndex
CREATE INDEX "ChargingConnectors_stationId_idx" ON "ChargingConnectors"("stationId");

-- CreateIndex
CREATE INDEX "ChargingConnectors_connectorType_idx" ON "ChargingConnectors"("connectorType");

-- CreateIndex
CREATE INDEX "ChargingSlots_stationId_slotDate_idx" ON "ChargingSlots"("stationId", "slotDate");

-- CreateIndex
CREATE UNIQUE INDEX "ChargingSlots_connectorId_slotDate_startTime_portNumber_key" ON "ChargingSlots"("connectorId", "slotDate", "startTime", "portNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Bookings_bookingCode_key" ON "Bookings"("bookingCode");

-- CreateIndex
CREATE UNIQUE INDEX "Bookings_activeLockKey_key" ON "Bookings"("activeLockKey");

-- CreateIndex
CREATE INDEX "Bookings_userId_status_idx" ON "Bookings"("userId", "status");

-- CreateIndex
CREATE INDEX "Bookings_stationId_slotDate_idx" ON "Bookings"("stationId", "slotDate");

-- CreateIndex
CREATE UNIQUE INDEX "Payments_bookingId_key" ON "Payments"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "Payments_razorpayOrderId_key" ON "Payments"("razorpayOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "Payments_razorpayPaymentId_key" ON "Payments"("razorpayPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "Payments_receiptNumber_key" ON "Payments"("receiptNumber");

-- CreateIndex
CREATE INDEX "Payments_userId_status_idx" ON "Payments"("userId", "status");

-- CreateIndex
CREATE INDEX "Reviews_stationId_idx" ON "Reviews"("stationId");

-- CreateIndex
CREATE UNIQUE INDEX "Reviews_userId_stationId_key" ON "Reviews"("userId", "stationId");

-- CreateIndex
CREATE INDEX "Favorites_userId_idx" ON "Favorites"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Favorites_userId_stationId_key" ON "Favorites"("userId", "stationId");

-- CreateIndex
CREATE INDEX "Notifications_userId_isRead_idx" ON "Notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "SupportRequests_type_status_idx" ON "SupportRequests"("type", "status");

-- AddForeignKey
ALTER TABLE "Vehicles" ADD CONSTRAINT "Vehicles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargingStations" ADD CONSTRAINT "ChargingStations_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargingConnectors" ADD CONSTRAINT "ChargingConnectors_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "ChargingStations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargingSlots" ADD CONSTRAINT "ChargingSlots_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "ChargingStations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargingSlots" ADD CONSTRAINT "ChargingSlots_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "ChargingConnectors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookings" ADD CONSTRAINT "Bookings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookings" ADD CONSTRAINT "Bookings_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "ChargingStations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookings" ADD CONSTRAINT "Bookings_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "ChargingConnectors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookings" ADD CONSTRAINT "Bookings_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payments" ADD CONSTRAINT "Payments_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payments" ADD CONSTRAINT "Payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reviews" ADD CONSTRAINT "Reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reviews" ADD CONSTRAINT "Reviews_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "ChargingStations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorites" ADD CONSTRAINT "Favorites_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorites" ADD CONSTRAINT "Favorites_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "ChargingStations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifications" ADD CONSTRAINT "Notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportRequests" ADD CONSTRAINT "SupportRequests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportRequests" ADD CONSTRAINT "SupportRequests_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "ChargingStations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
