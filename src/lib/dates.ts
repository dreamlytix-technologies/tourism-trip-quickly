/** Today's calendar date in India as YYYY-MM-DD, whatever the server's time zone. */
export const todayInIndia = (now: Date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export const upcoming = (dates: string[], now: Date = new Date()) => {
  const today = todayInIndia(now);
  return dates.filter((d) => d >= today).sort();
};

const part = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
export const longDate = (iso: string) => part(iso, { day: "numeric", month: "long", year: "numeric" });
export const shortDate = (iso: string) => part(iso, { day: "2-digit", month: "short", year: "numeric" });
export const monthName = (ym: string) => part(`${ym}-01`, { month: "long", year: "numeric" });
