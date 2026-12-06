"use client";
import {FormEvent,useState} from "react";
import {Mic,Send,Volume2} from "lucide-react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Message={role:"assistant"|"user";text:string};
type RecognitionResult={0:{transcript:string}};
type RecognitionEvent={results:ArrayLike<RecognitionResult>};
type Recognition={lang:string;onresult:((event:RecognitionEvent)=>void)|null;onerror:(()=>void)|null;start:()=>void};
declare global {interface Window {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition;}}

export default function AiPage() {
  const {language,t}=useLocale();
  const [messages,setMessages]=useState<Message[]>(  [{role:"assistant",text:language==="en"?"Hello! I am Jal Mitra. Ask about your bookings, payments, or irrigation.":"नमस्ते! मैं जल मित्र हूँ। अपनी बुकिंग, भुगतान या सिंचाई के बारे में पूछें।"}]);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const send=async(event?:FormEvent,question=message)=>{
    event?.preventDefault();if(!question.trim()||busy)return;
    setError("");setMessages(current=>[...current,{role:"user",text:question.trim()}]);setMessage("");setBusy(true);
    try {
      const response=await apiFetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:question.trim()})});
      const result=await response.json();if(!response.ok)throw new Error(language==="en"?"Jal Mitra is not configured or could not answer.":result.message||result.error||t("jalMitraUnavailable"));
      setMessages(current=>[...current,{role:"assistant",text:result.reply||(language==="en"?"No answer is available.":"उत्तर उपलब्ध नहीं है।")}]);
    }catch(reason){setError(reason instanceof Error?reason.message:t("jalMitraUnavailable"));}
    finally{setBusy(false);}
  };
  const listen=()=>{
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition){setError(language==="en"?"Voice input is not supported in this browser.":"इस ब्राउज़र में आवाज़ से लिखना उपलब्ध नहीं है।");return;}
    const speech=new Recognition();speech.lang=language==="en"?"en-IN":"hi-IN";
    speech.onresult=event=>setMessage(event.results[0][0].transcript);speech.onerror=()=>setError(language==="en"?"Voice input was not understood. Try again.":"आवाज़ समझ नहीं आई। फिर कोशिश करें।");speech.start();
  };
  const read=(text:string)=>{
    if(!("speechSynthesis" in window)){setError(language==="en"?"Read aloud is not supported in this browser.":"इस ब्राउज़र में पढ़कर सुनाना उपलब्ध नहीं है।");return;}
    const utterance=new SpeechSynthesisUtterance(text);utterance.lang=language==="en"?"en-IN":"hi-IN";window.speechSynthesis.speak(utterance);
  };
  return <main className="flex min-h-dvh flex-col bg-[#f4f9f6]">
    <header className="bg-[#16854b] px-5 py-5 text-white"><h1 className="text-2xl font-black">{t("jalMitra")}</h1><p className="mt-1 text-sm">{language==="en"?"Here to help with your questions":"आपके सवालों का साथी"}</p></header>
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 py-5">
      <div className="flex-1 space-y-3">{messages.map((item,index)=><div key={`${item.role}-${index}`} className={`rounded-2xl p-4 ${item.role==="assistant"?"bg-white":"ml-8 bg-[#dff2e6]"}`}><p>{item.text}</p>{item.role==="assistant"&&<button aria-label="जवाब सुनें" onClick={()=>read(item.text)} className="mt-2 rounded-lg bg-slate-100 p-2"><Volume2 size={18}/></button>}</div>)}
        {busy&&<p className="rounded-xl bg-white p-3 text-slate-600">जल मित्र जवाब तैयार कर रहा है...</p>}
      </div>
      <div className="my-4 flex flex-wrap gap-2">
        <button onClick={()=>void send(undefined,language==="en"?"When is my next booking?":"मेरी अगली बुकिंग कब है?")} className="rounded-full bg-[#dff2e6] px-4 py-3">{t("nextBookingQuestion")}</button>
        <button onClick={()=>void send(undefined,language==="en"?"What is the status of my payments?":"मेरे भुगतान का हाल क्या है?")} className="rounded-full bg-[#dff2e6] px-4 py-3">{t("paymentQuestion")}</button>
        <button onClick={()=>void send(undefined,language==="en"?"What should I consider when irrigating a crop?":"फसल को पानी देने के लिए क्या ध्यान रखें?")} className="rounded-full bg-[#dff2e6] px-4 py-3">{t("irrigationQuestion")}</button>
      </div>
      {error&&<p role="alert" className="mb-3 rounded-xl bg-amber-50 p-3 text-amber-900">{error}</p>}
      <form onSubmit={event=>void send(event)} className="flex gap-2 rounded-xl bg-white p-2">
        <input value={message} onChange={event=>setMessage(event.target.value)} placeholder={t("askQuestion")} className="h-14 min-w-0 flex-1 rounded-xl px-3 outline-none"/>
        <button type="button" aria-label={t("speakQuestion")} onClick={listen} className="flex h-14 w-12 items-center justify-center rounded-xl bg-slate-100"><Mic/></button>
        <button disabled={busy} className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#16854b] text-white disabled:opacity-50"><Send/></button>
      </form>
    </div>
  </main>;
}
