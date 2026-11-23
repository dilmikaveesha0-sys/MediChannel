
export default function Footer() {
  return (
    <footer className="footer">
      <h3>MediChannel</h3>

      <p>
        Your trusted medical appointment management system.
      </p>

      <p>
        © {new Date().getFullYear()} MediChannel. All rights reserved.
      </p>
    </footer>
  );
}
