"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api-client";
import {useLocale} from "@/components/LocaleProvider";
import DemoLogin from "@/components/DemoLogin";

function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const {language,t}=useLocale();
  const requestedRole = params.get("role") === "owner" ? "owner" : params.get("role") === "administrator" ? "administrator" : "farmer";
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [village, setVillage] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const supabase = createSupabaseBrowserClient();
  const copy = params.get("reason") === "setup"
    ? language==="en"?"Configure the Supabase URL and public key before logging in.":"लॉगिन के लिए पहले Supabase URL और सार्वजनिक key जोड़ें।"
    : params.get("reason") === "unauthorized" ? language==="en"?"You are not allowed to view this page.":"इस पेज को देखने की अनुमति नहीं है।" : "";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!supabase) { setError(t("unavailableAuth")); return; }
    setBusy(true);
    try {
      if (!sent) {
        const normalizedPhone = phone.replace(/[\s()-]/g, "");
        if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
          setError(language==="en"?"Enter a valid phone number with country code, such as +919876543210.":"देश कोड सहित मोबाइल नंबर डालें, जैसे +919876543210।");
          return;
        }
        const { error: sendError } = await supabase.auth.signInWithOtp({
          phone: normalizedPhone,
          options: {
            shouldCreateUser: true,
            data: { full_name: name.trim(), village: village.trim(), role: requestedRole === "administrator" ? "farmer" : requestedRole, language: localStorage.getItem("jal-language") || "hi" },
          },
        });
        if (sendError) throw sendError;
        setPhone(normalizedPhone);
        setSent(true);
      } else {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({ phone, token: otp, type: "sms" });
        if (verifyError) throw verifyError;
        if (!data.user) throw new Error(language==="en"?"Could not verify the account.":"खाता सत्यापित नहीं हो सका।");
        const profileResponse = await apiFetch("/api/profile");
        const profileResult = await profileResponse.json() as {
          profile?: { role: string; is_suspended: boolean };
          error?: string;
        };
        const profile = profileResult.profile;
        if (!profileResponse.ok || !profile || profile.role !== requestedRole || profile.is_suspended) {
          await supabase.auth.signOut();
          throw new Error(profileResponse.status === 503
            ? language==="en"?"The backend or MySQL database is not configured.":"बैकएंड या MySQL डेटाबेस सेट नहीं है।"
            : profile?.is_suspended
            ? language==="en"?"This account is suspended.":"यह खाता रोक दिया गया है।"
            : language==="en"?"This phone number is not registered for the selected role.":"इस मोबाइल नंबर का खाता चुनी गई भूमिका से मेल नहीं खाता।");
        }
        router.replace(requestedRole === "owner" ? "/owner" : requestedRole === "administrator" ? "/admin" : "/farmer");
        router.refresh();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : language==="en"?"Login failed. Please try again.":"लॉगिन पूरा नहीं हुआ। फिर कोशिश करें।");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-dvh bg-[#f4f9f6] px-5 py-6">
      <button onClick={() => router.push("/")} className="flex items-center gap-2 font-bold text-[#16854b]"><ArrowLeft/> {language==="en"?"Back":"वापस"}</button>
      <div className="mx-auto mt-10 max-w-md">
        <h1 className="text-3xl font-black">{requestedRole === "owner" ? t("ownerLogin") : requestedRole==="administrator"?t("administratorLogin"):t("farmerLogin")}</h1>
        <p className="mt-2 text-slate-600">{sent ? t("otpPrompt") : t("otpDescription")}</p>
        {!sent && requestedRole!=="administrator"&&<div className="mt-5 space-y-3">
          <input required value={name} onChange={event => setName(event.target.value)} placeholder={t("fullName")} className="h-14 w-full rounded-xl border-2 border-slate-200 bg-white px-4"/>
          <input required value={village} onChange={event => setVillage(event.target.value)} placeholder={t("village")} className="h-14 w-full rounded-xl border-2 border-slate-200 bg-white px-4"/>
        </div>}
        <form onSubmit={submit} className="mt-4 space-y-4">
          {!sent ? <label className="block font-bold">{t("mobile")}
            <div className="mt-2 flex items-center rounded-xl border-2 border-slate-200 bg-white px-4"><Phone size={20} className="text-slate-400"/><input required inputMode="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="+919876543210" className="h-16 w-full bg-transparent px-3 text-lg outline-none"/></div>
          </label> : <input required minLength={6} maxLength={6} inputMode="numeric" pattern="[0-9]{6}" value={otp} onChange={event => setOtp(event.target.value)} placeholder={language==="en"?"6-digit OTP":"6 अंकों का OTP"} className="h-16 w-full rounded-xl border-2 border-slate-200 bg-white px-4 text-center text-2xl tracking-widest outline-none"/>}
          <button disabled={busy} className="h-16 w-full rounded-xl bg-[#16854b] text-xl font-bold text-white disabled:opacity-60">{busy ? (language==="en"?"Please wait...":"कृपया रुकें...") : sent ? t("verifyOtp") : t("sendOtp")}</button>
        </form>
        {(error || copy) && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error || copy}</p>}
        {!supabase && <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{language==="en"?"Development mode: Supabase is not configured. Demo login is disabled; no OTP will be accepted.":"स्थानीय विकास मोड: Supabase सेट नहीं है। सुरक्षा के लिए डेमो लॉगिन बंद है; कोई भी OTP स्वीकार नहीं किया जाएगा।"}</p>}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="min-h-dvh p-8">लोड हो रहा है...</main>}>
    {process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? <DemoLogin/> : <LoginForm/>}
  </Suspense>;
}
