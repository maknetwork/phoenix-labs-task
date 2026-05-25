"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface NumberScreenProps {
  id: string;
  prompt: string;
  fieldKey: string;
  defaultValue?: number;
  onSubmit: (value: number) => void;
  isLoading: boolean;
}

export function NumberScreen({
  id,
  prompt,
  fieldKey,
  defaultValue,
  onSubmit,
  isLoading,
}: NumberScreenProps) {
  const [value, setValue] = useState<string>(defaultValue?.toString() ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValue(defaultValue?.toString() ?? "");
  }, [defaultValue]);

  const inputId = `input-${fieldKey}`;
  const errorId = `error-${fieldKey}`;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = parseFloat(value);
    if (value.trim() === "" || isNaN(num)) {
      setError("Please enter a valid number.");
      return;
    }
    if (num < 0) {
      setError("Value must be a positive number.");
      return;
    }
    setError(null);
    onSubmit(num);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`screen-heading-${id}`}
      data-testid={`screen-${id}`}
    >
      <Label
        htmlFor={inputId}
        id={`screen-heading-${id}`}
        className="block text-lg font-semibold text-foreground mb-4 leading-snug"
      >
        {prompt}
      </Label>

      <Input
        id={inputId}
        name={fieldKey}
        type="number"
        inputMode="decimal"
        step="any"
        min="0"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (error) setError(null);
        }}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? "true" : "false"}
        data-testid={`input-${fieldKey}`}
        className={cn(
          "h-12 text-lg",
          error && "border-destructive bg-destructive/5",
        )}
        autoFocus
      />

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 text-sm text-destructive"
          data-testid="input-error"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={isLoading || value.trim() === ""}
        data-testid="next-btn"
        className="mt-6 w-full"
        aria-busy={isLoading}
      >
        {isLoading ? "Saving…" : "Next"}
      </Button>
    </form>
  );
}
