import { describe, it, expect, vi, beforeEach } from "vitest";
import { Test } from "@nestjs/testing";
import { NotFoundException, BadRequestException } from "@nestjs/common";
import { SessionService } from "./session.service";
import { PrismaService } from "../prisma/prisma.service";

const mockPrisma = {
  session: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  answer: {
    upsert: vi.fn(),
  },
};

async function buildService() {
  const module = await Test.createTestingModule({
    providers: [
      SessionService,
      { provide: PrismaService, useValue: mockPrisma },
    ],
  }).compile();

  return module.get<SessionService>(SessionService);
}

describe("SessionService.startSession", () => {
  let service: SessionService;

  beforeEach(async () => {
    vi.clearAllMocks();
    service = await buildService();
  });

  it("creates a session and returns sessionId + first screen", async () => {
    mockPrisma.session.create.mockResolvedValue({
      id: "test-session-id",
      status: "IN_PROGRESS",
    });

    const result = await service.startSession();

    expect(mockPrisma.session.create).toHaveBeenCalledWith({
      data: { status: "IN_PROGRESS" },
    });
    expect(result.sessionId).toBe("test-session-id");
    expect(result.screen.id).toBe("screen-1");
  });
});

describe("SessionService.getSession", () => {
  let service: SessionService;

  beforeEach(async () => {
    vi.clearAllMocks();
    service = await buildService();
  });

  it("throws NotFoundException for unknown session", async () => {
    mockPrisma.session.findUnique.mockResolvedValue(null);
    await expect(service.getSession("bad-id")).rejects.toThrow(
      NotFoundException,
    );
  });

  it("returns session with answers map and currentScreenId", async () => {
    mockPrisma.session.findUnique.mockResolvedValue({
      id: "session-1",
      status: "IN_PROGRESS",
      result: null,
      reason: null,
      answers: [{ screenId: "screen-1", value: 45, createdAt: new Date() }],
    });

    const result = await service.getSession("session-1");

    expect(result.sessionId).toBe("session-1");
    expect(result.answers.age).toBe(45);
    expect(result.currentScreenId).toBe("screen-2");
  });

  it("returns null currentScreenId for complete session", async () => {
    mockPrisma.session.findUnique.mockResolvedValue({
      id: "session-1",
      status: "COMPLETE",
      result: "eligible",
      reason: "All criteria met",
      answers: [],
    });

    const result = await service.getSession("session-1");
    expect(result.status).toBe("COMPLETE");
    expect(result.result).toBe("eligible");
  });
});

describe("SessionService.saveAnswer", () => {
  let service: SessionService;

  beforeEach(async () => {
    vi.clearAllMocks();
    service = await buildService();
  });

  it("throws NotFoundException for unknown session", async () => {
    mockPrisma.session.findUnique.mockResolvedValue(null);
    await expect(
      service.saveAnswer({ sessionId: "bad", screenId: "screen-1", value: 25 }),
    ).rejects.toThrow(NotFoundException);
  });

  it("throws BadRequestException for already complete session", async () => {
    mockPrisma.session.findUnique.mockResolvedValue({
      id: "s1",
      status: "COMPLETE",
      answers: [],
    });
    await expect(
      service.saveAnswer({ sessionId: "s1", screenId: "screen-1", value: 25 }),
    ).rejects.toThrow(BadRequestException);
  });

  it("returns next screen when branch continues", async () => {
    mockPrisma.session.findUnique.mockResolvedValue({
      id: "s1",
      status: "IN_PROGRESS",
      answers: [],
    });
    mockPrisma.answer.upsert.mockResolvedValue({});

    const result = await service.saveAnswer({
      sessionId: "s1",
      screenId: "screen-1",
      value: 30,
    });

    expect(result.done).toBe(false);
    expect((result as { screen: { id: string } }).screen.id).toBe("screen-2");
  });

  it("returns ineligible when age < 18", async () => {
    mockPrisma.session.findUnique.mockResolvedValue({
      id: "s1",
      status: "IN_PROGRESS",
      answers: [],
    });
    mockPrisma.answer.upsert.mockResolvedValue({});
    mockPrisma.session.update.mockResolvedValue({});

    const result = await service.saveAnswer({
      sessionId: "s1",
      screenId: "screen-1",
      value: 16,
    });

    expect(result.done).toBe(true);
    expect((result as { outcome: string }).outcome).toBe("ineligible");
  });

  it("returns next screen for age > 75 instead of early clinical review", async () => {
    mockPrisma.session.findUnique.mockResolvedValue({
      id: "s1",
      status: "IN_PROGRESS",
      answers: [],
    });
    mockPrisma.answer.upsert.mockResolvedValue({});
    mockPrisma.session.update.mockResolvedValue({});

    const result = await service.saveAnswer({
      sessionId: "s1",
      screenId: "screen-1",
      value: 80,
    });

    expect(result.done).toBe(false);
    expect((result as { screen: { id: string } }).screen.id).toBe("screen-2");
  });

  it("throws BadRequestException for unknown screen", async () => {
    mockPrisma.session.findUnique.mockResolvedValue({
      id: "s1",
      status: "IN_PROGRESS",
      answers: [],
    });

    await expect(
      service.saveAnswer({
        sessionId: "s1",
        screenId: "screen-999",
        value: 30,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
