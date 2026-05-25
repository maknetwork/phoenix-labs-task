"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, AlertTriangle, Info } from "lucide-react";
import { useSessionStore } from "@/store/session";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function LandingPage() {
  const router = useRouter();
  const {
    sessionId,
    currentScreenId,
    reset,
    setSession,
    setLoading,
    setError,
    isLoading,
  } = useSessionStore();

  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);

  const resuming =
    hydrated &&
    !!sessionId &&
    !!currentScreenId &&
    currentScreenId !== "result";

  async function handleStart() {
    reset();
    setLoading(true);
    try {
      const { sessionId: id, screen } = await api.startSession();
      setSession(id, screen);
      router.push(`/form/${screen.id}`);
    } catch {
      setError("Failed to start session. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleResume() {
    if (currentScreenId) {
      router.push(`/form/${currentScreenId}`);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-accent/60 to-background flex items-center justify-center px-4 py-8">
      <Card className="max-w-lg w-full">
        <CardHeader className="text-center">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent mx-auto mb-4"
            aria-hidden="true"
          >
            <ClipboardList className="w-8 h-8 text-primary" />
          </div>
          <CardTitle>GLP-1 Eligibility Screening</CardTitle>
          <CardDescription className="mt-2 leading-relaxed">
            Complete this confidential self-screening questionnaire to find out
            if you may be eligible for GLP-1 weight-loss medication. This
            typically takes 3–5 minutes.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Alert
            variant="warning"
            className="mb-6"
            role="note"
            aria-label="Medical disclaimer"
          >
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              This screening does not constitute medical advice. Always consult
              a qualified healthcare provider before starting any medication.
            </AlertDescription>
          </Alert>

          {resuming && (
            <Alert variant="info" className="mb-4">
              <Info className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium">
                  You have an in-progress screening.
                </p>
                <p className="mt-1">
                  Would you like to continue where you left off?
                </p>
                <div className="flex gap-3 mt-3">
                  <Button
                    size="sm"
                    onClick={handleResume}
                    data-testid="resume-btn"
                    className="flex-1"
                  >
                    Resume screening
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleStart}
                    data-testid="restart-btn"
                    className="flex-1"
                  >
                    Start over
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {hydrated && !resuming && (
            <Button
              size="lg"
              onClick={handleStart}
              disabled={isLoading}
              data-testid="start-btn"
              className="w-full"
              aria-busy={isLoading}
            >
              {isLoading ? "Starting…" : "Begin Screening"}
            </Button>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            15 questions · Confidential · Takes ~5 minutes
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
