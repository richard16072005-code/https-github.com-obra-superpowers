import Image from "next/image";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in · Casava Construction Hub" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-2xl bg-white p-8 shadow-soft sm:p-10">
          <Image
            src="/logo.png"
            alt="Casava Construction"
            width={542}
            height={160}
            priority
            className="mx-auto mb-8 h-auto w-64"
          />
          <h1 className="mb-1 text-2xl">Welcome back</h1>
          <p className="mb-7 text-base text-muted">Sign in to Casava Construction Hub.</p>
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-base text-muted">
          Forgotten your password? Ask the business owner to reset it in Settings.
        </p>
      </div>
    </main>
  );
}
