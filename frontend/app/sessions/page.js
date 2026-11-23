
"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SessionCard from "@/components/SessionCard";

export default function SessionsPage() {
  const [selectedDate, setSelectedDate] = useState("");
  const [sessionType, setSessionType] = useState("All");

  // Temporary sample data until backend API is connected
  const sessions = [
    {
      id: 1,
      doctorName: "Dr. Kamal Perera",
      specialisation: "Cardiology",
      date: "2026-11-25",
      time: "09:00 AM - 12:00 PM",
      type: "Physical",
      availableNumbers: 15,
    },
    {
      id: 2,
      doctorName: "Dr. Nimal Silva",
      specialisation: "Dermatology",
      date: "2026-11-26",
      time: "01:00 PM - 04:00 PM",
      type: "Online",
      availableNumbers: 10,
    },
    {
      id: 3,
      doctorName: "Dr. Amal Fernando",
      specialisation: "Paediatrics",
      date: "2026-11-27",
      time: "09:00 AM - 01:00 PM",
      type: "Physical",
      availableNumbers: 12,
    },
    {
      id: 4,
      doctorName: "Dr. Kamal Perera",
      specialisation: "Cardiology",
      date: "2026-11-28",
      time: "02:00 PM - 05:00 PM",
      type: "Online",
      availableNumbers: 8,
    },
  ];

  const filteredSessions = sessions.filter((session) => {
    const matchesDate =
      selectedDate === "" || session.date === selectedDate;

    const matchesType =
      sessionType === "All" || session.type === sessionType;

    return matchesDate && matchesType;
  });

  return (
    <>
      <Navbar />

      <main className="sessions-page">
        <h1>Available Sessions</h1>

        <p>
          Search available doctor sessions and choose your
          preferred appointment.
        </p>

        <div className="session-filters">
          <div>
            <label htmlFor="session-date">Select Date:</label>
            <input
              id="session-date"
              type="date"
              value={selectedDate}
              onChange={(event) =>
                setSelectedDate(event.target.value)
              }
            />
          </div>

          <div>
            <label htmlFor="session-type">Session Type:</label>
            <select
              id="session-type"
              value={sessionType}
              onChange={(event) =>
                setSessionType(event.target.value)
              }
            >
              <option value="All">All Sessions</option>
              <option value="Physical">Physical</option>
              <option value="Online">Online</option>
            </select>
          </div>
        </div>

        <h2>Session List</h2>

        <div className="session-list">
          {filteredSessions.length > 0 ? (
            filteredSessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
              />
            ))
          ) : (
            <p>No sessions available for your selection.</p>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
