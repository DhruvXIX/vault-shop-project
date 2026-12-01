type DayHours = { open: string; close: string };
type OpeningHours = Partial<Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", DayHours[]>>;

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

export function getStoreOpenState(openingHours: unknown, timezone = "Africa/Johannesburg", now = new Date()) {
  const hours = openingHours as OpeningHours | null | undefined;
  if (!hours) return { open: false, label: "Hours unavailable" };

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value.toLowerCase().slice(0, 3) as (typeof DAY_KEYS)[number] | undefined;
  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const current = `${hour}:${minute}`;
  const dayKey = weekday && DAY_KEYS.includes(weekday) ? weekday : "mon";
  const slots = hours[dayKey] ?? [];
  const openSlot = slots.find((slot) => current >= slot.open && current < slot.close);
  if (openSlot) return { open: true, label: `Open till ${openSlot.close}` };

  const next = slots.find((slot) => current < slot.open);
  if (next) return { open: false, label: `Opens ${next.open}` };
  return { open: false, label: "Closed today" };
}
