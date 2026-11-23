
"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FormInput from "@/components/FormInput";
import ErrorMessage from "@/components/ErrorMessage";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleLogin(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    // Backend login API will be connected later.
    setTimeout(() => {
      setLoading(false);
      setError(
        "Login API is not connected yet. Please try again after backend integration."
      );
    }, 500);
  }

  return (
    <>
      <Navbar />

      <main className="auth-page">
        <div className="auth-card">
          <h1>Login to MediChannel</h1>

          <p>
            Enter your account details to access your account.
          </p>

          <form onSubmit={handleLogin}>
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />

            <FormInput
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />

            <ErrorMessage message={error} />

            <button type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="auth-link">
            Don't have an account?{" "}
            <Link href="/register">Register here</Link>
          </p>
        </div>
      </main>

      <Footer />
    </>
  );
}
