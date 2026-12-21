import { validHost } from "./hostnames.js";

export function reminders(domain, expiry, now = new Date()) {
  if (!validHost(domain) || !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return [];
  const end = Date.parse(expiry + "T00:00:00Z");
  if (!Number.isFinite(end) || new Date(end).toISOString().slice(0,10) !== expiry) return [];
  const today = new Date(now.getTime()+10800000).toISOString().slice(0,10);
  return [30,14,7,1].map(days=>{
    const date = new Date(end-days*86400000).toISOString().slice(0,10);
    return {days,date};
  }).filter(r=>r.date>=today);
}

export function renewalCalendar(domain, expiry, now = new Date()) {
  const dates=reminders(domain,expiry,now);
  if (!dates.length) return "";
  const stamp=now.toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//NETASH//Studio//EN"];
  for(const {date,days} of dates) {
    const key=date.replaceAll("-","");
    lines.push("BEGIN:VEVENT","UID:"+domain+"-"+key+"@netash.co.ke","DTSTAMP:"+stamp,
      "DTSTART;VALUE=DATE:"+key,"SUMMARY:Review renewal for "+domain,
      "DESCRIPTION:Expiry "+expiry+" in "+days+" days. Check registrar before billing.",
      "BEGIN:VALARM","TRIGGER:PT6H","ACTION:DISPLAY","DESCRIPTION:Review renewal for "+domain,
      "END:VALARM","END:VEVENT");
  }
  return [...lines,"END:VCALENDAR",""].map(line=>line.match(/.{1,72}/g)?.join("\r\n ")||"").join("\r\n");
}
