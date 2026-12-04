
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        window.location.href = "/account";
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
  emailRedirectTo: "http://localhost:3000/login",
  data: {
    full_name: fullName,
  },
},
        });

        if (error) throw error;

        if (data.session) {
          window.location.href = "/account";
        } else {
          setMessage(
            "Account created! Please check your email and confirm your account before signing in."
          );
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F0E8] px-6 py-12 text-[#30251F]">
      <div className="w-full max-w-md border border-[#D5C6B7] bg-[#FAF7F2] p-8 md:p-12">

        <h1 className="text-center text-3xl font-black tracking-[0.2em]">
          VANTOR
        </h1>

        <p className="mt-3 text-center text-sm text-[#74665C]">
          {isLogin ? "Welcome back." : "Create your VANTOR account."}
        </p>

        <h2 className="mt-10 text-center text-xl font-semibold">
          {isLogin ? "SIGN IN" : "CREATE ACCOUNT"}
        </h2>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>

          {!isLogin && (
            <input
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full border border-[#B9A28E] bg-transparent p-4 outline-none"
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border border-[#B9A28E] bg-transparent p-4 outline-none"
          />

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password (minimum 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
              className="w-full border border-[#B9A28E] bg-transparent p-4 pr-20 outline-none"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-4 text-xs"
            >
              {showPassword ? "HIDE" : "SHOW"}
            </button>
          </div>

          {message && (
  <div className="space-y-3">
    <p className="text-sm text-[#8B3A32]">
      {message}
    </p>

    {message === "Email not confirmed" && (
      <button
  type="button"
  disabled={loading}
  onClick={async () => {
    if (!email.trim()) {
      setMessage("Please enter your email address first.");
      return;
    }

    setLoading(true);
    setMessage("Sending confirmation email...");

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });

      if (error) {
        setMessage(error.message);
      } else {
        setMessage(
          "Confirmation email sent! Please check your inbox and spam folder."
        );
      }
    } catch {
      setMessage("Unable to send email. Please try again.");
    } finally {
      setLoading(false);
    }
  }}
  className="text-sm font-semibold underline disabled:opacity-50"
>
  {loading ? "SENDING..." : "RESEND CONFIRMATION EMAIL"}
</button>
    )}
  </div>
)}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#30251F] py-4 text-sm font-semibold tracking-widest text-white hover:bg-[#5A4536] disabled:opacity-60"
          >
            {loading
              ? "PLEASE WAIT..."
              : isLogin
                ? "SIGN IN"
                : "CREATE ACCOUNT"}
          </button>
        </form>

        <div className="mt-8 text-center text-sm">
          {isLogin ? "New to VANTOR?" : "Already have an account?"}

          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage("");
            }}
            className="ml-2 font-semibold underline"
          >
            {isLogin ? "Create Account" : "Sign In"}
          </button>
        </div>
      </div>
    </main>
  );
}
