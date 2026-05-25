"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

interface RadioScreenProps {
  id: string;
  prompt: string;
  fieldKey: string;
  options: string[];
  defaultValue?: string;
  onSubmit: (value: string) => void;
  isLoading: boolean;
}

export function RadioScreen({
  id,
  prompt,
  fieldKey,
  options,
  defaultValue,
  onSubmit,
  isLoading,
}: RadioScreenProps) {
  const [selected, setSelected] = useState<string>(defaultValue ?? "");
  const [error, setError] = useState<string | null>(null);
  const legendId = `legend-${id}`;
  const errorId = `error-${id}`;

  useEffect(() => {
    setSelected(defaultValue ?? "");
  }, [defaultValue]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) {
      setError("Please select an option to continue.");
      return;
    }
    setError(null);
    onSubmit(selected);
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-testid={`screen-${id}`}>
      <fieldset>
        <legend
          id={legendId}
          className="block text-lg font-semibold text-foreground mb-5 leading-snug"
        >
          {prompt}
        </legend>

        <RadioGroup
          value={selected}
          onValueChange={(val) => {
            setSelected(val);
            if (error) setError(null);
          }}
          aria-describedby={error ? errorId : undefined}
          aria-labelledby={legendId}
          className="gap-3"
        >
          {options.map((option) => {
            const optionId = `${fieldKey}-${option.replace(/\s+/g, "-")}`;
            return (
              <label
                key={option}
                htmlFor={optionId}
                className={cn(
                  "flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors",
                  selected === option
                    ? "border-primary bg-accent"
                    : "border-border bg-card hover:border-primary/40 hover:bg-accent/50",
                )}
              >
                <RadioGroupItem
                  value={option}
                  id={optionId}
                  data-testid={`radio-${fieldKey}-${option}`}
                />
                <span className="text-sm font-medium text-foreground">
                  {option}
                </span>
              </label>
            );
          })}
        </RadioGroup>
      </fieldset>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 text-sm text-destructive"
          data-testid="input-error"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={isLoading || !selected}
        data-testid="next-btn"
        className="mt-6 w-full"
        aria-busy={isLoading}
      >
        {isLoading ? "Saving…" : "Next"}
      </Button>
    </form>
  );
}
