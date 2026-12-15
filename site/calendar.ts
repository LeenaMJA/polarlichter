const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

export function calendar(e:{key:string; title:string; start:string; end:string}) {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Polarlichter//Sky events//EN",
    "BEGIN:VEVENT", `UID:${e.key}-${e.start.slice(0,10)}@polarlichter.local`,
    "DTSTAMP:" + utcStamp(new Date()), "DTSTART:" + utcStamp(new Date(e.start)),
    "DTEND:" + utcStamp(new Date(e.end)), "SUMMARY:" + e.title,
    "DESCRIPTION:Suggested observing time from the Polarlichter sky guide.",
    "END:VEVENT", "END:VCALENDAR", "",
  ];
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n"));
}

