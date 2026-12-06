"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {useLocale} from "@/components/LocaleProvider";

export default function SignOutButton() {
  const router = useRouter();
  const {language}=useLocale();
  const [error,setError] = useState("");
  const signOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {setError(language==="en"?"Authentication is not configured.":"लॉगिन सेवा सेट नहीं है।");return;}
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) { setError(language==="en"?"Could not log out. Please try again.":"लॉगआउट नहीं हो सका। फिर कोशिश करें।"); return; }
    router.replace("/");
    router.refresh();
  };
  return <div className="text-right"><button onClick={signOut} className="rounded-lg bg-white/15 px-4 py-2 font-bold text-white">{language==="en"?"Log out":"लॉगआउट"}</button>{error && <p role="alert" className="mt-1 text-xs text-white">{error}</p>}</div>;
}
