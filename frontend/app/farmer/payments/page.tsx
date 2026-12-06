"use client";
import {useEffect,useState} from "react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Booking={id:string;requested_date:string;requested_start_time:string;requested_end_time:string;status:string;estimated_amount:number|null;final_amount:number|null;tubewells?:{name:string}};
type Payment={id:string;booking_id:string;amount:number;payment_method:string;status:string;paid_at:string|null;created_at:string;receipt:string};
type Balance={booking_id:string;outstanding_amount:number};
declare global {interface Window {Razorpay?:new(options:Record<string,unknown>)=>{open:()=>void};}}

function loadCheckout():Promise<void>{
  if(window.Razorpay)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement("script");script.src="https://checkout.razorpay.com/v1/checkout.js";
    script.onload=()=>resolve();script.onerror=()=>reject(new Error("भुगतान पेज लोड नहीं हुआ। इंटरनेट जोड़कर फिर कोशिश करें।"));
    document.body.appendChild(script);
  });
}
export default function PaymentsPage() {
  const {language,t}=useLocale();
  const [payments,setPayments]=useState<Payment[]>([]);
  const [bookings,setBookings]=useState<Booking[]>([]);
  const [balances,setBalances]=useState<Balance[]>([]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const load=async()=>{
    const [paymentResponse,bookingResponse]=await Promise.all([apiFetch("/api/payments"),apiFetch("/api/bookings")]);
    const [paymentData,bookingData]=await Promise.all([paymentResponse.json(),bookingResponse.json()]);
    if(!paymentResponse.ok||!bookingResponse.ok)throw new Error(paymentData.error||bookingData.error||"भुगतान नहीं खुले।");
    setPayments(paymentData.payments||[]);setBookings(bookingData.bookings||[]);setBalances(paymentData.balances||[]);
  };
  useEffect(()=>{void Promise.resolve().then(load).catch(reason=>setError(reason.message));},[]);
  const pay=async(booking:Booking)=>{
    setBusy(booking.id);setError("");
    try {
      const response=await apiFetch("/api/payments/order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({booking_id:booking.id})});
      const order=await response.json();if(!response.ok)throw new Error(order.message||order.error||"ऑनलाइन भुगतान उपलब्ध नहीं।");
      await loadCheckout();
      if(!window.Razorpay)throw new Error("Razorpay Checkout उपलब्ध नहीं है।");
      const checkout=new window.Razorpay({
        key:order.keyId,order_id:order.orderId,amount:order.amount,currency:"INR",
        name:"Jal Access",description:"पानी की बुकिंग का भुगतान",
        handler:async(result:{razorpay_order_id:string;razorpay_payment_id:string;razorpay_signature:string})=>{
          const verifyResponse=await apiFetch("/api/payments/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(result)});
          const verified=await verifyResponse.json();
          if(!verifyResponse.ok||!verified.paid){setError(verified.error||"भुगतान की पुष्टि अभी नहीं हुई।");return;}
          await load();
        },
        modal:{ondismiss:()=>setBusy("")},
        theme:{color:"#16854b"},
      });
      checkout.open();
    }catch(reason){setError(reason instanceof Error?reason.message:"ऑनलाइन भुगतान पूरा नहीं हुआ।");setBusy("");}
  };
  const outstanding=(booking:Booking)=>{
    return Number(balances.find(row=>row.booking_id===booking.id)?.outstanding_amount??0);
  };
  return <main className="min-h-dvh bg-[#f4f9f6] px-5 py-7"><div className="mx-auto max-w-lg"><h1 className="text-3xl font-black">{t("myPayments")}</h1>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    <h2 className="mt-6 text-xl font-black">{t("pendingPayments")}</h2>
    {bookings.filter(item=>["confirmed","completed"].includes(item.status)&&outstanding(item)>0).map(booking=><article key={booking.id} className="mt-3 rounded-2xl bg-white p-4 shadow-sm">
      <p className="font-bold">{booking.tubewells?.name||"Tubewell"} · {booking.requested_date}</p><p className="mt-1">{t("paymentDue")}: ₹{outstanding(booking).toFixed(2)}</p>
      <button disabled={busy===booking.id} onClick={()=>pay(booking)} className="mt-3 h-12 w-full rounded-lg bg-[#16854b] font-bold text-white disabled:opacity-60">{busy===booking.id?(language==="en"?"Checking...":"जाँच हो रही है..."):t("payOnline")}</button>
    </article>)}
    <h2 className="mt-7 text-xl font-black">{t("transactions")}</h2>
    {!payments.length&&<p className="mt-3 rounded-2xl bg-white p-4">{t("noPayments")}</p>}
    {payments.map(payment=><article key={payment.id} className="mt-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2"><div><p className="font-bold">₹{Number(payment.amount).toFixed(2)} · {payment.payment_method==="cash"?t("cash"):t("online")}</p><p className="mt-1 text-sm">{payment.status==="paid"?t("received"):payment.status==="pending"?t("paymentDue"):(language==="en"?"Payment failed":"भुगतान असफल")} · {payment.created_at.slice(0,10)}</p><p className="mt-1 text-sm">Receipt: {payment.receipt}</p></div>
        {payment.status==="paid"&&<button onClick={()=>window.print()} className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold print:hidden">{t("printReceipt")}</button>}</div>
    </article>)}
  </div></main>;
}
