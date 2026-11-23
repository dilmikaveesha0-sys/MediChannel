
export default function SessionCard({ session }) {
  return (
    <div className="session-card">
      <h3>{session.doctorName}</h3>

      <p>
        <strong>Specialisation:</strong>{" "}
        {session.specialisation}
      </p>

      <p>
        <strong>Date:</strong> {session.date}
      </p>

      <p>
        <strong>Time:</strong> {session.time}
      </p>

      <p>
        <strong>Session Type:</strong> {session.type}
      </p>

      <p>
        <strong>Available Numbers:</strong>{" "}
        {session.availableNumbers}
      </p>
    </div>
  );
}
