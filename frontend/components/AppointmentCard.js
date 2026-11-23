
export default function AppointmentCard({ appointment }) {
  return (
    <div className="appointment-card">
      <h3>{appointment.doctorName}</h3>

      <p>
        <strong>Appointment Number:</strong>{" "}
        {appointment.appointmentNumber}
      </p>

      <p>
        <strong>Date:</strong> {appointment.date}
      </p>

      <p>
        <strong>Time:</strong> {appointment.time}
      </p>

      <p>
        <strong>Type:</strong> {appointment.type}
      </p>

      <p>
        <strong>Status:</strong> {appointment.status}
      </p>
    </div>
  );
}
