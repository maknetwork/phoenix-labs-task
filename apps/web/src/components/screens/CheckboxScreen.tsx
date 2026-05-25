"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

interface CheckboxScreenProps {
  id: string;
  prompt: string;
  fieldKey: string;
  options: string[];
  defaultValue?: string[];
  onSubmit: (value: string[]) => void;
  isLoading: boolean;
}

export function CheckboxScreen({
  id,
  prompt,
  fieldKey,
  options,
  defaultValue,
  onSubmit,
  isLoading,
}: CheckboxScreenProps) {
  const [selected, setSelected] = useState<string[]>(defaultValue ?? []);
  const legendId = `legend-${id}`;

  useEffect(() => {
    setSelected(defaultValue ?? []);
  }, [defaultValue]);

  function toggle(option: string) {
    setSelected((prev) =>
      prev.includes(option)
        ? prev.filter((o) => o !== option)
        : [...prev, option],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(selected);
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-testid={`screen-${id}`}>
      <fieldset>
        <legend
          id={legendId}
          className="block text-lg font-semibold text-foreground mb-2 leading-snug"
        >
          {prompt}
        </legend>
        <p className="text-sm text-muted-foreground mb-5">
          Select all that apply. You may also skip this question.
        </p>

        <div className="space-y-3" role="group" aria-labelledby={legendId}>
          {options.map((option) => {
            const optionId = `${fieldKey}-${option.replace(/[\s/()]+/g, "-")}`;
            const isChecked = selected.includes(option);
            return (
              <label
                key={option}
                htmlFor={optionId}
                className={cn(
                  "flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-colors",
                  isChecked
                    ? "border-primary bg-accent"
                    : "border-border bg-card hover:border-primary/40 hover:bg-accent/50",
                )}
              >
                <Checkbox
                  id={optionId}
                  name={fieldKey}
                  checked={isChecked}
                  onCheckedChange={() => toggle(option)}
                  data-testid={`checkbox-${fieldKey}-${option}`}
                />
                <span className="text-sm font-medium text-foreground">
                  {option}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <Button
        type="submit"
        size="lg"
        disabled={isLoading}
        data-testid="next-btn"
        className="mt-6 w-full"
        aria-busy={isLoading}
      >
        {isLoading ? "Saving…" : "Next"}
      </Button>
    </form>
  );
}
