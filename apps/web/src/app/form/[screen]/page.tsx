"use client";

import { useEffect, useCallback } from "react";
import { useParams, useRouter, notFound } from "next/navigation";
import { useSessionStore } from "@/store/session";
import { api } from "@/lib/api";
import { AlertCircle } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { NumberScreen } from "@/components/screens/NumberScreen";
import { RadioScreen } from "@/components/screens/RadioScreen";
import { CheckboxScreen } from "@/components/screens/CheckboxScreen";
import { ResultScreen } from "@/components/screens/ResultScreen";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  getScreenById,
  getTotalInputScreens,
  computeBmi,
} from "@phoenix/shared";
import type { FormScreen } from "@phoenix/shared";

const TOTAL_SCREENS = getTotalInputScreens();

export default function FormPage() {
  const params = useParams<{ screen: string }>();
  const router = useRouter();
  const store = useSessionStore();

  const screenId = params.screen;
  const isResultScreen = screenId === "result";

  const screen: FormScreen | undefined = isResultScreen
    ? undefined
    : getScreenById(screenId);

  useEffect(() => {
    if (!isResultScreen && !screen) {
      notFound();
    }
  }, [isResultScreen, screen]);

  const restoreSession = useCallback(async () => {
    const { sessionId } = store;

    if (!sessionId) {
      router.replace("/");
      return;
    }

    try {
      const serverState = await api.getSession(sessionId);

      if (serverState.status === "COMPLETE") {
        store.hydrateFromServer(
          serverState.sessionId,
          "result",
          serverState.answers,
          serverState.result,
          serverState.reason,
        );
        if (!isResultScreen) router.replace("/form/result");
        return;
      }

      store.hydrateFromServer(
        serverState.sessionId,
        serverState.currentScreenId,
        serverState.answers,
        serverState.result,
        serverState.reason,
      );

      if (
        serverState.currentScreenId &&
        serverState.currentScreenId !== screenId
      ) {
        router.replace(`/form/${serverState.currentScreenId}`);
      }
    } catch {
      router.replace("/");
    }
  }, [store, router, screenId, isResultScreen]);

  useEffect(() => {
    restoreSession();
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAnswer(value: number | string | string[]) {
    if (!screen || !store.sessionId) return;

    store.setLoading(true);
    store.setError(null);

    if (screen.key) {
      store.recordAnswer(screen.key, value);
    }

    try {
      if (screen.type === "computed") {
        const bmi = computeBmi(
          Number(store.answers.weight),
          Number(store.answers.height),
        );
        store.recordAnswer("bmi", bmi);

        const response = await api.saveAnswer(store.sessionId, screen.id, bmi);

        if (response.done) {
          store.setOutcome(response.outcome, response.reason);
          router.push("/form/result");
        } else {
          store.setCurrentScreen(response.screen.id);
          router.push(`/form/${response.screen.id}`);
        }
        return;
      }

      if (screen.type === "result") {
        const response = await api.saveAnswer(
          store.sessionId,
          screen.id,
          "evaluate",
        );

        if (response.done) {
          store.setOutcome(response.outcome, response.reason);
          router.push("/form/result");
        }
        return;
      }

      const response = await api.saveAnswer(store.sessionId, screen.id, value);

      if (response.done) {
        store.setOutcome(response.outcome, response.reason);
        router.push("/form/result");
      } else {
        store.setCurrentScreen(response.screen.id);
        router.push(`/form/${response.screen.id}`);
      }
    } catch {
      store.setError("Failed to save your answer. Please try again.");
    } finally {
      store.setLoading(false);
    }
  }

  useEffect(() => {
    if (screen?.type === "computed") {
      handleAnswer(0);
    }
    if (screen?.type === "result") {
      handleAnswer("evaluate");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen?.type]);

  if (isResultScreen) {
    return (
      <FormShell screenNumber={TOTAL_SCREENS} total={TOTAL_SCREENS} isResult>
        <ResultScreen />
      </FormShell>
    );
  }

  if (!screen || !store.sessionId) {
    return (
      <FormShell screenNumber={1} total={TOTAL_SCREENS}>
        <div
          className="flex justify-center py-12"
          aria-busy="true"
          aria-label="Loading…"
        >
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </FormShell>
    );
  }

  if (screen.type === "computed") {
    return (
      <FormShell screenNumber={screen.screenNumber} total={TOTAL_SCREENS}>
        <div
          className="flex flex-col items-center py-12 gap-4"
          aria-live="polite"
        >
          <div
            className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
            aria-hidden="true"
          />
          <p className="text-muted-foreground text-sm">Calculating your BMI…</p>
        </div>
      </FormShell>
    );
  }

  if (screen.type === "result") {
    return (
      <FormShell screenNumber={screen.screenNumber} total={TOTAL_SCREENS}>
        <div
          className="flex flex-col items-center py-12 gap-4"
          aria-live="polite"
          data-testid={`screen-${screen.id}`}
        >
          <div
            className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
            aria-hidden="true"
          />
          <p className="text-muted-foreground text-sm">
            Reviewing your eligibility…
          </p>
        </div>
      </FormShell>
    );
  }

  const defaultValue = screen.key ? store.answers[screen.key] : undefined;

  return (
    <FormShell screenNumber={screen.screenNumber} total={TOTAL_SCREENS}>
      {store.error && (
        <Alert variant="destructive" className="mb-4" data-testid="api-error">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{store.error}</AlertDescription>
        </Alert>
      )}

      {screen.type === "number" && (
        <NumberScreen
          id={screen.id}
          prompt={screen.prompt!}
          fieldKey={screen.key!}
          defaultValue={defaultValue as number | undefined}
          onSubmit={handleAnswer}
          isLoading={store.isLoading}
        />
      )}

      {screen.type === "radio" && (
        <RadioScreen
          id={screen.id}
          prompt={screen.prompt!}
          fieldKey={screen.key!}
          options={screen.options!}
          defaultValue={defaultValue as string | undefined}
          onSubmit={handleAnswer}
          isLoading={store.isLoading}
        />
      )}

      {screen.type === "checkbox" && (
        <CheckboxScreen
          id={screen.id}
          prompt={screen.prompt!}
          fieldKey={screen.key!}
          options={screen.options!}
          defaultValue={defaultValue as string[] | undefined}
          onSubmit={handleAnswer}
          isLoading={store.isLoading}
        />
      )}
    </FormShell>
  );
}

function FormShell({
  children,
  screenNumber,
  total,
  isResult = false,
}: {
  children: React.ReactNode;
  screenNumber: number;
  total: number;
  isResult?: boolean;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-accent/60 to-background flex items-center justify-center px-4 py-8">
      <Card className="max-w-lg w-full">
        <CardContent className="pt-8">
          <div className="flex items-center gap-3 mb-6">
            <a
              href="/"
              className="text-xs text-muted-foreground hover:text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              aria-label="Back to home"
            >
              ← Back
            </a>
            <div className="flex-1">
              <ProgressBar
                current={isResult ? total : screenNumber}
                total={total}
              />
            </div>
          </div>

          {children}
        </CardContent>
      </Card>
    </div>
  );
}
