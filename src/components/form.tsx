"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

export function SubmitButton({
  children,
  pendingLabel = "Processing…",
  className = "btn btn-primary",
  confirm,
}: {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(className, "w-full sm:w-auto")}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
      {pending ? pendingLabel : children}
    </button>
  );
}

export function PasswordInput({
  name,
  id,
  placeholder,
  autoComplete,
  invalid,
  defaultValue,
  onChange,
}: {
  name: string;
  id: string;
  placeholder?: string;
  autoComplete?: string;
  invalid?: boolean;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        onChange={(event) => onChange?.(event.target.value)}
        aria-invalid={invalid}
        className={cn("field pr-10", invalid && "field-error")}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slateblue/60 hover:text-navy"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function PasswordStrengthMeter({ value }: { value: string }) {
  let score = 0;
  if (value.length >= 8) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/[0-9]/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  const colors = ["bg-critical", "bg-critical", "bg-emergency", "bg-teal", "bg-teal"];
  return (
    <div className="space-y-1">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((index) => (
          <span key={index} className={cn("h-1 flex-1 rounded-full", index < score ? colors[score] : "bg-slate-200")} />
        ))}
      </div>
      <p className="text-[0.68rem] text-slateblue/60">Password strength: {labels[score]}</p>
    </div>
  );
}

export function PhotoInput({ name }: { name: string }) {
  const [data, setData] = useState("");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={data} />
      <label
        htmlFor={`${name}-file`}
        className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slateblue/25 bg-canvas/60 px-4 py-3 text-xs text-slateblue transition hover:border-teal/50 hover:bg-teal/5"
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-teal shadow-sm">
          <Upload className="h-4 w-4" />
        </span>
        <span>
          <span className="block font-semibold text-navy">{fileName || "Attach a photograph (optional)"}</span>
          <span className="text-[0.68rem] text-slateblue/60">JPG or PNG, stored with the incident record · max 350 KB</span>
        </span>
      </label>
      <input
        id={`${name}-file`}
        type="file"
        accept="image/png,image/jpeg"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          setError("");
          if (!file) return;
          if (file.size > 350 * 1024) {
            setError("That image is larger than 350 KB. Choose a smaller file.");
            event.target.value = "";
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            setData(String(reader.result ?? ""));
            setFileName(file.name);
          };
          reader.onerror = () => setError("The image could not be read. Try another file.");
          reader.readAsDataURL(file);
        }}
      />
      {error ? <p className="text-[0.7rem] font-medium text-critical">{error}</p> : null}
      {data ? <img src={data} alt="Selected incident photograph preview" className="h-24 w-auto rounded-lg border border-line object-cover" /> : null}
    </div>
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost !px-2 !py-1 !text-[0.68rem]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}
