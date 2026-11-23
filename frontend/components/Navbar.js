
import Link from "next/link";

export default function Navbar() {
  return (
    <header className="navbar">
      <Link href="/" className="logo">
        MediChannel
      </Link>

      <nav className="nav-links">
        <Link href="/">Home</Link>
        <Link href="/doctors">Doctors</Link>
        <Link href="/sessions">Sessions</Link>
        <Link href="/login">Login</Link>
        <Link href="/register">Register</Link>
      </nav>
    </header>
  );
}
