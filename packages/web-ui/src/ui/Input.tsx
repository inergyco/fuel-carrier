import { useState, type InputHTMLAttributes, type Ref } from "react";
import { useI18nContext } from "@fuel-carrier/i18n/react";
import { Eye, EyeOff } from "../icons";
import { cn } from "../utils";
import { Field } from "./Field";
import { useFieldIds } from "./useFieldIds";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
  /** Skip the Field wrapper when a parent already provides the label and error. */
  bare?: boolean;
  fieldClass?: string;
}

function isUsernameField(name?: string, autoComplete?: string): boolean {
  if (autoComplete?.includes("username")) {
    return true;
  }

  return name === "username";
}

export function Input({
  label,
  error,
  className,
  fieldClass,
  ref,
  type,
  name,
  autoComplete,
  id: idProp,
  bare = false,
  ...props
}: InputProps) {
  const { LL } = useI18nContext();
  const { id, errorId } = useFieldIds({ id: idProp, error });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = type === "password";
  const isLtr = isPassword || isUsernameField(name, autoComplete);
  const inputType = isPassword && passwordVisible ? "text" : type;
  const toggleLabel = passwordVisible
    ? LL.common.hidePassword()
    : LL.common.showPassword();

  function handleTogglePasswordVisibility() {
    setPasswordVisible(function toggleVisible(current) {
      return !current;
    });
  }

  const input = (
    <input
      ref={ref}
      id={id}
      name={name}
      autoComplete={autoComplete}
      type={inputType}
      dir={isLtr ? "ltr" : undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={errorId}
      className={cn(
        "input input-sm h-10 w-full rounded-lg border bg-(--panel-field) text-sm text-base-content tracking-wide placeholder:text-base-content/20 focus:outline-none focus:ring-1",
        error
          ? "border-error/60 focus:ring-error/40"
          : "border-base-content/10 focus:ring-primary/40",
        isLtr ? "px-3 text-left placeholder:text-left" : "px-3",
        isPassword && "pr-10",
        className,
      )}
      {...props}
    />
  );

  const fieldContent = (
    <div className="relative">
      {input}
      {isPassword ? (
        <button
          type="button"
          aria-label={toggleLabel}
          aria-pressed={passwordVisible}
          onClick={handleTogglePasswordVisibility}
          className="absolute right-2 top-1/2 flex size-11 min-h-11 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-base-content/45 transition-colors hover:bg-base-content/5 hover:text-base-content/70"
        >
          {passwordVisible ? (
            <EyeOff className="size-4" aria-hidden />
          ) : (
            <Eye className="size-4" aria-hidden />
          )}
        </button>
      ) : null}
    </div>
  );

  if (bare) {
    return fieldContent;
  }

  return (
    <Field
      className={fieldClass}
      label={label}
      error={error}
      htmlFor={id}
      errorId={errorId}
    >
      {fieldContent}
    </Field>
  );
}
