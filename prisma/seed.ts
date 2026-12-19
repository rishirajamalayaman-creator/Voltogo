import {
  PrismaClient,
  UserRole,
  VehicleType,
  ConnectorType,
  StationStatus,
  BookingStatus,
  PaymentStatus,
  SupportType,
  SupportStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function formatDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

async function main() {
  console.log("Seeding VOLTGO PostgreSQL database (demo records marked with isDemo=true)...");

  const passwordHash = await bcrypt.hash("Voltgo@123", 12);

  const rider = await prisma.user.upsert({
    where: { email: "rider@voltgo.demo" },
    update: {},
    create: {
      name: "Arjun Karthik",
      email: "rider@voltgo.demo",
      phone: "+91 98401 11223",
      passwordHash,
      role: UserRole.EV_USER,
      emailVerified: true,
      language: "en",
    },
  });

  const owner = await prisma.user.upsert({
    where: { email: "owner@voltgo.demo" },
    update: {},
    create: {
      name: "Priya Sundaram",
      email: "owner@voltgo.demo",
      phone: "+91 98402 33445",
      passwordHash,
      role: UserRole.STATION_OWNER,
      emailVerified: true,
      language: "en",
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@voltgo.demo" },
    update: {},
    create: {
      name: "VOLTGO Operations Admin",
      email: "admin@voltgo.demo",
      phone: "+91 98400 00001",
      passwordHash,
      role: UserRole.ADMIN,
      emailVerified: true,
      language: "en",
    },
  });

  // Vehicles for demo rider
  const existingVehicles = await prisma.vehicle.count({ where: { userId: rider.id } });
  let primaryVehicleId: string | null = null;
  if (existingVehicles === 0) {
    const car = await prisma.vehicle.create({
      data: {
        userId: rider.id,
        make: "Tata",
        model: "Nexon EV LR",
        vehicleType: VehicleType.FOUR_WHEELER,
        connectorType: ConnectorType.CCS2,
        batteryCapacityKwh: 40.5,
        estimatedFullRangeKm: 325,
        registrationNo: "TN09EV4501",
        isDefault: true,
      },
    });
    primaryVehicleId = car.id;

    await prisma.vehicle.create({
      data: {
        userId: rider.id,
        make: "Ather",
        model: "450X Gen 3",
        vehicleType: VehicleType.TWO_WHEELER,
        connectorType: ConnectorType.TYPE_2,
        batteryCapacityKwh: 3.7,
        estimatedFullRangeKm: 110,
        registrationNo: "TN01EV2044",
        isDefault: false,
      },
    });
  } else {
    const first = await prisma.vehicle.findFirst({ where: { userId: rider.id } });
    primaryVehicleId = first?.id ?? null;
  }

  const demoStations = [
    {
      name: "VOLTGO HyperHub — Anna Nagar Tower",
      description:
        "High-speed 120kW dual-gun DC fast charging plaza with covered bays, café lounge, and 24/7 security.",
      address: "2nd Avenue, Anna Nagar East, Near Tower Park",
      city: "Chennai",
      state: "Tamil Nadu",
      pinCode: "600102",
      latitude: 13.085,
      longitude: 80.2101,
      operatingHours: "24/7",
      status: StationStatus.APPROVED,
      isOpen: true,
      isDemo: true,
      images: [
        "/images/ev-hub-1.svg",
        "/images/ev-hub-2.svg",
      ],
      amenities: ["24/7 Security", "Café Lounge", "Wi-Fi", "Restroom", "CCTV"],
      vehicleTypes: [
        VehicleType.TWO_WHEELER,
        VehicleType.FOUR_WHEELER,
        VehicleType.SUV_COMMERCIAL,
      ],
      connectors: [
        {
          name: "HyperDC CCS2 Bay A",
          connectorType: ConnectorType.CCS2,
          powerKw: 120,
          pricePerKwh: 18.5,
          totalPorts: 4,
          availablePorts: 3,
        },
        {
          name: "Urban AC Type-2 Bay B",
          connectorType: ConnectorType.TYPE_2,
          powerKw: 22,
          pricePerKwh: 12.0,
          totalPorts: 4,
          availablePorts: 4,
        },
      ],
    },
    {
      name: "VOLTGO Marina Express Charge",
      description:
        "Coastal corridor charging hub optimized for city commuters, electric scooters, and rideshare fleets.",
      address: "Kamarajar Salai, Mylapore",
      city: "Chennai",
      state: "Tamil Nadu",
      pinCode: "600004",
      latitude: 13.0475,
      longitude: 80.2824,
      operatingHours: "05:00 - 23:30",
      status: StationStatus.APPROVED,
      isOpen: true,
      isDemo: true,
      images: [
        "/images/ev-hub-2.svg",
      ],
      amenities: ["Covered Parking", "Drinking Water", "UPI & Razorpay", "2-Wheeler Bay"],
      vehicleTypes: [
        VehicleType.TWO_WHEELER,
        VehicleType.THREE_WHEELER,
        VehicleType.FOUR_WHEELER,
      ],
      connectors: [
        {
          name: "DC Fast CCS2 #1",
          connectorType: ConnectorType.CCS2,
          powerKw: 60,
          pricePerKwh: 16.5,
          totalPorts: 2,
          availablePorts: 2,
        },
        {
          name: "Bharat AC-001 Scooter Point",
          connectorType: ConnectorType.BHARAT_AC_001,
          powerKw: 7.4,
          pricePerKwh: 9.5,
          totalPorts: 6,
          availablePorts: 5,
        },
      ],
    },
    {
      name: "VOLTGO OMR Tech Corridor Supercharger",
      description:
        "Ultra-reliable IT Park EV charging plaza along Rajiv Gandhi Salai with dedicated fast bays.",
      address: "Plot 14, Tidel Park Link Rd, Taramani",
      city: "Chennai",
      state: "Tamil Nadu",
      pinCode: "600113",
      latitude: 12.9896,
      longitude: 80.2494,
      operatingHours: "24/7",
      status: StationStatus.APPROVED,
      isOpen: true,
      isDemo: true,
      images: [
        "/images/ev-hub-1.svg",
      ],
      amenities: ["24/7", "Air Pump", "Restroom", "Co-working Pod"],
      vehicleTypes: [VehicleType.FOUR_WHEELER, VehicleType.SUV_COMMERCIAL],
      connectors: [
        {
          name: "CCS2 Ultra 150kW",
          connectorType: ConnectorType.CCS2,
          powerKw: 150,
          pricePerKwh: 19.0,
          totalPorts: 3,
          availablePorts: 2,
        },
        {
          name: "CHAdeMO Rapid 50kW",
          connectorType: ConnectorType.CHADEMO,
          powerKw: 50,
          pricePerKwh: 17.0,
          totalPorts: 2,
          availablePorts: 2,
        },
      ],
    },
    {
      name: "VOLTGO Indiranagar VoltGrid Hub",
      description:
        "Central Bengaluru flagship EV hub featuring solar-assisted grid storage and instant slot reservation.",
      address: "100 Feet Road, HAL 2nd Stage, Indiranagar",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560038",
      latitude: 12.9784,
      longitude: 77.6408,
      operatingHours: "24/7",
      status: StationStatus.APPROVED,
      isOpen: true,
      isDemo: true,
      images: [
        "/images/ev-hub-1.svg",
      ],
      amenities: ["Solar Canopy", "Café", "Wi-Fi", "Wheelchair Accessible"],
      vehicleTypes: [
        VehicleType.TWO_WHEELER,
        VehicleType.FOUR_WHEELER,
        VehicleType.SUV_COMMERCIAL,
      ],
      connectors: [
        {
          name: "CCS2 Dual 100kW",
          connectorType: ConnectorType.CCS2,
          powerKw: 100,
          pricePerKwh: 18.0,
          totalPorts: 4,
          availablePorts: 3,
        },
        {
          name: "Type-2 AC 22kW",
          connectorType: ConnectorType.TYPE_2,
          powerKw: 22,
          pricePerKwh: 11.5,
          totalPorts: 4,
          availablePorts: 4,
        },
      ],
    },
    {
      name: "VOLTGO Coimbatore Highway Oasis",
      description:
        "Avinashi Road intercity fast charger built for highway travelers between Coimbatore, Salem, and Kochi.",
      address: "Avinashi Road, Peelamedu",
      city: "Coimbatore",
      state: "Tamil Nadu",
      pinCode: "641004",
      latitude: 11.0285,
      longitude: 77.0266,
      operatingHours: "24/7",
      status: StationStatus.APPROVED,
      isOpen: true,
      isDemo: true,
      images: [
        "/images/ev-hub-2.svg",
      ],
      amenities: ["Highway Access", "Restroom", "Snack Bar", "CCTV"],
      vehicleTypes: [
        VehicleType.TWO_WHEELER,
        VehicleType.THREE_WHEELER,
        VehicleType.FOUR_WHEELER,
        VehicleType.SUV_COMMERCIAL,
      ],
      connectors: [
        {
          name: "CCS2 Highway 90kW",
          connectorType: ConnectorType.CCS2,
          powerKw: 90,
          pricePerKwh: 16.0,
          totalPorts: 3,
          availablePorts: 3,
        },
        {
          name: "Bharat DC-001",
          connectorType: ConnectorType.BHARAT_DC_001,
          powerKw: 15,
          pricePerKwh: 13.0,
          totalPorts: 2,
          availablePorts: 2,
        },
      ],
    },
    {
      name: "VOLTGO Madurai Temple City Charge (Pending Review)",
      description:
        "Newly installed charging bay awaiting Admin safety & grid verification before going live.",
      address: "Bypass Road, Kalavasal",
      city: "Madurai",
      state: "Tamil Nadu",
      pinCode: "625016",
      latitude: 9.9252,
      longitude: 78.0972,
      operatingHours: "06:00 - 22:00",
      status: StationStatus.PENDING_APPROVAL,
      isOpen: true,
      isDemo: true,
      images: [
        "/images/ev-hub-1.svg",
      ],
      amenities: ["CCTV", "Covered Bay"],
      vehicleTypes: [VehicleType.TWO_WHEELER, VehicleType.FOUR_WHEELER],
      connectors: [
        {
          name: "CCS2 60kW",
          connectorType: ConnectorType.CCS2,
          powerKw: 60,
          pricePerKwh: 15.5,
          totalPorts: 2,
          availablePorts: 2,
        },
      ],
    },
  ];

  const createdStationIds: string[] = [];
  const existingStations = await prisma.chargingStation.count();

  if (existingStations === 0) {
    for (const s of demoStations) {
      const station = await prisma.chargingStation.create({
        data: {
          ownerId: owner.id,
          name: s.name,
          description: s.description,
          address: s.address,
          city: s.city,
          state: s.state,
          pinCode: s.pinCode,
          latitude: s.latitude,
          longitude: s.longitude,
          operatingHours: s.operatingHours,
          status: s.status,
          isOpen: s.isOpen,
          isDemo: s.isDemo,
          images: s.images,
          amenities: s.amenities,
          vehicleTypes: s.vehicleTypes,
          avgRating: s.status === StationStatus.APPROVED ? 4.8 : 0,
          totalReviews: s.status === StationStatus.APPROVED ? 1 : 0,
          connectors: {
            create: s.connectors.map((c) => ({
              name: c.name,
              connectorType: c.connectorType,
              powerKw: c.powerKw,
              pricePerKwh: c.pricePerKwh,
              totalPorts: c.totalPorts,
              availablePorts: c.availablePorts,
              isOperational: true,
            })),
          },
        },
        include: { connectors: true },
      });
      createdStationIds.push(station.id);

      if (station.status === StationStatus.APPROVED) {
        await prisma.review.create({
          data: {
            userId: rider.id,
            stationId: station.id,
            rating: 5,
            comment: "Clean charging bay, accurate connector availability, and fast session start.",
          },
        });
      }
    }

    // Create sample favorite, booking, payment, notifications, support request
    const firstStation = await prisma.chargingStation.findFirst({
      where: { status: StationStatus.APPROVED },
      include: { connectors: true },
    });

    if (firstStation && firstStation.connectors[0]) {
      const conn = firstStation.connectors[0];
      const slotDate = formatDateOffset(1);
      const energyAmount = 20 * conn.pricePerKwh;
      const platformFee = Math.round(energyAmount * 0.05 * 100) / 100;
      const gstAmount = Math.round(platformFee * 0.18 * 100) / 100;
      const totalAmount = Math.round((energyAmount + platformFee + gstAmount) * 100) / 100;

      const booking = await prisma.booking.create({
        data: {
          bookingCode: "VLT-DEMO-1001",
          userId: rider.id,
          stationId: firstStation.id,
          connectorId: conn.id,
          vehicleId: primaryVehicleId,
          vehicleLabel: "Tata Nexon EV LR",
          vehicleNumber: "TN09EV4501",
          connectorType: conn.connectorType,
          slotDate,
          startTime: "10:00",
          endTime: "11:00",
          portNumber: 1,
          activeLockKey: `${conn.id}:${slotDate}:10:00:1`,
          estimatedKwh: 20,
          pricePerKwh: conn.pricePerKwh,
          energyAmount,
          platformFee,
          gstAmount,
          totalAmount,
          status: BookingStatus.CONFIRMED,
        },
      });

      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          userId: rider.id,
          amount: totalAmount,
          currency: "INR",
          provider: "RAZORPAY",
          razorpayOrderId: "order_demo_voltgo_1001",
          razorpayPaymentId: "pay_demo_voltgo_1001",
          razorpaySignature: "demo_verified_signature",
          status: PaymentStatus.PAID,
          receiptNumber: "RCPT-VLT-1001",
          verifiedAt: new Date(),
        },
      });

      await prisma.favorite.create({
        data: {
          userId: rider.id,
          stationId: firstStation.id,
        },
      });
    }

    await prisma.notification.createMany({
      data: [
        {
          userId: rider.id,
          title: "Welcome to VOLTGO",
          message:
            "Your EV rider account is ready. Try Live Station Map or Emergency Mode anytime.",
          type: "SYSTEM",
          link: "/explore",
        },
        {
          userId: owner.id,
          title: "Station Pending Approval",
          message:
            "VOLTGO Madurai Temple City Charge is queued for admin verification.",
          type: "STATION",
          link: "/owner",
        },
        {
          userId: admin.id,
          title: "1 Station Awaiting Approval",
          message:
            "Review VOLTGO Madurai Temple City Charge in the Admin Station Approval queue.",
          type: "STATION",
          link: "/admin",
        },
      ],
    });

    await prisma.supportRequest.create({
      data: {
        userId: rider.id,
        name: rider.name,
        email: rider.email,
        phone: rider.phone,
        type: SupportType.SUPPORT,
        subject: "RFID Card & App Sync Query",
        message: "Can I link my physical RFID tag with my VOLTGO account for tap-to-charge?",
        status: SupportStatus.OPEN,
      },
    });
  }

  console.log("VOLTGO seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
