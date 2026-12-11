export default function StatusBadge({ value }: { value: string }) {
  const v = (value || "").toUpperCase();
  let cls = "bg-[#13294B]/10 text-[#13294B] border-[#13294B]/15";

  if (["ACTIVE", "COMPLETED", "PAID", "APPROVED", "OPEN"].includes(v)) {
    cls = "bg-[#7BB8F2]/40 text-[#163A6B] border-[#4A8FE2]/40";
  } else if (["IN_PROGRESS", "IN_CONSULTATION", "ARRIVED", "ONLINE"].includes(v)) {
    cls = "bg-[#1E4D8B] text-[#EEF4FB] border-[#1E4D8B]";
  } else if (["SCHEDULED", "BOOKED", "PENDING", "PHYSICAL"].includes(v)) {
    cls = "bg-white/80 text-[#13294B] border-[#13294B]/20";
  } else if (["CANCELLED", "NO_SHOW", "INACTIVE", "HIDDEN", "FAILED"].includes(v)) {
    cls = "bg-rose-100/90 text-rose-900 border-rose-300/70";
  }

  return (
    <span
      className={`font-metrics inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${cls}`}
    >
      {v.replaceAll("_", " ")}
    </span>
  );
}
