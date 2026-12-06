"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Activity, BadgeIndianRupee, Bell, CalendarDays, Check, CheckCircle2, ChevronRight, CircleHelp,
  Clock3, Droplets, IndianRupee, Languages, LogOut, MapPin, Pencil, Plus, Search, ShieldCheck,
  Sprout, TrendingUp, Users, WalletCards, X,
} from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { createDemoData, DemoBooking, DemoData, DemoPayment, DemoPricing, DemoRole, DemoTubewell, readDemoData, saveDemoData } from "@/lib/demo-data";

type Props = { role: DemoRole; userId: string; name: string };
type Section = "overview" | "discover" | "bookings" | "payments" | "mitra" | "wells" | "requests" | "earnings" | "records" | "users" | "profile";
type ChatMessage = { from: "user" | "assistant"; text: string };

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const money = (amount: number) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const statusClass: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800", confirmed: "bg-blue-100 text-blue-800",
  completed: "bg-emerald-100 text-emerald-800", rejected: "bg-rose-100 text-rose-800",
  cancelled: "bg-slate-100 text-slate-600", paid: "bg-emerald-100 text-emerald-800",
};

export default function DemoApp({ role, userId, name }: Props) {
  const { language, setLanguage } = useLocale();
  const hi = language === "hi";
  const [data, setData] = useState<DemoData | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [search, setSearch] = useState("");
  const [selectedWell, setSelectedWell] = useState<DemoTubewell | null>(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [editingWell, setEditingWell] = useState("");
  const [confirmPayment, setConfirmPayment] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { setData(readDemoData()); }, []);
  const me = data?.users.find(user => user.id === userId);
  const farmerBookings = useMemo(() => data?.bookings.filter(item => item.farmerId === userId) ?? [], [data, userId]);
  const ownedWells = useMemo(() => data?.tubewells.filter(item => item.ownerId === userId) ?? [], [data, userId]);
  const visibleBookings = role === "farmer" ? farmerBookings : role === "owner"
    ? data?.bookings.filter(item => ownedWells.some(well => well.id === item.tubewellId)) ?? [] : data?.bookings ?? [];
  const visibleWells = role === "owner" ? ownedWells : data?.tubewells ?? [];
  const payments = role === "farmer"
    ? data?.payments.filter(payment => farmerBookings.some(booking => booking.id === payment.bookingId)) ?? []
    : role === "owner" ? data?.payments.filter(payment => visibleBookings.some(booking => booking.id === payment.bookingId)) ?? [] : data?.payments ?? [];
  const notifications = data?.notifications.filter(item => item.role === role) ?? [];
  const t = (en: string, hindi: string) => hi ? hindi : en;

  const save = (change: (current: DemoData) => DemoData) => {
    if (!data) return;
    const updated = change(data);
    saveDemoData(updated);
    setData(updated);
  };
  const announce = (text: string) => { setNotice(text); setMessage(""); window.setTimeout(() => setNotice(""), 3800); };
  const logout = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/demo/session", { method: "DELETE" });
      if (!response.ok) throw new Error(t("Could not sign out.", "लॉगआउट नहीं हो सका।"));
      window.location.replace("/");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : t("Could not sign out.", "लॉगआउट नहीं हो सका।"));
      setBusy(false);
    }
  };
  const reset = () => {
    const seeded = createDemoData();
    saveDemoData(seeded);
    setData(seeded);
    setSection("overview");
    announce(t("Demo records have been restored.", "डेमो रिकॉर्ड फिर से सेट हो गए हैं।"));
  };
  const createBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedWell || !data) return;
    const form = new FormData(event.currentTarget);
    const hours = Math.max(1, Number(form.get("hours")));
    const amount = selectedWell.pricing === "fixed" ? selectedWell.rate : selectedWell.pricing === "area" ? selectedWell.rate : selectedWell.rate * hours;
    const method = form.get("payment") === "razorpay-demo" ? "razorpay-demo" as const : "cash" as const;
    const booking: DemoBooking = {
      id: `booking-${Date.now()}`, farmerId: userId, tubewellId: selectedWell.id,
      date: String(form.get("date")), start: String(form.get("start")), hours, amount, status: "pending", paymentMethod: method,
    };
    const payment: DemoPayment = { id: `payment-${Date.now()}`, bookingId: booking.id, amount, status: "pending", method };
    save(current => ({
      ...current, bookings: [booking, ...current.bookings], payments: [payment, ...current.payments],
      notifications: [{ id: `notification-${Date.now()}`, role: "owner", text: `New booking request from ${me?.name || name}.`, textHi: `${me?.name || name} से नई बुकिंग का अनुरोध।`, read: false }, ...current.notifications],
    }));
    setSelectedWell(null);
    setSection("bookings");
    announce(t("Booking request sent. Your owner will respond shortly.", "बुकिंग अनुरोध भेज दिया गया। ट्यूबवेल मालिक जल्द जवाब देंगे।"));
  };
  const updateBooking = (booking: DemoBooking, status: DemoBooking["status"]) => {
    save(current => ({
      ...current,
      bookings: current.bookings.map(item => item.id === booking.id ? { ...item, status } : item),
      notifications: [{ id: `notification-${Date.now()}`, role: "farmer", text: `Your booking ${booking.id} is now ${status}.`, textHi: `आपकी बुकिंग की स्थिति अब ${status === "confirmed" ? "मंजूर" : status === "rejected" ? "नामंजूर" : status} है।`, read: false }, ...current.notifications],
    }));
    announce(t(status === "confirmed" ? "Booking approved." : status === "rejected" ? "Booking declined." : "Booking updated.", status === "confirmed" ? "बुकिंग मंजूर हुई।" : status === "rejected" ? "बुकिंग नामंजूर हुई।" : "बुकिंग अपडेट हुई।"));
  };
  const pay = (payment: DemoPayment) => {
    save(current => ({
      ...current,
      payments: current.payments.map(item => item.id === payment.id ? { ...item, status: "paid" } : item),
    }));
    setConfirmPayment("");
    announce(payment.method === "cash"
      ? t("Cash receipt recorded in demo records.", "डेमो रिकॉर्ड में नकद रसीद दर्ज हुई।")
      : t("Demo payment successful. Demo transaction — no real money was charged.", "डेमो भुगतान सफल। यह डेमो लेन-देन है — कोई वास्तविक पैसा नहीं लिया गया।"));
  };
  const addWell = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const well: DemoTubewell = {
      id: `well-${Date.now()}`, ownerId: userId, name: String(form.get("name")).trim(),
      village: String(form.get("village")).trim(), address: String(form.get("address")).trim(),
      pricing: String(form.get("pricing")) as DemoPricing, rate: Number(form.get("rate")),
      unit: String(form.get("unit") || "hour"), available: true,
    };
    if (!well.name || !well.village || well.rate <= 0) return;
    save(current => ({ ...current, tubewells: [well, ...current.tubewells] }));
    event.currentTarget.reset();
    announce(t("Tubewell added to your demo listings.", "ट्यूबवेल आपकी डेमो सूची में जुड़ गया।"));
  };
  const editWell = (event: FormEvent<HTMLFormElement>, well: DemoTubewell) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save(current => ({ ...current, tubewells: current.tubewells.map(item => item.id === well.id
      ? { ...item, name: String(form.get("name")).trim(), village: String(form.get("village")).trim(), address: String(form.get("address")).trim(), rate: Number(form.get("rate")) } : item) }));
    setEditingWell("");
    announce(t("Tubewell details updated.", "ट्यूबवेल की जानकारी अपडेट हुई।"));
  };
  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save(current => ({ ...current, users: current.users.map(user => user.id === userId
      ? { ...user, name: String(form.get("name")).trim(), village: String(form.get("village")).trim(), phone: String(form.get("phone")).trim() } : user) }));
    announce(t("Profile updated in this demo.", "डेमो में प्रोफ़ाइल अपडेट हुई।"));
  };
  const askMitra = (event: { preventDefault: () => void }, question?: string) => {
    event.preventDefault();
    const input = (question ?? chatInput).trim();
    if (!input) return;
    const normalized = input.toLowerCase();
    const answer = normalized.includes("status") || normalized.includes("स्थिति") || normalized.includes("बुकिंग")
      ? t("Your bookings show Pending, Confirmed, Completed or Rejected. A new request remains pending until its tubewell owner responds.", "आपकी बुकिंग में लंबित, मंजूर, पूरी या नामंजूर स्थिति दिखती है। मालिक के जवाब तक नया अनुरोध लंबित रहता है।")
      : normalized.includes("find") || normalized.includes("search") || normalized.includes("खोज") || normalized.includes("ट्यूबवेल")
        ? t("Open Find water and search by tubewell name or nearby village. Each listing shows its location, availability and INR pricing.", "पानी खोजें खोलें और ट्यूबवेल के नाम या नज़दीकी गाँव से खोजें। सूची में स्थान, उपलब्धता और रुपये में दर दिखती है।")
        : normalized.includes("pay") || normalized.includes("payment") || normalized.includes("भुगतान") || normalized.includes("पैसे")
          ? t("Choose Cash or Razorpay Demo when booking. For a simulated online payment, open Payments and explicitly confirm it. No real money is charged.", "बुकिंग में नकद या Razorpay डेमो चुनें। ऑनलाइन भुगतान का अभ्यास करने के लिए भुगतान खोलें और पुष्टि करें। कोई वास्तविक पैसा नहीं लिया जाता।")
          : normalized.includes("irrigat") || normalized.includes("सिंच") || normalized.includes("फसल") || normalized.includes("crop")
            ? t("Water crops early in the morning or evening to reduce evaporation. Match irrigation frequency to soil moisture and the crop's growth stage.", "वाष्पीकरण घटाने के लिए सुबह जल्दी या शाम को सिंचाई करें। मिट्टी की नमी और फसल की अवस्था के अनुसार पानी दें।")
            : normalized.includes("book") || normalized.includes("बुक") || normalized.includes("पानी")
              ? t("Choose a tubewell in Find water, select a date and time, then submit your booking request. The owner can approve it from their Requests tab.", "पानी खोजें में ट्यूबवेल चुनें, तारीख़ और समय भरें और बुकिंग भेजें। मालिक अपने अनुरोध टैब से इसे मंजूर कर सकता है।")
              : t("Use the menu to explore. Farmers can book and track water; owners manage wells and requests; administrators review demo platform records. This is a local demo assistant, not live AI.", "मेन्यू से सुविधाएँ देखें। किसान पानी बुक कर सकते हैं; मालिक ट्यूबवेल और अनुरोध संभालते हैं; प्रशासक डेमो रिकॉर्ड देखते हैं। यह स्थानीय डेमो सहायक है, लाइव AI नहीं।");
    setChat(current => [...current, { from: "user", text: input }, { from: "assistant", text: answer }]);
    setChatInput("");
  };

  const tabs: { id: Section; label: string; icon: typeof Droplets }[] = role === "farmer"
    ? [{ id: "overview", label: t("Home", "होम"), icon: Activity }, { id: "discover", label: t("Find water", "पानी खोजें"), icon: Search }, { id: "bookings", label: t("Bookings", "बुकिंग"), icon: CalendarDays }, { id: "payments", label: t("Payments", "भुगतान"), icon: WalletCards }, { id: "mitra", label: "Jal Mitra", icon: CircleHelp }, { id: "profile", label: t("Profile", "प्रोफ़ाइल"), icon: Users }]
    : role === "owner"
      ? [{ id: "overview", label: t("Overview", "सारांश"), icon: Activity }, { id: "requests", label: t("Requests", "अनुरोध"), icon: CalendarDays }, { id: "wells", label: t("My tubewells", "मेरे ट्यूबवेल"), icon: Droplets }, { id: "earnings", label: t("Earnings", "कमाई"), icon: TrendingUp }, { id: "profile", label: t("Profile", "प्रोफ़ाइल"), icon: Users }]
      : [{ id: "overview", label: t("Overview", "सारांश"), icon: Activity }, { id: "users", label: t("Demo users", "डेमो उपयोगकर्ता"), icon: Users }, { id: "records", label: t("Records", "रिकॉर्ड"), icon: CalendarDays }];

  if (!data) return <main className="min-h-dvh bg-slate-50 p-8 text-center text-slate-600">{t("Loading your isolated demo workspace…", "आपका डेमो कार्यक्षेत्र खुल रहा है…")}</main>;
  const displayName = me?.name ?? name;
  const pendingCount = visibleBookings.filter(booking => booking.status === "pending").length;
  const revenue = payments.filter(payment => payment.status === "paid").reduce((total, payment) => total + payment.amount, 0);
  const overviewStats: { label: string; value: string | number; icon: typeof Droplets }[] = role === "farmer"
    ? [{ label: t("My bookings", "मेरी बुकिंग"), value: farmerBookings.length, icon: CalendarDays }, { label: t("Available tubewells", "उपलब्ध ट्यूबवेल"), value: data.tubewells.filter(well => well.available).length, icon: Droplets }, { label: t("Pending requests", "लंबित अनुरोध"), value: farmerBookings.filter(item => item.status === "pending").length, icon: Clock3 }, { label: t("Payments made", "भुगतान"), value: money(payments.filter(item => item.status === "paid").reduce((sum, item) => sum + item.amount, 0)), icon: WalletCards }]
    : role === "owner"
      ? [{ label: t("My tubewells", "मेरे ट्यूबवेल"), value: ownedWells.length, icon: Droplets }, { label: t("New requests", "नए अनुरोध"), value: pendingCount, icon: Clock3 }, { label: t("My bookings", "मेरी बुकिंग"), value: visibleBookings.length, icon: CalendarDays }, { label: t("Received", "प्राप्त राशि"), value: money(revenue), icon: IndianRupee }]
      : [{ label: t("Farmers", "किसान"), value: data.users.filter(user => user.role === "farmer").length, icon: Sprout }, { label: t("Tubewell owners", "ट्यूबवेल मालिक"), value: data.users.filter(user => user.role === "owner").length, icon: Users }, { label: t("Tubewells", "ट्यूबवेल"), value: data.tubewells.length, icon: Droplets }, { label: t("Bookings", "बुकिंग"), value: data.bookings.length, icon: CalendarDays }];

  return <main className="min-h-dvh bg-[#f3f7f5] text-slate-800">
    <div className="sticky top-0 z-30 flex min-h-9 items-center justify-center gap-2 bg-amber-400 px-3 py-1.5 text-center text-xs font-black uppercase tracking-wider text-amber-950">
      <ShieldCheck size={15}/>{t("DEMO MODE · Sample data only · No real payments", "डेमो मोड · केवल नमूना डेटा · कोई वास्तविक भुगतान नहीं")}
    </div>
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm"><Droplets size={25}/></div>
          <div><p className="font-black leading-tight text-emerald-950">Jal Access</p><p className="text-xs text-slate-500">{role === "farmer" ? t("Farmer workspace", "किसान कार्यक्षेत्र") : role === "owner" ? t("Tubewell owner", "ट्यूबवेल मालिक") : t("Platform administrator", "प्लेटफ़ॉर्म प्रशासक")}</p></div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button title={t("Switch language", "भाषा बदलें")} onClick={() => setLanguage(hi ? "en" : "hi")} className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-600 hover:bg-slate-50"><Languages size={17}/><span className="hidden sm:inline">{hi ? "English" : "हिन्दी"}</span></button>
          <details className="relative">
            <summary aria-label={t("Notifications", "सूचनाएँ")} className="relative flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"><Bell size={18}/>{notifications.some(item => !item.read) && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500"/>}</summary>
            <div className="absolute right-0 top-12 z-30 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
              <p className="px-2 pb-2 font-bold">{t("Demo notifications", "डेमो सूचनाएँ")}</p>
              {notifications.length ? notifications.slice(0, 5).map(item => <p key={item.id} className="border-t border-slate-100 px-2 py-2 text-sm">{hi ? item.textHi : item.text}</p>) : <p className="px-2 py-2 text-sm text-slate-500">{t("No notifications.", "कोई सूचना नहीं।")}</p>}
              <button onClick={() => save(current => ({ ...current, notifications: current.notifications.map(item => item.role === role ? { ...item, read: true } : item) }))} className="mt-1 w-full rounded-lg bg-emerald-50 p-2 text-sm font-bold text-emerald-800">{t("Mark all read", "सभी पढ़ी हुई करें")}</button>
            </div>
          </details>
          <div className="hidden text-right sm:block"><p className="text-sm font-bold">{displayName}</p><p className="text-xs capitalize text-slate-500">{role === "administrator" ? "admin" : role}</p></div>
          <button disabled={busy} onClick={() => void logout()} aria-label={t("Log out", "लॉग आउट")} className="flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-3 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"><LogOut size={17}/><span className="hidden sm:inline">{t("Logout", "लॉग आउट")}</span></button>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-7">
      <div className="mb-5 overflow-x-auto">
        <nav className="flex min-w-max gap-2">
          {tabs.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setSection(id); setMessage(""); }} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${section === id ? "bg-emerald-800 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:bg-emerald-50"}`}><Icon size={17}/>{label}</button>)}
        </nav>
      </div>
      {(notice || message) && <p role={message ? "alert" : "status"} className={`mb-4 rounded-xl p-3 text-sm font-medium ${message ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800"}`}>{message || notice}</p>}

      {section === "overview" && <>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm font-semibold text-emerald-800">{t("Welcome back", "वापसी पर स्वागत है")}</p><h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">{displayName}</h1><p className="mt-1 text-sm text-slate-500">{t("Your Jal Access demonstration workspace", "आपका Jal Access डेमो कार्यक्षेत्र")}</p></div>
          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm text-slate-600 shadow-sm"><MapPin size={16} className="text-emerald-700"/>{me?.village || "Muzaffarnagar"}{role === "farmer" && <span>· {t("Western Uttar Pradesh", "पश्चिमी उत्तर प्रदेश")}</span>}</div>
        </div>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {overviewStats.map(({ label, value, icon: CardIcon }) => <article key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500">{label}</p><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-800"><CardIcon size={20}/></span></div><p className="mt-4 text-3xl font-black text-slate-900">{value}</p></article>)}
        </section>
        {role === "administrator" && <section className="mt-5 grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="font-black">{t("Booking status", "बुकिंग स्थिति")}</h2><div className="mt-4 space-y-3">{(["pending", "confirmed", "completed", "rejected"] as const).map(status => { const count = data.bookings.filter(item => item.status === status).length; return <div key={status}><div className="mb-1 flex justify-between text-sm"><span className="capitalize">{t(status, status === "pending" ? "लंबित" : status === "confirmed" ? "मंजूर" : status === "completed" ? "पूरी" : "नामंजूर")}</span><b>{count}</b></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${Math.max(3, count / Math.max(data.bookings.length, 1) * 100)}%` }}/></div></div>; })}</div></article>
          <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="font-black">{t("Payments overview", "भुगतान सारांश")}</h2><p className="mt-5 text-3xl font-black text-emerald-800">{money(revenue)}</p><p className="mt-1 text-sm text-slate-500">{t("Simulated payments marked paid", "डेमो भुगतान जो सफल हुए")}</p><p className="mt-4 border-t pt-3 text-sm text-slate-600">{t("Payments in records", "कुल भुगतान रिकॉर्ड")}: {data.payments.length}</p></article>
        </section>}
        <section className="mt-5 grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><h2 className="font-black">{role === "farmer" ? t("Recent bookings", "हाल की बुकिंग") : role === "owner" ? t("Booking requests", "बुकिंग अनुरोध") : t("Recent activity", "हाल की गतिविधि")}</h2><button onClick={() => setSection(role === "farmer" ? "bookings" : role === "owner" ? "requests" : "records")} className="text-sm font-bold text-emerald-800">{t("View all", "सभी देखें")} <ChevronRight className="inline" size={15}/></button></div>
            {visibleBookings.slice(0, 4).map(booking => <BookingRow key={booking.id} booking={booking} data={data} role={role} hi={hi}/>)}
            {!visibleBookings.length && <Empty text={t("No bookings yet.", "अभी कोई बुकिंग नहीं है।")}/>}
          </article>
          <article className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-800 to-teal-700 p-5 text-white shadow-sm">
            <p className="text-sm font-semibold text-emerald-100">{t("Explore Jal Access", "Jal Access देखें")}</p>
            <h2 className="mt-2 text-2xl font-black">{role === "farmer" ? t("Water for your next crop.", "अगली फसल के लिए पानी।") : role === "owner" ? t("Put your tubewell to work.", "अपने ट्यूबवेल का बेहतर उपयोग करें।") : t("A connected water network.", "एक जुड़ा हुआ जल नेटवर्क।")}</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-emerald-50">{role === "farmer" ? t("Discover nearby water sources and request a time that works for your field.", "नज़दीकी जल स्रोत खोजें और अपने खेत के लिए सही समय बुक करें।") : role === "owner" ? t("Keep your listing current and respond quickly to farmer requests.", "अपनी सूची अपडेट रखें और किसान अनुरोधों का जल्दी जवाब दें।") : t("Review sample platform activity across the Muzaffarnagar and Meerut region.", "मुज़फ़्फ़रनगर और मेरठ क्षेत्र की नमूना गतिविधियाँ देखें।")}</p>
            <button onClick={() => setSection(role === "farmer" ? "discover" : role === "owner" ? "wells" : "records")} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-emerald-900">{role === "farmer" ? t("Find a tubewell", "ट्यूबवेल खोजें") : role === "owner" ? t("Manage listings", "सूची संभालें") : t("Review records", "रिकॉर्ड देखें")}<ChevronRight size={17}/></button>
          </article>
        </section>
      </>}

      {section === "discover" && role === "farmer" && <>
        <PageHeading title={t("Available tubewells", "उपलब्ध ट्यूबवेल")} subtitle={t("Search nearby listings, compare prices and book a time.", "नज़दीकी ट्यूबवेल खोजें, दरें देखें और समय बुक करें।")}/>
        <label className="mb-4 flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4"><Search size={18} className="text-slate-400"/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Search by name or village…", "नाम या गाँव से खोजें…")} className="w-full outline-none"/></label>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.tubewells.filter(well => well.available && `${well.name} ${well.village} ${well.address}`.toLowerCase().includes(search.toLowerCase())).map(well => <article key={well.id} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between"><span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-800"><Droplets size={21}/></span><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">{t("Available", "उपलब्ध")}</span></div>
            <h2 className="mt-4 text-lg font-black">{well.name}</h2><p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={15}/>{well.village} · {well.address}</p>
            <p className="mt-4 text-2xl font-black text-emerald-800">{money(well.rate)}<span className="ml-1 text-sm font-medium text-slate-500">/ {well.pricing === "hourly" ? t("hour", "घंटा") : well.pricing === "area" ? t("bigha", "बीघा") : t("session", "सत्र")}</span></p>
            <p className="mt-1 text-xs text-slate-500">{t("Owner", "मालिक")}: {data.users.find(user => user.id === well.ownerId)?.name}</p>
            <button onClick={() => setSelectedWell(well)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 font-bold text-white hover:bg-emerald-800"><CalendarDays size={17}/>{t("Book water", "पानी बुक करें")}</button>
          </article>)}
          {!data.tubewells.some(well => well.available && `${well.name} ${well.village} ${well.address}`.toLowerCase().includes(search.toLowerCase())) && <Empty text={t("No matching tubewells. Try another location.", "कोई ट्यूबवेल नहीं मिला। दूसरी जगह खोजें।")}/>}
        </div>
      </>}

      {section === "bookings" && role === "farmer" && <><PageHeading title={t("My bookings", "मेरी बुकिंग")} subtitle={t("Track your requests and view your booking history.", "अनुरोध की स्थिति और बुकिंग इतिहास देखें।")}/><div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">{farmerBookings.length ? farmerBookings.map(booking => <BookingRow key={booking.id} booking={booking} data={data} role={role} hi={hi}/>) : <Empty text={t("No bookings yet. Find a tubewell to get started.", "अभी कोई बुकिंग नहीं। शुरू करने के लिए ट्यूबवेल खोजें।")}/>}</div></>}

      {section === "payments" && role === "farmer" && <><PageHeading title={t("Payments", "भुगतान")} subtitle={t("Cash and simulated Razorpay demo payments.", "नकद और Razorpay डेमो भुगतान।")}/><DemoPaymentPanel payments={payments} bookings={data.bookings} data={data} confirmPayment={confirmPayment} setConfirmPayment={setConfirmPayment} pay={pay} hi={hi}/></>}

      {section === "requests" && role === "owner" && <><PageHeading title={t("Customer bookings", "ग्राहक बुकिंग")} subtitle={t("Review farmer requests and manage each booking status.", "किसान अनुरोध देखें और बुकिंग की स्थिति अपडेट करें।")}/><div className="space-y-3">{visibleBookings.map(booking => <BookingRow key={booking.id} booking={booking} data={data} role={role} hi={hi} updateBooking={updateBooking}/>)}
        {!visibleBookings.length && <Empty text={t("No customer bookings yet.", "अभी कोई ग्राहक बुकिंग नहीं है।")}/>}</div></>}

      {section === "wells" && role === "owner" && <>
        <PageHeading title={t("Manage tubewells", "ट्यूबवेल संभालें")} subtitle={t("Add listings, edit prices and update availability.", "ट्यूबवेल जोड़ें, दरें बदलें और उपलब्धता अपडेट करें.")}/>
        <form onSubmit={addWell} className="mb-5 grid gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold">{t("Tubewell name", "ट्यूबवेल का नाम")}<input name="name" required maxLength={70} className="mt-1 h-11 w-full rounded-lg border px-3 font-normal"/></label>
          <label className="text-sm font-semibold">{t("Village / town", "गाँव / शहर")}<input name="village" required maxLength={70} defaultValue={me?.village} className="mt-1 h-11 w-full rounded-lg border px-3 font-normal"/></label>
          <label className="text-sm font-semibold">{t("Address", "पता")}<input name="address" maxLength={100} className="mt-1 h-11 w-full rounded-lg border px-3 font-normal"/></label>
          <div className="grid grid-cols-2 gap-2"><label className="text-sm font-semibold">{t("Price model", "मूल्य प्रकार")}<select name="pricing" className="mt-1 h-11 w-full rounded-lg border bg-white px-2 font-normal"><option value="hourly">{t("Hourly", "प्रति घंटा")}</option><option value="area">{t("Per bigha", "प्रति बीघा")}</option><option value="fixed">{t("Fixed session", "तय सत्र")}</option></select></label><label className="text-sm font-semibold">{t("Rate ₹", "दर ₹")}<input name="rate" type="number" min="1" step="1" required className="mt-1 h-11 w-full rounded-lg border px-2 font-normal"/></label></div>
          <button className="flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-700 font-bold text-white sm:col-span-2 lg:col-span-4"><Plus size={18}/>{t("Add tubewell", "ट्यूबवेल जोड़ें")}</button>
        </form>
        <div className="grid gap-3 md:grid-cols-2">{ownedWells.map(well => <article key={well.id} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          {editingWell === well.id ? <form onSubmit={event => editWell(event, well)} className="space-y-3"><input name="name" required defaultValue={well.name} className="h-11 w-full rounded-lg border px-3"/><div className="grid grid-cols-2 gap-2"><input name="village" required defaultValue={well.village} className="h-11 w-full rounded-lg border px-3"/><input name="rate" type="number" min="1" required defaultValue={well.rate} className="h-11 w-full rounded-lg border px-3"/></div><input name="address" defaultValue={well.address} className="h-11 w-full rounded-lg border px-3"/><div className="flex gap-2"><button className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white">{t("Save", "सहेजें")}</button><button type="button" onClick={() => setEditingWell("")} className="rounded-lg border px-4 py-2 font-bold">{t("Cancel", "रद्द करें")}</button></div></form> : <>
            <div className="flex items-start justify-between"><div><h2 className="font-black">{well.name}</h2><p className="mt-1 text-sm text-slate-500">{well.village} · {well.address}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${well.available ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{well.available ? t("Available", "उपलब्ध") : t("Unavailable", "अनुपलब्ध")}</span></div>
            <p className="mt-4 text-lg font-black text-emerald-800">{money(well.rate)} <span className="text-sm font-medium text-slate-500">/ {well.pricing === "hourly" ? t("hour", "घंटा") : well.pricing === "area" ? t("bigha", "बीघा") : t("session", "सत्र")}</span></p>
            <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => save(current => ({ ...current, tubewells: current.tubewells.map(item => item.id === well.id ? { ...item, available: !item.available } : item) }))} className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{well.available ? t("Close availability", "उपलब्धता बंद करें") : t("Make available", "उपलब्ध करें")}</button><button onClick={() => setEditingWell(well.id)} className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-bold"><Pencil size={14}/>{t("Edit", "बदलें")}</button></div>
          </>}
        </article>)}
        {!ownedWells.length && <Empty text={t("Add your first tubewell above.", "ऊपर अपना पहला ट्यूबवेल जोड़ें।")}/>}</div>
      </>}

      {section === "earnings" && role === "owner" && <><PageHeading title={t("Earnings & customer bookings", "कमाई और ग्राहक बुकिंग")} subtitle={t("Demo earnings update when simulated payments are confirmed.", "डेमो भुगतान की पुष्टि के बाद कमाई अपडेट होती है।")}/><div className="mb-4 grid gap-3 sm:grid-cols-3"><StatCard label={t("Payments received", "प्राप्त भुगतान")} value={money(revenue)} icon={IndianRupee}/><StatCard label={t("Outstanding", "बाकी राशि")} value={money(payments.filter(item => item.status === "pending").reduce((sum, item) => sum + item.amount, 0))} icon={Clock3}/><StatCard label={t("Customer bookings", "ग्राहक बुकिंग")} value={visibleBookings.length} icon={CalendarDays}/></div><DemoPaymentPanel payments={payments} bookings={data.bookings} data={data} confirmPayment={confirmPayment} setConfirmPayment={setConfirmPayment} pay={pay} hi={hi} canRecordCash/></>}

      {section === "records" && role === "administrator" && <><PageHeading title={t("Platform records", "प्लेटफ़ॉर्म रिकॉर्ड")} subtitle={t("Sample bookings, statuses and payment records across demo accounts.", "डेमो खातों की नमूना बुकिंग, स्थिति और भुगतान रिकॉर्ड।")}/><div className="mb-4 flex flex-wrap gap-2"><StatCard label={t("Bookings", "बुकिंग")} value={data.bookings.length} icon={CalendarDays}/><StatCard label={t("Payments", "भुगतान")} value={data.payments.length} icon={WalletCards}/><StatCard label={t("Confirmed revenue", "पुष्ट आय")} value={money(revenue)} icon={BadgeIndianRupee}/></div><div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">{t("Farmer", "किसान")}</th><th className="p-3">{t("Tubewell", "ट्यूबवेल")}</th><th className="p-3">{t("Date", "तारीख़")}</th><th className="p-3">{t("Amount", "राशि")}</th><th className="p-3">{t("Status", "स्थिति")}</th></tr></thead><tbody>{data.bookings.map(booking => <tr key={booking.id} className="border-t"><td className="p-3">{data.users.find(user => user.id === booking.farmerId)?.name}</td><td className="p-3">{data.tubewells.find(well => well.id === booking.tubewellId)?.name}</td><td className="p-3">{booking.date}</td><td className="p-3">{money(booking.amount)}</td><td className="p-3"><Status status={booking.status} hi={hi}/></td></tr>)}</tbody></table></div><h2 className="mb-2 mt-6 text-lg font-black">{t("Payment records", "भुगतान रिकॉर्ड")}</h2><DemoPaymentPanel payments={data.payments} bookings={data.bookings} data={data} confirmPayment={confirmPayment} setConfirmPayment={setConfirmPayment} pay={pay} hi={hi}/></>}

      {section === "users" && role === "administrator" && <><PageHeading title={t("Demo users", "डेमो उपयोगकर्ता")} subtitle={t("Sample accounts are isolated from real authentication and production records.", "नमूना खाते वास्तविक प्रमाणीकरण और प्रोडक्शन रिकॉर्ड से अलग हैं।")}/><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.users.map(user => <article key={user.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold capitalize">{user.role === "administrator" ? "admin" : user.role}</span>{user.suspended ? <X size={16} className="text-rose-600"/> : <CheckCircle2 size={16} className="text-emerald-600"/>}</div><h2 className="mt-3 font-black">{user.name}</h2><p className="mt-1 text-sm text-slate-500">{user.phone}</p><p className="text-sm text-slate-500">{user.village}</p></article>)}</div></>}

      {section === "mitra" && role === "farmer" && <><PageHeading title="Jal Mitra" subtitle={t("Local demo assistant · Predefined help in Hindi and English · Not a live AI service", "स्थानीय डेमो सहायक · हिंदी और अंग्रेज़ी में मदद · लाइव AI सेवा नहीं")}/><section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"><div className="flex items-center gap-3 bg-emerald-800 p-4 text-white"><span className="rounded-xl bg-white/15 p-2"><Sprout size={22}/></span><div><p className="font-black">Jal Mitra <span className="ml-1 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] uppercase text-amber-950">Demo</span></p><p className="text-xs text-emerald-100">{t("Ask about booking, payments or irrigation", "बुकिंग, भुगतान या सिंचाई के बारे में पूछें")}</p></div></div><div className="flex min-h-64 flex-col gap-3 bg-slate-50 p-4 sm:p-6">{!chat.length && <div className="my-auto text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"><CircleHelp size={27}/></div><p className="mt-3 font-bold">{t("Namaste! How can I help?", "नमस्ते! मैं कैसे मदद करूँ?")}</p><p className="mt-1 text-sm text-slate-500">{t("Pick a common question or type your own.", "कोई सवाल चुनें या अपना प्रश्न लिखें।")}</p></div>}{chat.map((item, index) => <p key={`${index}-${item.from}`} className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${item.from === "user" ? "self-end rounded-br-sm bg-emerald-700 text-white" : "self-start rounded-bl-sm border border-slate-200 bg-white text-slate-700"}`}>{item.text}</p>)}</div>      <div className="flex flex-wrap gap-2 border-t bg-white p-3">{[t("How do I book water?", "पानी कैसे बुक करें?"), t("How do I check status?", "बुकिंग स्थिति कैसे देखें?"), t("How do demo payments work?", "डेमो भुगतान कैसे करें?"), t("Irrigation tips", "सिंचाई सुझाव")].map(item => <button key={item} onClick={event => askMitra(event, item)} className="rounded-full border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">{item}</button>)}</div><form onSubmit={event => askMitra(event)} className="flex gap-2 border-t p-3"><input value={chatInput} onChange={event => setChatInput(event.target.value)} placeholder={t("Ask Jal Mitra…", "Jal Mitra से पूछें…")} className="h-11 min-w-0 flex-1 rounded-xl border px-3 text-sm outline-none focus:border-emerald-600"/><button className="rounded-xl bg-emerald-700 px-4 font-bold text-white">{t("Send", "भेजें")}</button></form></section></>}

      {section === "profile" && <><PageHeading title={t("My profile", "मेरी प्रोफ़ाइल")} subtitle={t("Update your local demo account details.", "अपने स्थानीय डेमो खाते की जानकारी बदलें।")}/><form onSubmit={saveProfile} className="max-w-xl space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><label className="block text-sm font-semibold">{t("Full name", "पूरा नाम")}<input name="name" required defaultValue={me?.name} className="mt-1 h-12 w-full rounded-xl border px-3 font-normal"/></label><label className="block text-sm font-semibold">{t("Mobile", "मोबाइल")}<input name="phone" required inputMode="tel" defaultValue={me?.phone} className="mt-1 h-12 w-full rounded-xl border px-3 font-normal"/></label><label className="block text-sm font-semibold">{t("Village / town", "गाँव / शहर")}<input name="village" required defaultValue={me?.village} className="mt-1 h-12 w-full rounded-xl border px-3 font-normal"/></label><button className="rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white">{t("Save profile", "प्रोफ़ाइल सहेजें")}</button></form></>}

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500"><p>Jal Access · {t("College project demonstration", "कॉलेज प्रोजेक्ट डेमो")}</p><button onClick={reset} className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-bold text-slate-700 hover:bg-slate-50">{t("Reset demo data", "डेमो डेटा रीसेट करें")}</button></footer>
    </div>

    {selectedWell && role === "farmer" && <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"><section className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7">
      <div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-emerald-800">{t("New water booking", "नई पानी बुकिंग")}</p><h2 className="mt-1 text-xl font-black">{selectedWell.name}</h2><p className="mt-1 text-sm text-slate-500">{selectedWell.village} · {money(selectedWell.rate)} / {selectedWell.pricing === "hourly" ? t("hour", "घंटा") : selectedWell.pricing === "area" ? t("bigha", "बीघा") : t("session", "सत्र")}</p></div><button onClick={() => setSelectedWell(null)} aria-label={t("Close", "बंद करें")} className="rounded-lg p-2 hover:bg-slate-100"><X size={20}/></button></div>
      <form onSubmit={createBooking} className="mt-5 space-y-4"><label className="block text-sm font-semibold">{t("Date", "तारीख़")}<input name="date" type="date" required min={today()} defaultValue={today()} className="mt-1 h-12 w-full rounded-xl border px-3 font-normal"/></label><div className="grid grid-cols-2 gap-3"><label className="text-sm font-semibold">{t("Start time", "शुरू होने का समय")}<input name="start" type="time" required defaultValue="07:00" className="mt-1 h-12 w-full rounded-xl border px-3 font-normal"/></label><label className="text-sm font-semibold">{t("Duration (hours)", "समय (घंटे)")}<input name="hours" type="number" required min="1" max="12" defaultValue="2" className="mt-1 h-12 w-full rounded-xl border px-3 font-normal"/></label></div><fieldset><legend className="mb-2 text-sm font-semibold">{t("Payment preference", "भुगतान का तरीका")}</legend><label className="flex cursor-pointer items-center gap-3 rounded-xl border p-3"><input type="radio" name="payment" value="cash" defaultChecked/><span><b>{t("Cash", "नकद")}</b><span className="block text-xs text-slate-500">{t("Pay the owner directly", "मालिक को सीधे भुगतान करें")}</span></span></label><label className="mt-2 flex cursor-pointer items-center gap-3 rounded-xl border p-3"><input type="radio" name="payment" value="razorpay-demo"/><span><b>Razorpay Demo</b><span className="block text-xs text-slate-500">{t("Simulated · no real charge", "डेमो · कोई वास्तविक भुगतान नहीं")}</span></span></label></fieldset><button className="h-12 w-full rounded-xl bg-emerald-700 font-bold text-white">{t("Send booking request", "बुकिंग अनुरोध भेजें")}</button></form>
    </section></div>}
  </main>;
}

function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="mb-5"><h1 className="text-2xl font-black tracking-tight">{title}</h1><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div>;
}

function Empty({ text }: { text: string }) {
  return <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500"><Droplets className="mx-auto mb-2 text-emerald-700" size={25}/>{text}</div>;
}

function Status({ status, hi }: { status: string; hi: boolean }) {
  const label = hi ? ({ pending: "लंबित", confirmed: "मंजूर", completed: "पूरी", rejected: "नामंजूर", cancelled: "रद्द", paid: "भुगतान हुआ" }[status] || status) : status;
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ${statusClass[status] || "bg-slate-100 text-slate-700"}`}>{label}</span>;
}

function BookingRow({ booking, data, role, hi, updateBooking }: {
  booking: DemoBooking; data: DemoData; role: DemoRole; hi: boolean;
  updateBooking?: (booking: DemoBooking, status: DemoBooking["status"]) => void;
}) {
  const well = data.tubewells.find(item => item.id === booking.tubewellId);
  const farmer = data.users.find(item => item.id === booking.farmerId);
  return <article className="border-b border-slate-100 py-4 last:border-0"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-[180px] flex-1"><p className="font-bold">{well?.name || "Tubewell"}{role !== "farmer" && farmer ? ` · ${farmer.name}` : ""}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500"><span className="inline-flex items-center gap-1"><CalendarDays size={14}/>{booking.date}</span><span>·</span><span className="inline-flex items-center gap-1"><Clock3 size={14}/>{booking.start} · {booking.hours} {hi ? "घंटे" : "hrs"}</span></p><p className="mt-1 text-sm font-semibold">{money(booking.amount)} <span className="font-normal text-slate-500">· {well?.village}</span></p></div><Status status={booking.status} hi={hi}/></div>
    {role === "owner" && booking.status === "pending" && updateBooking && <div className="mt-3 flex gap-2"><button onClick={() => updateBooking(booking, "confirmed")} className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-bold text-white"><Check size={15}/>{hi ? "मंजूर करें" : "Approve"}</button><button onClick={() => updateBooking(booking, "rejected")} className="flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-sm font-bold text-rose-800"><X size={15}/>{hi ? "नामंजूर करें" : "Reject"}</button></div>}
  </article>;
}

function StatCard({ label, value, icon: Icon }: { label: string; value: string | number; icon: typeof Droplets }) {
  return <article className="flex min-w-[160px] flex-1 items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 text-xl font-black">{value}</p></div><Icon size={20} className="text-emerald-700"/></article>;
}

function DemoPaymentPanel({ payments, bookings, data, confirmPayment, setConfirmPayment, pay, hi, canRecordCash = false }: {
  payments: DemoPayment[]; bookings: DemoBooking[]; data: DemoData; confirmPayment: string;
  setConfirmPayment: (id: string) => void; pay: (payment: DemoPayment) => void; hi: boolean; canRecordCash?: boolean;
}) {
  const translate = (en: string, hindi: string) => hi ? hindi : en;
  return <div className="space-y-3">{payments.map(payment => {
    const booking = bookings.find(item => item.id === payment.bookingId);
    const well = data.tubewells.find(item => item.id === booking?.tubewellId);
    return <article key={payment.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-black">{money(payment.amount)} · {well?.name || translate("Booking", "बुकिंग")}</p><p className="mt-1 text-sm text-slate-500">{payment.method === "cash" ? translate("Cash", "नकद") : "Razorpay Demo"} · {translate("Booking", "बुकिंग")} {payment.bookingId.slice(-6)}</p></div><Status status={payment.status} hi={hi}/></div>
      {payment.status === "pending" && payment.method === "razorpay-demo" && <div className="mt-3 rounded-xl bg-amber-50 p-3"><p className="text-xs text-amber-900">{translate("Simulated payment only. Nothing will be charged.", "केवल डेमो भुगतान। कोई पैसा नहीं लिया जाएगा।")}</p>{confirmPayment === payment.id ? <div className="mt-2 flex flex-wrap gap-2"><button onClick={() => pay(payment)} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-bold text-white">{translate("Confirm demo payment", "डेमो भुगतान की पुष्टि करें")}</button><button onClick={() => setConfirmPayment("")} className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-bold">{translate("Cancel", "रद्द करें")}</button></div> : <button onClick={() => setConfirmPayment(payment.id)} className="mt-2 rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-amber-950">{translate("Continue to demo payment", "डेमो भुगतान जारी रखें")}</button>}</div>}
      {payment.status === "pending" && payment.method === "cash" && <div className="mt-2"><p className="text-xs text-slate-500">{translate("Cash is settled directly with the tubewell owner.", "नकद भुगतान ट्यूबवेल मालिक को सीधे करें।")}</p>{canRecordCash && (confirmPayment === payment.id ? <div className="mt-2 flex gap-2"><button onClick={() => pay(payment)} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-bold text-white">{translate("Confirm cash received", "नकद मिलने की पुष्टि करें")}</button><button onClick={() => setConfirmPayment("")} className="rounded-lg border px-3 py-2 text-sm font-bold">{translate("Cancel", "रद्द करें")}</button></div> : <button onClick={() => setConfirmPayment(payment.id)} className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-800">{translate("Record cash received", "नकद प्राप्त दर्ज करें")}</button>)}</div>}
      {payment.status === "paid" && payment.method === "razorpay-demo" && <p className="mt-2 text-xs font-semibold text-emerald-800">Demo transaction — no real money was charged.</p>}
    </article>;
  })}{!payments.length && <Empty text={translate("No payments to show.", "दिखाने के लिए कोई भुगतान नहीं।")}/>}</div>;
}
