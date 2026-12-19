"use client";

import { useActionState } from "react";
import { KeyRound, UserCog } from "lucide-react";
import { createAuthorityAccount, type AuthorityState } from "@/app/actions/authority";
import { PasswordInput, SubmitButton } from "@/components/form";

const initial: AuthorityState = {};

export function AuthorityAccountForm() {
  const [state, action] = useActionState(createAuthorityAccount, initial);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3">
      {state.error ? (
        <div role="alert" className="rounded-lg border border-critical/25 bg-critical/5 px-3 py-2 text-[0.72rem] font-medium text-critical">
          {state.error}
        </div>
      ) : null}
      {state.success ? <div className="rounded-lg border border-teal/25 bg-teal/5 px-3 py-2 text-[0.72rem] font-medium text-teal">{state.success}</div> : null}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {[
          { name: "fullName", label: "Full name", placeholder: "New Authority Officer" },
          { name: "email", label: "Official email", placeholder: "officer@disastershield.demo", type: "email" },
          { name: "mobile", label: "Mobile", placeholder: "9443000099" },
          { name: "designation", label: "Designation", placeholder: "Additional Collector" },
          { name: "department", label: "Department", placeholder: "District Administration" },
          { name: "employeeId", label: "Employee ID", placeholder: "DDMA-CUD-050" },
        ].map((field) => (
          <div key={field.name} className="space-y-1">
            <label htmlFor={`authority-${field.name}`} className="block text-[0.68rem] font-semibold text-slateblue">
              {field.label}
            </label>
            <input
              id={`authority-${field.name}`}
              name={field.name}
              type={field.type ?? "text"}
              required
              placeholder={field.placeholder}
              className={`field !py-1.5 !text-xs ${errors[field.name] ? "field-error" : ""}`}
            />
            {errors[field.name] ? <p className="text-[0.65rem] font-medium text-critical">{errors[field.name]}</p> : null}
          </div>
        ))}
        <div className="space-y-1 sm:col-span-2">
          <label htmlFor="authority-password" className="block text-[0.68rem] font-semibold text-slateblue">
            Initial password
          </label>
          <PasswordInput id="authority-password" name="password" placeholder="Strong temporary password" autoComplete="new-password" invalid={!!errors.password} />
          {errors.password ? <p className="text-[0.65rem] font-medium text-critical">{errors.password}</p> : null}
        </div>
      </div>
      <p className="rounded-lg bg-canvas px-2.5 py-1.5 text-[0.66rem] leading-relaxed text-slateblue/65">
        Authority accounts can only be created by an existing authority. Public registration for this role is permanently disabled and the creation is written to the audit log.
      </p>
      <SubmitButton pendingLabel="Provisioning…" className="btn btn-primary w-full !py-2 !text-xs">
        <UserCog className="h-3.5 w-3.5" /> Provision authority account
      </SubmitButton>
      <p className="flex items-center gap-1 text-[0.64rem] text-slateblue/45">
        <KeyRound className="h-3 w-3" /> Share the initial password through a verified channel; the officer should change it after first sign-in.
      </p>
    </form>
  );
}
