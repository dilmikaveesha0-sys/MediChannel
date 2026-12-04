export default function StatusBadge({ value }: { value: string }) {
  const v = (value || "").toUpperCase();
  let cls = "bg-[#28311F]/10 text-[#28311F] border-[#28311F]/15";

  if (["ACTIVE", "COMPLETED", "PAID", "APPROVED", "OPEN"].includes(v)) {
    cls = "bg-[#A9D18E]/40 text-[#1E2917] border-[#78A65A]/40";
  } else if (["IN_PROGRESS", "IN_CONSULTATION", "ARRIVED", "ONLINE"].includes(v)) {
    cls = "bg-[#2C3A22] text-[#EEF0E4] border-[#2C3A22]";
  } else if (["SCHEDULED", "BOOKED", "PENDING", "PHYSICAL"].includes(v)) {
    cls = "bg-white/80 text-[#28311F] border-[#28311F]/20";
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
