// import Image from "next/image";

// export default function Home() {
//   return (
//     <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
//       <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
//         <Image
//           className="dark:invert h-5 w-[100px]"
//           src="/next.svg"
//           alt="Next.js logo"
//           width={100}
//           height={20}
//           priority
//         />
//         <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
//           <h1 className="max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
//             To get started, edit the{" "}
//             <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-[0.9em] dark:bg-white/[.08]">
//               page.tsx
//             </code>{" "}
//             file.
//           </h1>
//           <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400">
//             Looking for a starting point or more instructions? Head over to{" "}
//             <a
//               href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//               className="font-medium text-zinc-950 dark:text-zinc-50"
//             >
//               Templates
//             </a>{" "}
//             or the{" "}
//             <a
//               href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//               className="font-medium text-zinc-950 dark:text-zinc-50"
//             >
//               Learning
//             </a>{" "}
//             center.
//           </p>
//         </div>
//         <div className="flex flex-col gap-4 text-base font-medium sm:flex-row">
//           <a
//             className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc] md:w-[158px]"
//             href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//             target="_blank"
//             rel="noopener noreferrer"
//           >
//             <Image
//               className="dark:invert h-[14px] w-4"
//               src="/vercel.svg"
//               alt="Vercel logomark"
//               width={16}
//               height={14}
//             />
//             Deploy Now
//           </a>
//           <a
//             className="flex h-12 w-full items-center justify-center rounded-full border border-solid border-black/[.08] px-5 transition-colors hover:border-transparent hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a] md:w-[158px]"
//             href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
//             target="_blank"
//             rel="noopener noreferrer"
//           >
//             Documentation
//           </a>
//         </div>
//       </main>
//     </div>
//   );
// }
//==============================================================================================
// =====================================================================
// PASTE THIS FILE AT: app/admin/login/page.tsx
// (This REPLACES the contents of the existing login page file.)
// =====================================================================
//
// WHAT THIS FILE IS:
// The admin login screen, at the address /admin/login. It has exactly
// two fields: Email and Password.
//
// WHAT CHANGED IN THIS VERSION:
// ONLY the look (layout, colors, icons, spacing). The login logic is
// exactly the same as before.
//
// WHAT WAS NOT TOUCHED (please keep it this way):
// - The handleSubmit function and everything inside it
// - The signIn("credentials", ...) call and its settings
// - The five useState values (email, password, error, isLoading,
//   showPassword)
// - The name and autoComplete attributes on both inputs (browsers use
//   these to offer "save password" and autofill)
// - The redirect to /admin/dashboard after a successful login
//
// COLORS:
// Every color here uses a name defined once in app/globals.css (inside
// the @theme block), for example bg-brand-navy. No color codes are
// typed in this file. IMPORTANT: that @theme block must be added to
// app/globals.css first, otherwise this page will have no colors.
// (White is the one exception: it uses Tailwind's built-in white.)
// =====================================================================

// "use client" tells Next.js this page runs in the browser (not just
// on the server), since we need interactivity — typing into inputs,
// clicking a button, showing an error message
"use client";

// useState — lets this page remember values that can change, like
// what the admin typed, or whether an error should be shown.
// FormEvent — a TypeScript type describing a form-submit event
// (used only to describe the type of "e" in handleSubmit).
import { useState, type FormEvent } from "react";

// signIn — the function NextAuth gives us to actually attempt a login,
// using the "Credentials" provider we set up in auth.ts
import { signIn } from "next-auth/react";

// useRouter — lets us redirect the admin to the dashboard after a
// successful login
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  // Stores what the admin has typed into each input box
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Stores an error message to show, if login fails
  const [error, setError] = useState("");

  // Stores whether a login attempt is currently in progress,
  // so we can disable the button and avoid double-submits
  const [isLoading, setIsLoading] = useState(false);

  // Stores whether the password should currently be shown as plain
  // text (true) or hidden as dots (false, the default)
  const [showPassword, setShowPassword] = useState(false);

  const router = useRouter();

  // This function runs when the form is submitted
  async function handleSubmit(e: FormEvent) {
    // Stops the browser's default behavior of reloading the page
    // on form submit — we want to handle it ourselves instead
    e.preventDefault();

    setError("");
    setIsLoading(true);

    // Attempts to sign in using the email/password provided.
    // "redirect: false" means NextAuth won't automatically redirect —
    // we check the result ourselves and decide what happens next
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setIsLoading(false);

    // If NextAuth reports an error, the login failed —
    // show a message instead of letting the admin in
    if (result?.error) {
      setError("Incorrect email or password.");
      return;
    }

    // If we reach here, login succeeded — send the admin
    // to the dashboard
    router.push("/admin/dashboard");
  }

  return (
    // Full-screen light-blue background, with the card centered on it
    <div className="flex min-h-screen items-center justify-center bg-brand-tint px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-xl border border-brand-border bg-white p-8 shadow-lg"
      >
        {/* Brand header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-brand-navy">
            Relyon
          </h1>
          <p className="mt-1 text-sm italic text-brand-muted">
            Built for those who demand quality.
          </p>
        </div>

        {/* Shows an error message only if one exists */}
        {error && (
          <p className="mb-4 rounded bg-brand-danger-tint p-2 text-center text-sm text-brand-danger">
            {error}
          </p>
        )}

        <label className="mb-1 block text-sm font-medium text-brand-ink">
          Emailll
        </label>

        {/* This wrapper lets us place the small envelope icon inside
            the left side of the input box */}
        <div className="relative mb-4">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted">
            <MailIcon />
          </span>
          {/* name + autoComplete so Chrome/Safari can recognize this as
              a login form and offer to save/autofill it */}
          <input
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-lg border border-brand-border bg-white p-2.5 pl-10 text-brand-ink transition focus:border-brand-navy focus:outline-none focus:ring-1 focus:ring-brand-navy"
          />
        </div>

        <label className="mb-1 block text-sm font-medium text-brand-ink">
          Password
        </label>

        {/* This wrapper lets us place the lock icon on the left and the
            show/hide button on the right, both inside the input's box */}
        <div className="relative mb-6">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted">
            <LockIcon />
          </span>

          {/* type switches between "password" (dots) and "text"
              (visible) depending on the showPassword state */}
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-lg border border-brand-border bg-white p-2.5 pl-10 pr-11 text-brand-ink transition focus:border-brand-navy focus:outline-none focus:ring-1 focus:ring-brand-navy"
          />

          {/* type="button" (not "submit") stops this button from
              accidentally submitting the form when clicked.
              It now shows an eye icon instead of the words Show/Hide;
              the toggle itself works exactly as before. */}
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted transition hover:text-brand-navy"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-brand-navy p-2.5 font-medium text-white transition hover:bg-brand-navy-light disabled:opacity-50"
        >
          {isLoading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------
// Small icon helpers. Each one just draws a tiny picture (an SVG) and
// uses the surrounding text color, so the icon color is controlled by
// the class on the wrapper above, not by anything inside these.
// ---------------------------------------------------------------------

// Envelope icon, shown inside the Email box
function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}

// Padlock icon, shown inside the Password box
function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 018 0v4" />
    </svg>
  );
}

// Open eye: shown while the password is hidden (click to reveal it)
function EyeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

// Eye with a line through it: shown while the password is visible
// (click to hide it again)
function EyeOffIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.9 17.9A10.1 10.1 0 0112 19c-6.5 0-10-7-10-7a17.7 17.7 0 014.1-5M9.9 5.2A9.7 9.7 0 0112 5c6.5 0 10 7 10 7a17.8 17.8 0 01-2.2 3.2M1 1l22 22" />
      <path d="M9.9 9.9a3 3 0 004.2 4.2" />
    </svg>
  );
}