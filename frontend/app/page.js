
import Link from "next/link";

export default function Home() {
  return (
    <main>
      <header>
        <h1>MediChannel</h1>
        <nav>
          <Link href="/">Home</Link>{" "}
          <Link href="/doctors">Doctors</Link>{" "}
          <Link href="/sessions">Sessions</Link>{" "}
          <Link href="/login">Login</Link>{" "}
          <Link href="/register">Register</Link>
        </nav>
      </header>

      <section>
        <h2>Welcome to MediChannel</h2>
        <p>
          Find doctors, explore available sessions and manage
          your medical appointments easily.
        </p>

        <Link href="/doctors">Find Doctors</Link>
        {" | "}
        <Link href="/sessions">View Sessions</Link>
      </section>
    </main>
  );
}
