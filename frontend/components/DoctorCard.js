
import Link from "next/link";

export default function DoctorCard({ doctor }) {
  return (
    <div className="doctor-card">
      <h3>{doctor.name}</h3>

      <p>
        <strong>Specialisation:</strong>{" "}
        {doctor.specialisation}
      </p>

      <p>
        <strong>Qualifications:</strong>{" "}
        {doctor.qualifications || "Not available"}
      </p>

      <Link href={`/doctors/${doctor.id}`}>
        View Details
      </Link>
    </div>
  );
}
