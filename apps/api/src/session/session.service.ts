import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import {
  getFirstScreen,
  getScreenById,
  getNextNavigation,
  evaluate,
  resolveComputedValue,
} from "@phoenix/shared";
import type { AnswerValue, Answers } from "@phoenix/shared";
import type { AnswerDto } from "./dto/answer.dto";

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async startSession() {
    const session = await this.prisma.session.create({
      data: { status: "IN_PROGRESS" },
    });

    const firstScreen = getFirstScreen();

    return {
      sessionId: session.id,
      screen: firstScreen,
    };
  }

  async saveAnswer(dto: AnswerDto) {
    const session = await this.prisma.session.findUnique({
      where: { id: dto.sessionId },
      include: { answers: true },
    });

    if (!session) {
      throw new NotFoundException(`Session ${dto.sessionId} not found`);
    }

    if (session.status === "COMPLETE") {
      throw new BadRequestException("Session is already complete");
    }

    const screen = getScreenById(dto.screenId);
    if (!screen) {
      throw new BadRequestException(`Unknown screen: ${dto.screenId}`);
    }

    const existingAnswers = this.buildAnswersMap(session.answers);

    let valueToSave: AnswerValue = dto.value;
    if (screen.type === "computed") {
      valueToSave = resolveComputedValue(screen, existingAnswers);
    }

    if (screen.type !== "result") {
      await this.prisma.answer.upsert({
        where: {
          sessionId_screenId: {
            sessionId: dto.sessionId,
            screenId: dto.screenId,
          },
        },
        create: {
          sessionId: dto.sessionId,
          screenId: dto.screenId,
          value: valueToSave as object,
        },
        update: {
          value: valueToSave as object,
        },
      });
    }

    const updatedAnswers: Answers = { ...existingAnswers };
    if (screen.key) {
      updatedAnswers[screen.key] = valueToSave;
    }

    const navigation = getNextNavigation(
      dto.screenId,
      valueToSave,
      updatedAnswers,
    );

    if (navigation.type === "end") {
      const endTarget = navigation.endTarget!;

      let result: Answers;
      let reason: string;

      if (endTarget === "end:final_evaluation") {
        const evalResult = evaluate(updatedAnswers);
        result = { outcome: evalResult.outcome } as unknown as Answers;
        reason = evalResult.reason;

        await this.prisma.session.update({
          where: { id: dto.sessionId },
          data: {
            status: "COMPLETE",
            result: evalResult.outcome,
            reason: evalResult.reason,
          },
        });
      } else {
        const earlyResult = this.resolveEarlyEnd(endTarget);
        result = { outcome: earlyResult.outcome } as unknown as Answers;
        reason = earlyResult.reason;

        await this.prisma.session.update({
          where: { id: dto.sessionId },
          data: {
            status: "COMPLETE",
            result: earlyResult.outcome,
            reason: earlyResult.reason,
          },
        });
      }

      return {
        done: true,
        outcome: (result as { outcome: string }).outcome,
        reason,
      };
    }

    return {
      done: false,
      screen: navigation.screen,
    };
  }

  async getSession(sessionId: string) {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: { answers: { orderBy: { createdAt: "asc" } } },
    });

    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }

    const answersMap = this.buildAnswersMap(session.answers);
    const currentScreenId =
      session.status === "COMPLETE"
        ? null
        : this.deriveCurrentScreen(session.answers, answersMap);

    return {
      sessionId: session.id,
      status: session.status,
      result: session.result,
      reason: session.reason,
      currentScreenId,
      answers: answersMap,
    };
  }

  private buildAnswersMap(
    answers: Array<{ screenId: string; value: unknown }>,
  ): Answers {
    const map: Answers = {};
    for (const answer of answers) {
      const screen = getScreenById(answer.screenId);
      if (screen?.key) {
        map[screen.key] = answer.value as AnswerValue;
      }
    }
    return map;
  }

  private deriveCurrentScreen(
    answers: Array<{ screenId: string; value: unknown }>,
    answersMap: Answers,
  ): string | null {
    if (answers.length === 0) return "screen-1";

    const lastAnswer = answers[answers.length - 1];
    const lastScreen = getScreenById(lastAnswer.screenId);
    if (!lastScreen) return null;

    try {
      const nav = getNextNavigation(
        lastAnswer.screenId,
        lastAnswer.value as AnswerValue,
        answersMap,
      );
      if (nav.type === "screen" && nav.screen) {
        return nav.screen.id;
      }
    } catch {}

    return null;
  }

  private resolveEarlyEnd(endTarget: string): {
    outcome: string;
    reason: string;
  } {
    const map: Record<string, { outcome: string; reason: string }> = {
      "end:ineligible:underage": {
        outcome: "ineligible",
        reason: "Underage — applicants must be 18 or older.",
      },
      "end:ineligible:bmi_too_low": {
        outcome: "ineligible",
        reason: "BMI Too Low — a BMI of 25 or above is required.",
      },
      "end:ineligible:pregnancy": {
        outcome: "ineligible",
        reason:
          "Pregnancy Contraindication — GLP-1 therapy is contraindicated during pregnancy.",
      },
      "end:ineligible:uncontrolled_diabetes": {
        outcome: "ineligible",
        reason:
          "Uncontrolled Diabetes — HbA1c above 9.0% indicates uncontrolled diabetes.",
      },
      "end:clinical_review:age": {
        outcome: "clinical_review",
        reason: "Age above 75 — clinical review required before prescribing.",
      },
      "end:clinical_review:high_bmi": {
        outcome: "clinical_review",
        reason: "High BMI (≥40) — clinical supervision required.",
      },
      "end:clinical_review:already_on_therapy": {
        outcome: "clinical_review",
        reason:
          "Already on GLP-1 Therapy — review current treatment plan before initiating a new prescription.",
      },
    };

    return (
      map[endTarget] ?? {
        outcome: "ineligible",
        reason: "Unknown termination.",
      }
    );
  }
}
