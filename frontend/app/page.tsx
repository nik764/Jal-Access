"use client";

import Link from "next/link";
import { Droplets, Languages, Smartphone } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

export default function WelcomePage() {
  const {language,setLanguage,t}=useLocale();
  const hi=language==="hi";

  return (
    <main className="min-h-dvh bg-[linear-gradient(145deg,#effaf3,#edf7ff)] px-5 py-8">
      <div className="mx-auto max-w-md">
        <div className="flex justify-end">
          <button onClick={() => {const next=hi?"en":"hi";setLanguage(next);localStorage.setItem("jal-language",next);}} className="flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold shadow-sm">
            <Languages size={18} /> {hi ? "English" : "हिन्दी"}
          </button>
        </div>
        <section className="mt-10 text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#16854b] text-white shadow-lg">
            <Droplets size={52} strokeWidth={1.7}/>
          </div>
          <h1 className="mt-6 text-4xl font-black text-[#11683d]">JAL ACCESS</h1>
          <p className="mt-2 text-lg text-slate-600">{t("welcome")}</p>
        </section>
        <section className="mt-12 space-y-4">
          <Link href="/login?role=farmer" className="flex min-h-20 items-center justify-center rounded-2xl bg-[#16854b] px-6 text-xl font-bold text-white shadow-md">
            {t("farmer")}
          </Link>
          <Link href="/login?role=owner" className="flex min-h-20 items-center justify-center rounded-2xl bg-[#2784b8] px-6 text-xl font-bold text-white shadow-md">
            {t("owner")}
          </Link>
          <Link href="/login?role=administrator" className="flex items-center justify-center gap-2 py-4 font-semibold text-slate-600">
            <Smartphone size={19}/> {t("administrator")}
          </Link>
        </section>
      </div>
    </main>
  );
}
