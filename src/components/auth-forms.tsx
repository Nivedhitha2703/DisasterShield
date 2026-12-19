"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, KeyRound, Lock, Mail, ShieldCheck, UserPlus } from "lucide-react";
import { registerCitizen, requestOfficialAccess, requestPasswordReset, signIn, type AuthState } from "@/app/actions/auth";
import { PasswordInput, PasswordStrengthMeter, SubmitButton } from "@/components/form";
import { CATEGORY_OPTIONS } from "@/lib/utils";

const initial: AuthState = {};

function ErrorBox({ state }: { state: AuthState }) {
  if (!state.error) return null;
  return (
    <div role="alert" className="rounded-lg border border-critical/25 bg-critical/5 px-3 py-2 text-[0.75rem] font-medium text-critical">
      {state.error}
    </div>
  );
}

export function SignInForm({ roleHint, next }: { roleHint?: string; next?: string }) {
  const [state, action] = useActionState(signIn, initial);
  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {roleHint ? (
        <div className="rounded-lg border border-teal/25 bg-teal/5 px-3 py-2 text-[0.72rem] font-medium text-teal">
          Signing in to the {roleHint} portal. Your role decides which dashboard opens.
        </div>
      ) : null}
      <ErrorBox state={state} />
      <div className="space-y-1.5">
        <label htmlFor="login-email" className="block text-xs font-semibold text-slateblue">
          Email address
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slateblue/40" />
          <input id="login-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="field !pl-9" />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="login-password" className="block text-xs font-semibold text-slateblue">
            Password
          </label>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slateblue/40" />
          <div className="pl-0">
            <PasswordInput id="login-password" name="password" placeholder="Your password" autoComplete="current-password" />
          </div>
        </div>
      </div>
      <label className="flex items-center gap-2 text-[0.75rem] text-slateblue">
        <input type="checkbox" name="remember" className="h-3.5 w-3.5 rounded border-slateblue/30 text-teal focus:ring-teal" />
        Keep me signed in for 14 days
      </label>
      <SubmitButton pendingLabel="Signing in…" className="btn btn-primary w-full !py-2.5">
        Sign in securely <ArrowRight className="h-4 w-4" />
      </SubmitButton>
      <p className="text-center text-[0.72rem] text-slateblue/70">
        New citizen?{" "}
        <Link href="/register?role=citizen" className="font-semibold text-teal hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, initial);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-[0.72rem] font-semibold text-slateblue/70 hover:text-navy">
        Forgot your password?
      </button>
    );
  }
  return (
    <form action={action} className="space-y-2 rounded-xl border border-line bg-canvas/60 p-3">
      <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-navy">
        <KeyRound className="h-3.5 w-3.5" /> Request a password reset
      </p>
      <ErrorBox state={state} />
      {state.success ? (
        <p className="rounded-lg border border-teal/25 bg-teal/5 px-2.5 py-2 text-[0.7rem] leading-relaxed text-teal">{state.success}</p>
      ) : (
        <>
          <input name="email" type="email" required placeholder="Account email" className="field !py-1.5 !text-xs" aria-label="Account email" />
          <SubmitButton pendingLabel="Logging request…" className="btn btn-ghost w-full !py-1.5 !text-[0.72rem]">
            Submit reset request
          </SubmitButton>
          <p className="text-[0.65rem] leading-relaxed text-slateblue/60">
            This environment has no email delivery configured. Your request is logged for a district administrator, who can issue a temporary password from User Management.
          </p>
        </>
      )}
    </form>
  );
}

export function CitizenRegisterForm() {
  const [state, action] = useActionState(registerCitizen, initial);
  const [password, setPassword] = useState("");
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3.5">
      <ErrorBox state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="block text-xs font-semibold text-slateblue">
            Full name
          </label>
          <input id="fullName" name="fullName" required placeholder="Priya Selvam" className={`field ${errors.fullName ? "field-error" : ""}`} aria-invalid={!!errors.fullName} />
          {errors.fullName ? <p className="text-[0.7rem] font-medium text-critical">{errors.fullName}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-xs font-semibold text-slateblue">
            Email address
          </label>
          <input id="email" name="email" type="email" required placeholder="you@example.com" className={`field ${errors.email ? "field-error" : ""}`} aria-invalid={!!errors.email} />
          {errors.email ? <p className="text-[0.7rem] font-medium text-critical">{errors.email}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mobile" className="block text-xs font-semibold text-slateblue">
            Mobile number
          </label>
          <input id="mobile" name="mobile" required inputMode="numeric" placeholder="98765 43210" className={`field ${errors.mobile ? "field-error" : ""}`} aria-invalid={!!errors.mobile} />
          {errors.mobile ? <p className="text-[0.7rem] font-medium text-critical">{errors.mobile}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="location" className="block text-xs font-semibold text-slateblue">
            Location (town / locality)
          </label>
          <input id="location" name="location" required placeholder="Annamalai Nagar, Cuddalore" className={`field ${errors.location ? "field-error" : ""}`} aria-invalid={!!errors.location} />
          {errors.location ? <p className="text-[0.7rem] font-medium text-critical">{errors.location}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-semibold text-slateblue">
            Password
          </label>
          <PasswordInput id="password" name="password" placeholder="Create a strong password" autoComplete="new-password" invalid={!!errors.password} onChange={setPassword} />
          {errors.password ? <p className="text-[0.7rem] font-medium text-critical">{errors.password}</p> : <PasswordStrengthMeter value={password} />}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="confirm" className="block text-xs font-semibold text-slateblue">
            Confirm password
          </label>
          <PasswordInput id="confirm" name="confirm" placeholder="Re-enter your password" autoComplete="new-password" invalid={!!errors.confirm} />
          {errors.confirm ? <p className="text-[0.7rem] font-medium text-critical">{errors.confirm}</p> : null}
        </div>
      </div>
      <SubmitButton pendingLabel="Creating your account…" className="btn btn-primary w-full !py-2.5">
        <UserPlus className="h-4 w-4" /> Create citizen account
      </SubmitButton>
      <p className="text-center text-[0.68rem] leading-relaxed text-slateblue/60">
        By registering you confirm the details are accurate. Passwords are stored as salted scrypt hashes and never in plain text.
      </p>
    </form>
  );
}

export function OfficialRegisterForm() {
  const [state, action] = useActionState(requestOfficialAccess, initial);
  const [password, setPassword] = useState("");
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3.5">
      <ErrorBox state={state} />
      <div className="rounded-lg border border-emergency/25 bg-orange-50/60 px-3 py-2 text-[0.72rem] leading-relaxed text-slateblue">
        Official access is reviewed by a district authority. Your request stays <strong>pending</strong> until it is approved — you will not be able to open an officials dashboard before then.
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="block text-xs font-semibold text-slateblue">
            Full name
          </label>
          <input id="fullName" name="fullName" required className={`field ${errors.fullName ? "field-error" : ""}`} />
          {errors.fullName ? <p className="text-[0.7rem] font-medium text-critical">{errors.fullName}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-xs font-semibold text-slateblue">
            Official email
          </label>
          <input id="email" name="email" type="email" required className={`field ${errors.email ? "field-error" : ""}`} />
          {errors.email ? <p className="text-[0.7rem] font-medium text-critical">{errors.email}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mobile" className="block text-xs font-semibold text-slateblue">
            Mobile number
          </label>
          <input id="mobile" name="mobile" required inputMode="numeric" className={`field ${errors.mobile ? "field-error" : ""}`} />
          {errors.mobile ? <p className="text-[0.7rem] font-medium text-critical">{errors.mobile}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="officialType" className="block text-xs font-semibold text-slateblue">
            Access type
          </label>
          <select id="officialType" name="officialType" className="field" defaultValue="field_official">
            <option value="field_official">Field official (department staff)</option>
            <option value="volunteer">Volunteer</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="designation" className="block text-xs font-semibold text-slateblue">
            Designation
          </label>
          <input id="designation" name="designation" required placeholder="Rescue Team Lead" className={`field ${errors.designation ? "field-error" : ""}`} />
          {errors.designation ? <p className="text-[0.7rem] font-medium text-critical">{errors.designation}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="department" className="block text-xs font-semibold text-slateblue">
            Department / organisation
          </label>
          <input id="department" name="department" required placeholder="SDRF Cuddalore" className={`field ${errors.department ? "field-error" : ""}`} />
          {errors.department ? <p className="text-[0.7rem] font-medium text-critical">{errors.department}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="employeeId" className="block text-xs font-semibold text-slateblue">
            Employee / volunteer ID
          </label>
          <input id="employeeId" name="employeeId" required placeholder="SDRF-CUD-007" className={`field ${errors.employeeId ? "field-error" : ""}`} />
          {errors.employeeId ? <p className="text-[0.7rem] font-medium text-critical">{errors.employeeId}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-semibold text-slateblue">
            Password
          </label>
          <PasswordInput id="password" name="password" placeholder="Create a strong password" autoComplete="new-password" invalid={!!errors.password} onChange={setPassword} />
          {errors.password ? <p className="text-[0.7rem] font-medium text-critical">{errors.password}</p> : <PasswordStrengthMeter value={password} />}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="confirm" className="block text-xs font-semibold text-slateblue">
            Confirm password
          </label>
          <PasswordInput id="confirm" name="confirm" placeholder="Re-enter your password" autoComplete="new-password" invalid={!!errors.confirm} />
          {errors.confirm ? <p className="text-[0.7rem] font-medium text-critical">{errors.confirm}</p> : null}
        </div>
      </div>
      <SubmitButton pendingLabel="Submitting request…" className="btn btn-primary w-full !py-2.5">
        <ShieldCheck className="h-4 w-4" /> Submit access request
      </SubmitButton>
      <p className="text-center text-[0.68rem] text-slateblue/60">
        <Link href="/login?role=official" className="font-semibold text-teal hover:underline">
          Already approved? Sign in here
        </Link>
      </p>
    </form>
  );
}

export function DemoHint() {
  return (
    <div className="rounded-xl border border-line bg-canvas/70 p-3">
      <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold text-navy">
        <ShieldCheck className="h-3.5 w-3.5 text-teal" /> Evaluating DISASTERSHIELD?
      </p>
      <p className="mt-1 text-[0.68rem] leading-relaxed text-slateblue/70">
        Use the labelled demo access panel on the home page to sign in instantly as a citizen, field official, volunteer or authority account. Credentials are never displayed publicly.
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {CATEGORY_OPTIONS.slice(0, 3).map((category) => (
          <span key={category} className="rounded-full bg-white px-2 py-0.5 text-[0.6rem] font-medium text-slateblue/60 ring-1 ring-line">
            {category}
          </span>
        ))}
      </div>
    </div>
  );
}
