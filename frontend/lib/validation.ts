export type PricingKind="hourly"|"area"|"fixed";

export function isValidTimeRange(start:string,end:string) {
  const pattern=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
  return pattern.test(start)&&pattern.test(end)&&end>start;
}

export function calculateBookingAmount(kind:PricingKind,rate:number,start:string,end:string,area?:number) {
  if(!Number.isFinite(rate)||rate<=0||!isValidTimeRange(start,end))return null;
  if(kind==="fixed")return Math.round(rate*100)/100;
  if(kind==="area")return area&&Number.isFinite(area)&&area>0?Math.round(rate*area*100)/100:null;
  const [sh,sm]=start.split(":").map(Number);
  const [eh,em]=end.split(":").map(Number);
  return Math.round((((eh*60+em)-(sh*60+sm))/60)*rate*100)/100;
}

export function isAllowedRole(role:string,allowed:string[]) {
  return allowed.includes(role);
}
