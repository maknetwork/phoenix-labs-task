import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Stethoscope,
  AlertTriangle,
} from "lucide-react";
import { useSessionStore } from "@/store/session";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const OUTCOME_CONFIG = {
  eligible: {
    Icon: CheckCircle2,
    iconClass: "text-green-600",
    heading: "You appear to be eligible",
    headingClass: "text-green-800",
    cardClass: "border-green-200 bg-green-50",
  },
  ineligible: {
    Icon: XCircle,
    iconClass: "text-destructive",
    heading: "Not eligible at this time",
    headingClass: "text-destructive",
    cardClass: "border-destructive/20 bg-destructive/5",
  },
  clinical_review: {
    Icon: Stethoscope,
    iconClass: "text-amber-600",
    heading: "Clinical review recommended",
    headingClass: "text-amber-800",
    cardClass: "border-amber-200 bg-amber-50",
  },
} as const;

export function ResultScreen() {
  const router = useRouter();
  const { outcome, reason, reset } = useSessionStore();

  const config =
    OUTCOME_CONFIG[
      (outcome as keyof typeof OUTCOME_CONFIG) ?? "clinical_review"
    ];
  const { Icon } = config;

  function handleRestart() {
    reset();
    router.push("/");
  }

  return (
    <div data-testid="result-screen">
      <div
        className={cn("rounded-2xl border p-6 mb-6", config.cardClass)}
        role="status"
        aria-live="polite"
        data-testid={`outcome-${outcome}`}
      >
        <div className="flex items-start gap-4">
          <Icon
            className={cn("flex-shrink-0 w-8 h-8 mt-0.5", config.iconClass)}
            aria-hidden="true"
          />
          <div>
            <h2 className={cn("text-xl font-bold", config.headingClass)}>
              {config.heading}
            </h2>
            {reason && (
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                {reason}
              </p>
            )}
          </div>
        </div>
      </div>

      <Alert variant="warning" className="mb-6">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Important</AlertTitle>
        <AlertDescription>
          This screening result is not a medical diagnosis or prescription.
          Please consult with a qualified healthcare provider to discuss your
          options.
        </AlertDescription>
      </Alert>

      <Button
        variant="secondary"
        size="lg"
        onClick={handleRestart}
        data-testid="restart-btn"
        className="w-full"
      >
        Start a new screening
      </Button>
    </div>
  );
}
