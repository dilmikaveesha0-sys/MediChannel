
"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DoctorCard from "@/components/DoctorCard";
import SearchBar from "@/components/SearchBar";

export default function DoctorsPage() {
  const [search, setSearch] = useState("");
  const [specialisation, setSpecialisation] = useState("All");

  // Temporary sample data until backend API is connected
  const doctors = [
    {
      id: 1,
      name: "Dr. Kamal Perera",
      specialisation: "Cardiology",
      qualifications: "MBBS, MD",
    },
    {
      id: 2,
      name: "Dr. Nimal Silva",
      specialisation: "Dermatology",
      qualifications: "MBBS, MD",
    },
    {
      id: 3,
      name: "Dr. Amal Fernando",
      specialisation: "Paediatrics",
      qualifications: "MBBS, DCH",
    },
  ];

  const specialisations = [
    "All",
    "Cardiology",
    "Dermatology",
    "Paediatrics",
  ];

  const filteredDoctors = doctors.filter((doctor) => {
    const matchesSearch =
      doctor.name.toLowerCase().includes(search.toLowerCase()) ||
      doctor.specialisation.toLowerCase().includes(search.toLowerCase());

    const matchesSpecialisation =
      specialisation === "All" ||
      doctor.specialisation === specialisation;

    return matchesSearch && matchesSpecialisation;
  });

  return (
    <>
      <Navbar />

      <main className="doctors-page">
        <h1>Find Doctors</h1>

        <p>
          Search for doctors and find the right medical
          specialist for your needs.
        </p>

        <SearchBar
          value={search}
          onChange={setSearch}
          onSearch={() => {}}
          placeholder="Search doctor name or specialisation..."
        />

        <div className="specialisation-filter">
          <label htmlFor="specialisation">
            Filter by Specialisation:
          </label>

          <select
            id="specialisation"
            value={specialisation}
            onChange={(event) =>
              setSpecialisation(event.target.value)
            }
          >
            {specialisations.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <h2>Available Doctors</h2>

        <div className="doctor-list">
          {filteredDoctors.length > 0 ? (
            filteredDoctors.map((doctor) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
              />
            ))
          ) : (
            <p>No doctors found.</p>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
