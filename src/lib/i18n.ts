export type Locale = "en" | "ta";

export const dictionaries = {
  en: {
    brand: "VOLTGO",
    tagline: "Your Power. Your Journey.",
    nav: {
      explore: "Find Stations",
      emergency: "Emergency Mode",
      calculators: "EV Tools",
      dashboard: "Dashboard",
      owner: "Owner Portal",
      admin: "Admin",
      login: "Login",
      register: "Get Started",
      logout: "Logout",
    },
    hero: {
      badge: "3D Smart EV Charging & Navigation Network",
      headline: "Never Run Out of Power.",
      subtitle: "Find, book and charge your EV at nearby charging stations.",
      getStarted: "Get Started",
      findStations: "Find Charging Stations",
      emergencyBtn: "VOLTGO Emergency Mode",
      searchPlaceholder: "Enter city, area, or PIN code (e.g. Chennai, 600001)...",
      searchAction: "Search",
      useGps: "Use My GPS",
    },
    sections: {
      howItWorks: "How VOLTGO Works",
      nearbyTitle: "Registered Charging Stations",
      featuresTitle: "Built for Every Electric Rider",
      testimonialsTitle: "Trusted by EV Riders & Host Partners",
      toolsTitle: "Smart EV Calculators",
    },
    emergency: {
      title: "VOLTGO EMERGENCY MODE",
      subtitle:
        "Low battery? Enter your current battery level and your vehicle's estimated remaining range to locate reachable stations immediately.",
      batteryLabel: "Current Battery (%)",
      rangeLabel: "Estimated Remaining Range (km)",
      rangeDisclaimer:
        "Estimates are approximate. Real-world range depends on speed, terrain, load, weather, and battery health.",
      evTypeLabel: "EV Type",
      findNearest: "Scan Reachable Stations",
      navigateNow: "Navigate Now",
      assistTitle: "Need Roadside / Emergency Charging Assistance?",
    },
    common: {
      demoBadge: "Demo Station",
      available: "Available",
      unavailable: "Unavailable",
      reserveSlot: "Reserve Charging Slot",
      directions: "Get Directions",
      openGoogleMaps: "Open in Google Maps",
      noTrafficDisclaimer: "Estimated travel time from OpenStreetMap OSRM (live traffic not included).",
      emptyStations: "No matching approved charging stations found in this area yet.",
    },
  },
  ta: {
    brand: "VOLTGO",
    tagline: "உங்கள் சக்தி. உங்கள் பயணம்.",
    nav: {
      explore: "நிலையங்கள்",
      emergency: "அவசர நிலை",
      calculators: "EV கருவிகள்",
      dashboard: "டாஷ்போர்டு",
      owner: "உரிமையாளர்",
      admin: "நிர்வாகி",
      login: "உள்நுழைக",
      register: "தொடங்குக",
      logout: "வெளியேறு",
    },
    hero: {
      badge: "3D ஸ்மார்ட் EV சார்ஜிங் மற்றும் வழிகாட்டி தளம்",
      headline: "சக்தி ஒருபோதும் தீராத பயணம்.",
      subtitle: "அருகிலுள்ள EV சார்ஜிங் நிலையங்களைக் கண்டறிந்து, முன்பதிவு செய்து சார்ஜ் செய்யுங்கள்.",
      getStarted: "தொடங்குக",
      findStations: "நிலையங்களைக் கண்டறிக",
      emergencyBtn: "VOLTGO அவசர நிலை",
      searchPlaceholder: "நகரம், பகுதி அல்லது பின் குறியீட்டை உள்ளிடவும் (எ.கா. Chennai, 600001)...",
      searchAction: "தேடு",
      useGps: "என் GPS இடம்",
    },
    sections: {
      howItWorks: "VOLTGO எவ்வாறு செயல்படுகிறது",
      nearbyTitle: "பதிவுசெய்யப்பட்ட சார்ஜிங் நிலையங்கள்",
      featuresTitle: "அனைத்து EV பயணிகளுக்கும் சிறப்பம்சங்கள்",
      testimonialsTitle: "EV பயணிகள் மற்றும் உரிமையாளர்களின் கருத்துகள்",
      toolsTitle: "ஸ்மார்ட் EV கணக்கீட்டு கருவிகள்",
    },
    emergency: {
      title: "VOLTGO அவசர நிலை",
      subtitle:
        "பேட்டரி குறைவாக உள்ளதா? உடனடியாக சென்றடையக்கூடிய சார்ஜிங் நிலையங்களைக் காண பேட்டரி சதவீதம் மற்றும் மதிப்பிடப்பட்ட பயண தூரத்தை உள்ளிடவும்.",
      batteryLabel: "தற்போதைய பேட்டரி (%)",
      rangeLabel: "மதிப்பிடப்பட்ட மீதமுள்ள தூரம் (கி.மீ)",
      rangeDisclaimer:
        "தூர மதிப்பீடுகள் தோராயமானவை. வேகம், சாலை நிலை மற்றும் பேட்டரி ஆரோக்கியத்தைப் பொறுத்து மாறுபடும்.",
      evTypeLabel: "EV வகை",
      findNearest: "அருகிலுள்ள நிலையங்களைத் தேடு",
      navigateNow: "இப்போது வழிகாட்டு",
      assistTitle: "அவசர சாலை உதவி தேவையா?",
    },
    common: {
      demoBadge: "மாதிரி நிலையம்",
      available: "கிடைக்கிறது",
      unavailable: "கிடைக்கவில்லை",
      reserveSlot: "ஸ்லாட் முன்பதிவு செய்க",
      directions: "வழி காட்டு",
      openGoogleMaps: "Google Maps-இல் திறக்க",
      noTrafficDisclaimer: "OpenStreetMap OSRM வழிகாட்டல் நேரம் (நேரடி போக்குவரத்து தகவல் இல்லை).",
      emptyStations: "இந்தப் பகுதியில் அங்கீகரிக்கப்பட்ட சார்ஜிங் நிலையங்கள் எதுவும் இல்லை.",
    },
  },
} as const;

export function getDictionary(locale?: string | null) {
  return locale === "ta" ? dictionaries.ta : dictionaries.en;
}
