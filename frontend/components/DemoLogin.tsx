"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Droplets, Languages, LoaderCircle, LockKeyhole, Phone } from "lucide-react";
import type { DemoRole } from "@/lib/demo-data";
import { useLocale } from "@/components/LocaleProvider";

const accounts: Record<DemoRole, { label: string; phone: string; password: string }> = {
  farmer: { label: "Farmer", phone: "9999999991", password: "Farmer@123" },
  owner: { label: "Tubewell Owner", phone: "9999999992", password: "Owner@123" },
  administrator: { label: "Administrator", phone: "9999999993", password: "Admin@123" },
};

const roles: DemoRole[] = ["farmer", "owner", "administrator"];

export default function DemoLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const { language, setLanguage } = useLocale();
  const [role, setRole] = useState<DemoRole>(params.get("role") === "owner" ? "owner" : params.get("role") === "administrator" ? "administrator" : "farmer");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const hi = language === "hi";

  const login = async (event?: FormEvent, selectedRole = role, credentials?: { phone: string; password: string }) => {
    event?.preventDefault();
    const account = accounts[selectedRole];
    const mobile = credentials?.phone ?? (selectedRole === role ? phone : account.phone);
    const pass = credentials?.password ?? (selectedRole === role ? password : account.password);
    setRole(selectedRole);
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch("/api/demo/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: selectedRole, phone: mobile, password: pass }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || (hi ? "डेमो लॉगिन नहीं हो सका।" : "Demo login failed."));
      setNotice(hi ? "सफलतापूर्वक लॉगिन हुआ। आपका डेमो खुल रहा है..." : "Login successful. Opening your demo...");
      router.replace(selectedRole === "administrator" ? "/admin" : `/${selectedRole}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : hi ? "डेमो लॉगिन नहीं हो सका।" : "Demo login failed.");
    } finally {
      setBusy(false);
    }
  };

  const chooseAccount = (selectedRole: DemoRole) => {
    const account = accounts[selectedRole];
    setRole(selectedRole);
    setPhone(accounts[selectedRole].phone);
    setPassword(accounts[selectedRole].password);
    void login(undefined, selectedRole, account);
  };

  return (
    <main className="demo-login min-h-dvh px-4 py-5 sm:px-8 sm:py-8">
      <div className="mx-auto flex max-w-6xl justify-end">
        <button onClick={() => setLanguage(hi ? "en" : "hi")} className="flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm backdrop-blur">
          <Languages size={17} />{hi ? "English" : "हिन्दी"}
        </button>
      </div>
      <div className="mx-auto grid max-w-6xl items-center gap-10 py-8 lg:grid-cols-[1fr_0.85fr] lg:py-12">
        <section className="hidden text-white lg:block">
          <div className="inline-flex items-center gap-3 rounded-2xl bg-white/15 p-3 backdrop-blur">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-emerald-700"><Droplets size={32}/></div>
            <div><p className="text-xl font-black tracking-wide">JAL ACCESS</p><p className="text-sm text-white/80">{hi ? "हर खेत तक पानी, आसानी से" : "Water access for every field"}</p></div>
          </div>
          <p className="mt-10 max-w-xl text-5xl font-black leading-tight">{hi ? "स्मार्ट सिंचाई, बेहतर खेती।" : "Smart irrigation starts with access."}</p>
          <p className="mt-5 max-w-lg text-lg leading-8 text-emerald-50">{hi ? "किसानों और ट्यूबवेल मालिकों को जोड़ने वाला सरल जल बुकिंग प्लेटफ़ॉर्म।" : "A simple water-booking platform connecting farmers with nearby tubewell owners."}</p>
          <div className="mt-9 grid max-w-lg grid-cols-3 gap-3">
            {[[hi ? "किसान" : "Farmers", hi ? "पानी खोजें" : "Find water"], [hi ? "मालिक" : "Owners", hi ? "बुकिंग संभालें" : "Manage bookings"], [hi ? "प्रशासन" : "Admin", hi ? "प्लेटफ़ॉर्म देखें" : "View platform"]].map(([title, detail]) =>
              <div key={title} className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur"><p className="font-bold">{title}</p><p className="mt-1 text-xs text-white/75">{detail}</p></div>
            )}
          </div>
        </section>

        <section className="mx-auto w-full max-w-lg">
          <div className="rounded-[2rem] border border-white/70 bg-white/95 p-6 shadow-2xl shadow-emerald-950/15 sm:p-9">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3 lg:hidden">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-700 text-white"><Droplets size={27}/></div>
                <div><p className="font-black tracking-wide text-emerald-900">JAL ACCESS</p><p className="text-xs text-slate-500">{hi ? "स्मार्ट सिंचाई जल बुकिंग प्लेटफ़ॉर्म" : "Smart Irrigation Water Booking Platform"}</p></div>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-amber-800">{hi ? "डेमो मोड" : "Demo mode"}</span>
            </div>
            <p className="hidden text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 lg:block">{hi ? "स्मार्ट सिंचाई जल बुकिंग प्लेटफ़ॉर्म" : "Smart Irrigation Water Booking Platform"}</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900">{hi ? "डेमो में लॉगिन करें" : "Sign in to the demo"}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">{hi ? "अपनी भूमिका चुनें और दिए गए डेमो खाते से तुरंत ऐप देखें।" : "Choose a role and use its demo account to explore the application."}</p>

            <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
              {roles.map(item => <button key={item} type="button" onClick={() => { setRole(item); setPhone(""); setPassword(""); setError(""); }}
                className={`rounded-xl px-2 py-3 text-xs font-bold transition sm:text-sm ${role === item ? "bg-white text-emerald-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
                {item === "farmer" ? (hi ? "किसान" : "Farmer") : item === "owner" ? (hi ? "ट्यूबवेल मालिक" : "Owner") : (hi ? "प्रशासक" : "Admin")}
              </button>)}
            </div>

            <form onSubmit={event => void login(event)} className="mt-5 space-y-4">
              <label className="block text-sm font-bold text-slate-700">{hi ? "मोबाइल नंबर" : "Mobile number"}
                <span className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                  <Phone size={18} className="text-slate-400"/><input required inputMode="numeric" autoComplete="username" value={phone} onChange={event => setPhone(event.target.value)} placeholder={accounts[role].phone} className="w-full bg-transparent outline-none"/>
                </span>
              </label>
              <label className="block text-sm font-bold text-slate-700">{hi ? "पासवर्ड" : "Password"}
                <span className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                  <LockKeyhole size={18} className="text-slate-400"/><input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="••••••••" className="w-full bg-transparent outline-none"/>
                </span>
              </label>
              {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
              {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
              <button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 font-bold text-white shadow-lg shadow-emerald-800/20 transition hover:bg-emerald-800 disabled:opacity-60">
                {busy ? <LoaderCircle className="animate-spin" size={19}/> : <>{hi ? "डेमो में लॉगिन करें" : "Login to demo"}<ArrowRight size={18}/></>}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs font-medium text-slate-400"><span className="h-px flex-1 bg-slate-200"/>{hi ? "या तुरंत डेमो खोलें" : "or jump straight in"}<span className="h-px flex-1 bg-slate-200"/></div>
            <div className="grid gap-2">
              {roles.map(item => <button key={item} type="button" disabled={busy} onClick={() => chooseAccount(item)}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-60">
                <span>{hi ? `${item === "farmer" ? "किसान" : item === "owner" ? "मालिक" : "प्रशासक"} डेमो के रूप में लॉगिन करें` : `Login as ${accounts[item].label} Demo`}</span><ArrowRight size={16} className="text-emerald-700"/>
              </button>)}
            </div>
            <p className="mt-5 text-center text-xs leading-5 text-slate-500">{hi ? "डेमो बदलाव केवल इस ब्राउज़र में सहेजे जाते हैं। कोई वास्तविक भुगतान या OTP नहीं।" : "Demo changes stay in this browser. No real OTP or payments are used."}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
