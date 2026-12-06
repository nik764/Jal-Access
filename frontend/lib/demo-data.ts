export type DemoRole = "farmer" | "owner" | "administrator";
export type DemoPricing = "hourly" | "area" | "fixed";
export type DemoBookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "completed";
export type DemoPaymentStatus = "pending" | "paid";

export type DemoUser = {
  id: string;
  name: string;
  phone: string;
  role: DemoRole;
  village: string;
  suspended: boolean;
};

export type DemoTubewell = {
  id: string;
  ownerId: string;
  name: string;
  village: string;
  address: string;
  pricing: DemoPricing;
  rate: number;
  unit: string;
  available: boolean;
};

export type DemoBooking = {
  id: string;
  farmerId: string;
  tubewellId: string;
  date: string;
  start: string;
  hours: number;
  amount: number;
  status: DemoBookingStatus;
  paymentMethod: "cash" | "razorpay-demo";
};

export type DemoPayment = {
  id: string;
  bookingId: string;
  amount: number;
  status: DemoPaymentStatus;
  method: "cash" | "razorpay-demo";
};

export type DemoNotification = {
  id: string;
  role: DemoRole;
  text: string;
  textHi: string;
  read: boolean;
};

export type DemoData = {
  version: 1;
  users: DemoUser[];
  tubewells: DemoTubewell[];
  bookings: DemoBooking[];
  payments: DemoPayment[];
  notifications: DemoNotification[];
};

const farmers = [
  ["farmer-1", "Ramesh Kumar", "9999999991", "Khatauli"],
  ["farmer-2", "Sunita Devi", "9876500012", "Jansath"],
  ["farmer-3", "Vijay Pal", "9876500013", "Sardhana"],
  ["farmer-4", "Meena Rani", "9876500014", "Shamli"],
  ["farmer-5", "Arun Tyagi", "9876500015", "Modinagar"],
  ["farmer-6", "Pooja Chaudhary", "9876500016", "Budhana"],
  ["farmer-7", "Naresh Singh", "9876500017", "Mawana"],
  ["farmer-8", "Geeta Malik", "9876500018", "Loni"],
];

const owners = [
  ["owner-1", "Suresh Malik", "9999999992", "Khatauli"],
  ["owner-2", "Amit Chaudhary", "9876500022", "Meerut"],
  ["owner-3", "Rajendra Singh", "9876500023", "Shamli"],
  ["owner-4", "Dinesh Tyagi", "9876500024", "Ghaziabad"],
  ["owner-5", "Kavita Rani", "9876500025", "Muzaffarnagar"],
];

function day(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function createDemoData(): DemoData {
  const users: DemoUser[] = [
    ...farmers.map(([id, name, phone, village]) => ({ id, name, phone, role: "farmer" as const, village, suspended: false })),
    ...owners.map(([id, name, phone, village]) => ({ id, name, phone, role: "owner" as const, village, suspended: false })),
    { id: "admin-1", name: "Jal Access Admin", phone: "9999999993", role: "administrator", village: "Muzaffarnagar", suspended: false },
  ];

  const tubewells: DemoTubewell[] = [
    ["well-1", "owner-1", "Green Fields Tubewell", "Khatauli", "Bhainsi Road", "hourly", 650, "hour"],
    ["well-2", "owner-1", "Malik Farm Borewell", "Jansath", "Mirapur Road", "area", 900, "bigha"],
    ["well-3", "owner-2", "Chaudhary Deep Bore", "Meerut", "Daurala", "fixed", 1500, "session"],
    ["well-4", "owner-2", "Ganga Canal Side Well", "Sardhana", "Binauli Road", "hourly", 550, "hour"],
    ["well-5", "owner-3", "Shamli Kisan Tubewell", "Shamli", "Kandhla Road", "area", 800, "bigha"],
    ["well-6", "owner-3", "Kairana Water Point", "Kairana", "Un Road", "hourly", 600, "hour"],
    ["well-7", "owner-4", "Tyagi Irrigation Point", "Modinagar", "Hapur Road", "fixed", 1300, "session"],
    ["well-8", "owner-4", "Hindon Valley Borewell", "Ghaziabad", "Muradnagar", "hourly", 700, "hour"],
    ["well-9", "owner-5", "Budhana Kisan Well", "Budhana", "Bitaoda Road", "area", 850, "bigha"],
    ["well-10", "owner-5", "Upper Ganga Farm Well", "Mawana", "Parikshitgarh Road", "hourly", 575, "hour"],
  ].map(([id, ownerId, name, village, address, pricing, rate, unit]) => ({
    id: String(id), ownerId: String(ownerId), name: String(name), village: String(village), address: String(address),
    pricing: pricing as DemoPricing, rate: Number(rate), unit: String(unit), available: true,
  }));

  const bookingRows: [string, string, number, DemoBookingStatus, "cash" | "razorpay-demo"][] = [
    ["farmer-1", "well-1", -1, "confirmed", "cash"],
    ["farmer-2", "well-3", 1, "pending", "cash"],
    ["farmer-3", "well-4", 2, "confirmed", "razorpay-demo"],
    ["farmer-4", "well-5", -3, "completed", "cash"],
    ["farmer-5", "well-7", 3, "pending", "cash"],
    ["farmer-6", "well-2", -2, "completed", "razorpay-demo"],
    ["farmer-7", "well-8", 4, "confirmed", "cash"],
    ["farmer-8", "well-9", -4, "rejected", "cash"],
    ["farmer-1", "well-10", 5, "pending", "cash"],
    ["farmer-2", "well-6", -5, "completed", "razorpay-demo"],
    ["farmer-3", "well-1", 6, "confirmed", "cash"],
    ["farmer-4", "well-3", -6, "cancelled", "cash"],
    ["farmer-5", "well-5", 7, "pending", "cash"],
    ["farmer-6", "well-8", -7, "completed", "razorpay-demo"],
    ["farmer-7", "well-2", 8, "confirmed", "cash"],
  ];
  const bookings = bookingRows.map(([farmerId, tubewellId, offset, status, paymentMethod], index) => {
    const tubewell = tubewells.find(item => item.id === tubewellId)!;
    return {
      id: `booking-${index + 1}`,
      farmerId,
      tubewellId,
      date: day(offset),
      start: `${String(7 + index % 8).padStart(2, "0")}:00`,
      hours: 2,
      amount: tubewell.pricing === "fixed" ? tubewell.rate : tubewell.rate * (tubewell.pricing === "area" ? 1 : 2),
      status,
      paymentMethod,
    };
  });
  const payments = bookings.map((booking, index) => ({
    id: `payment-${index + 1}`,
    bookingId: booking.id,
    amount: booking.amount,
    status: "pending" as const,
    method: booking.paymentMethod,
  }));
  const notifications: DemoNotification[] = [
    { id: "notification-1", role: "farmer", text: "Your upcoming water booking is ready to review.", textHi: "आपकी आगामी पानी बुकिंग देखने के लिए तैयार है।", read: false },
    { id: "notification-2", role: "owner", text: "New irrigation requests are waiting for your response.", textHi: "सिंचाई के नए अनुरोध आपके जवाब की प्रतीक्षा में हैं।", read: false },
    { id: "notification-3", role: "administrator", text: "Demo platform records have been loaded.", textHi: "डेमो प्लेटफ़ॉर्म रिकॉर्ड लोड हो गए हैं।", read: false },
    { id: "notification-4", role: "farmer", text: "A demo payment receipt is available in Payments.", textHi: "भुगतान में डेमो रसीद उपलब्ध है।", read: true },
  ];
  return { version: 1, users, tubewells, bookings, payments, notifications };
}

export function readDemoData(): DemoData {
  try {
    const stored = localStorage.getItem("jal-access-demo-data");
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (parsed && typeof parsed === "object" && (parsed as DemoData).version === 1 &&
        Array.isArray((parsed as DemoData).users) && Array.isArray((parsed as DemoData).tubewells) &&
        Array.isArray((parsed as DemoData).bookings) && Array.isArray((parsed as DemoData).payments) &&
        Array.isArray((parsed as DemoData).notifications)) return parsed as DemoData;
    }
  } catch {
    localStorage.removeItem("jal-access-demo-data");
  }
  const fresh = createDemoData();
  localStorage.setItem("jal-access-demo-data", JSON.stringify(fresh));
  return fresh;
}

export function saveDemoData(data: DemoData) {
  localStorage.setItem("jal-access-demo-data", JSON.stringify(data));
}
