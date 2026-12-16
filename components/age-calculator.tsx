"use client";

import { calculateAge } from "@/lib/age";
import { CalculatorInput, CalculatorPanel } from "@/components/calculator-fields";
import { ResultCard } from "@/components/result-card";
import { Button } from "@/components/tool-controls";
import {
  isDateInputValue,
  usePersistedInputs,
} from "@/hooks/use-persisted-inputs";

type AgeResult = ReturnType<typeof calculateAge>;
type AgeInputs = { birthDate: string; asOfDate: string };

const initialInputs: AgeInputs = { birthDate: "", asOfDate: "" };

function isAgeInputs(value: unknown): value is AgeInputs {
  return (
    typeof value === "object" &&
    value !== null &&
    "birthDate" in value &&
    isDateInputValue(value.birthDate) &&
    "asOfDate" in value &&
    isDateInputValue(value.asOfDate)
  );
}

function formatAge({ years, months, days }: AgeResult): string {
  return [
    `${years} ${years === 1 ? "year" : "years"}`,
    `${months} ${months === 1 ? "month" : "months"}`,
    `${days} ${days === 1 ? "day" : "days"}`,
  ].join(", ");
}

function getTodayDate(): string {
  const today = new Date();
  return [
    String(today.getFullYear()).padStart(4, "0"),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

export function AgeCalculator() {
  const [inputs, setInputs] = usePersistedInputs(
    "age-calculator",
    initialInputs,
    isAgeInputs,
  );
  const dateError =
    inputs.birthDate &&
    inputs.asOfDate &&
    inputs.birthDate > inputs.asOfDate
      ? "Calculation date must be on or after the date of birth."
      : "";
  const result =
    inputs.birthDate && inputs.asOfDate && !dateError
      ? calculateAge(inputs.birthDate, inputs.asOfDate)
      : null;

  function reset() {
    setInputs(initialInputs);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <CalculatorPanel>
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <CalculatorInput
              id="age-birth-date"
              label="Date of birth"
              onChange={(birthDate) =>
                setInputs((current) => ({ ...current, birthDate }))
              }
              type="date"
              value={inputs.birthDate}
            />
            <div>
              <CalculatorInput
                error={dateError}
                id="age-as-of-date"
                label="Calculate age on"
                onChange={(asOfDate) =>
                  setInputs((current) => ({ ...current, asOfDate }))
                }
                type="date"
                value={inputs.asOfDate}
              />
              <Button
                className="mt-2"
                onClick={() =>
                  setInputs((current) => ({
                    ...current,
                    asOfDate: getTodayDate(),
                  }))
                }
                variant="secondary"
              >
                Today
              </Button>
            </div>
          </div>
        </div>
      </CalculatorPanel>

      <ResultCard
        copyText={
          result
            ? `Age on ${inputs.asOfDate}: ${formatAge(result)}`
            : undefined
        }
        description="Exact calendar age on the selected date."
        emptyState="Choose a birth date and calculation date to see an exact calendar age."
        onReset={reset}
        title={result ? "Age on selected date" : "Your result"}
      >
        {result ? (
          <p className="text-result font-bold tracking-tight text-accent-link">
            {formatAge(result)}
          </p>
        ) : null}
      </ResultCard>
    </div>
  );
}
