"use client";

import { useActionState, useState } from "react";
import { KeyRound, Save, UserRound } from "lucide-react";
import { changePassword, updateProfile, type AccountState } from "@/app/actions/account";
import { PasswordInput, SubmitButton } from "@/components/form";

const initial: AccountState = {};

function Feedback({ state }: { state: AccountState }) {
  if (state.error) {
    return (
      <div role="alert" className="rounded-lg border border-critical/25 bg-critical/5 px-3 py-2 text-[0.74rem] font-medium text-critical">
        {state.error}
      </div>
    );
  }
  if (state.success) {
    return <div className="rounded-lg border border-teal/25 bg-teal/5 px-3 py-2 text-[0.74rem] font-medium text-teal">{state.success}</div>;
  }
  return null;
}

export function ProfileForm({ fullName, mobile, location, email }: { fullName: string; mobile: string; location: string; email: string }) {
  const [state, action] = useActionState(updateProfile, initial);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3">
      <Feedback state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="profile-name" className="block text-xs font-semibold text-slateblue">
            Full name
          </label>
          <input id="profile-name" name="fullName" defaultValue={fullName} className={`field ${errors.fullName ? "field-error" : ""}`} />
          {errors.fullName ? <p className="text-[0.7rem] font-medium text-critical">{errors.fullName}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="profile-email" className="block text-xs font-semibold text-slateblue">
            Email (read only)
          </label>
          <input id="profile-email" value={email} readOnly className="field cursor-not-allowed bg-canvas/60 text-slateblue/70" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="profile-mobile" className="block text-xs font-semibold text-slateblue">
            Mobile number
          </label>
          <input id="profile-mobile" name="mobile" defaultValue={mobile} inputMode="numeric" className={`field ${errors.mobile ? "field-error" : ""}`} />
          {errors.mobile ? <p className="text-[0.7rem] font-medium text-critical">{errors.mobile}</p> : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="profile-location" className="block text-xs font-semibold text-slateblue">
            Location
          </label>
          <input id="profile-location" name="location" defaultValue={location} className={`field ${errors.location ? "field-error" : ""}`} />
          {errors.location ? <p className="text-[0.7rem] font-medium text-critical">{errors.location}</p> : null}
        </div>
      </div>
      <SubmitButton pendingLabel="Saving…" className="btn btn-primary">
        <Save className="h-3.5 w-3.5" /> Save profile
      </SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePassword, initial);
  const [next, setNext] = useState("");
  return (
    <form action={action} className="space-y-3">
      <Feedback state={state} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="current" className="block text-xs font-semibold text-slateblue">
            Current password
          </label>
          <PasswordInput id="current" name="current" placeholder="Current password" autoComplete="current-password" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="next" className="block text-xs font-semibold text-slateblue">
            New password
          </label>
          <PasswordInput id="next" name="next" placeholder="New password" autoComplete="new-password" onChange={setNext} />
          {next ? (
            <p className="text-[0.65rem] text-slateblue/60">
              Strength: {[next.length >= 8, /[A-Z]/.test(next) && /[a-z]/.test(next), /[0-9]/.test(next), /[^A-Za-z0-9]/.test(next)].filter(Boolean).length}/4 checks passed
            </p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="confirm" className="block text-xs font-semibold text-slateblue">
            Confirm new password
          </label>
          <PasswordInput id="confirm" name="confirm" placeholder="Re-enter new password" autoComplete="new-password" />
        </div>
      </div>
      <SubmitButton pendingLabel="Updating…" className="btn btn-ghost">
        <KeyRound className="h-3.5 w-3.5" /> Change password
      </SubmitButton>
    </form>
  );
}

export function ProfileHeader({ name, email, role }: { name: string; email: string; role: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-navy text-sm font-bold text-white">{name.split(" ").slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}</span>
      <div>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-navy">
          <UserRound className="h-3.5 w-3.5 text-teal" /> {name}
        </p>
        <p className="text-[0.7rem] text-slateblue/60">{email} · {role}</p>
      </div>
    </div>
  );
}
