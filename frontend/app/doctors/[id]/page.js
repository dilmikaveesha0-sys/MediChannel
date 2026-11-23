
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const doctors = [
  {
    id: "1",
    name: "Dr. Kamal Perera",
    specialisation: "Cardiology",
    qualifications: "MBBS, MD",
    experience: "10 Years",
    description:
      "Specialist in diagnosing and treating heart-related conditions.",
    sessionType: "Physical and Online",
  },
  {
    id: "2",
    name: "Dr. Nimal Silva",
    specialisation: "Dermatology",
    qualifications: "MBBS, MD",
    experience: "8 Years",
    description:
      "Specialist in skin, hair and nail conditions.",
    sessionType: "Physical and Online",
  },
  {
    id: "3",
    name: "Dr. Amal Fernando",
    specialisation: "Paediatrics",
    qualifications: "MBBS, DCH",
    experience: "7 Years",
    description:
      "Specialist in children's health and medical care.",
    sessionType: "Physical and Online",
  },
];

export default async function DoctorDetailsPage({ params }) {
  const { id } = await params;

  const doctor = doctors.find(
    (item) => item.id === id
  );

  if (!doctor) {
    return (
      <>
        <Navbar />

        <main className="doctor-details">
          <h1>Doctor Not Found</h1>
          <p>Sorry, the requested doctor could not be found.</p>
          <Link href="/doctors">Back to Doctors</Link>
        </main>

        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="doctor-details">
        <h1>Doctor Details</h1>

        <div className="doctor-details-card">
          <h2>{doctor.name}</h2>

          <p>
            <strong>Specialisation:</strong>{" "}
            {doctor.specialisation}
          </p>

          <p>
            <strong>Qualifications:</strong>{" "}
            {doctor.qualifications}
          </p>

          <p>
            <strong>Experience:</strong>{" "}
            {doctor.experience}
          </p>

          <p>
            <strong>Session Type:</strong>{" "}
            {doctor.sessionType}
          </p>

          <p>
            <strong>About Doctor:</strong>{" "}
            {doctor.description}
          </p>

          <Link href="/sessions">
            View Available Sessions
          </Link>
        </div>

        <Link href="/doctors">Back to Doctors</Link>
      </main>

      <Footer />
    </>
  );
}
