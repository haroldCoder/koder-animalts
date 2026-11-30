import { PrismaBodyFindingService } from "./prisma-body-finding.service";
import { BodyFindingStatus, BodyFindingType, BodyView } from "../../domain/enums";

describe("PrismaBodyFindingService", () => {
    const makeRecord = (overrides: Record<string, any>) => ({
        id: "f-root",
        view: BodyView.DORSAL,
        x: "0.5500",
        y: "0.3000",
        zone: "lomo",
        type: BodyFindingType.MASS,
        description: "Masa",
        severity: null,
        sizeCm: "1.5",
        status: BodyFindingStatus.ACTIVE,
        ownerReadable: true,
        resolvedAt: null,
        createdAt: new Date("2026-10-01T10:00:00Z"),
        updatedAt: new Date("2026-10-01T10:00:00Z"),
        petId: "pet-1",
        medicalRecordId: "mr-1",
        veterinarianId: "vet-1",
        vaccinationId: null,
        originFindingId: null,
        photos: [],
        ...overrides,
    });

    it("walks originFindingId up to root and collects all descendants sorted chronologically", async () => {
        const root = makeRecord({
            id: "f-1",
            sizeCm: "1.5",
            status: BodyFindingStatus.ACTIVE,
            createdAt: new Date("2026-10-01T10:00:00Z"),
            originFindingId: null,
        });
        const child1 = makeRecord({
            id: "f-2",
            sizeCm: "2.0",
            status: BodyFindingStatus.FOLLOW_UP,
            createdAt: new Date("2026-11-01T10:00:00Z"),
            originFindingId: "f-1",
        });
        const child2 = makeRecord({
            id: "f-3",
            sizeCm: "2.5",
            status: BodyFindingStatus.FOLLOW_UP,
            createdAt: new Date("2026-11-29T10:00:00Z"),
            originFindingId: "f-2",
        });

        const byId: Record<string, any> = {
            "f-1": root,
            "f-2": child1,
            "f-3": child2,
        };

        const mockPrisma: any = {
            bodyFinding: {
                findUnique: jest.fn(({ where }) => Promise.resolve(byId[where.id] ?? null)),
                findMany: jest.fn(({ where }) => {
                    const parentIds: string[] = where?.originFindingId?.in ?? [];
                    return Promise.resolve(
                        Object.values(byId).filter((r) => parentIds.includes(r.originFindingId)),
                    );
                }),
            },
        };

        const service = new PrismaBodyFindingService(mockPrisma);

        // Query starting from leaf f-3: must walk up f-3 -> f-2 -> f-1 and return [f-1, f-2, f-3]
        const chain = await service.findFollowUpChain("f-3");

        expect(chain.map((f) => f.toHistoryItem())).toEqual([
            {
                id: "f-1",
                createdAt: new Date("2026-10-01T10:00:00Z"),
                sizeCm: 1.5,
                status: BodyFindingStatus.ACTIVE,
            },
            {
                id: "f-2",
                createdAt: new Date("2026-11-01T10:00:00Z"),
                sizeCm: 2.0,
                status: BodyFindingStatus.FOLLOW_UP,
            },
            {
                id: "f-3",
                createdAt: new Date("2026-11-29T10:00:00Z"),
                sizeCm: 2.5,
                status: BodyFindingStatus.FOLLOW_UP,
            },
        ]);
    });
});
