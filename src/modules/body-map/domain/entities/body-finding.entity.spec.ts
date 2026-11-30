import { BodyFindingEntity } from "./body-finding.entity";
import {
    BodyFindingSeverity,
    BodyFindingStatus,
    BodyFindingType,
    BodyView,
} from "../enums";
import {
    InvalidBodyCoordinatesException,
    InvalidFindingSizeException,
} from "../exceptions";

describe("BodyFindingEntity & Value Objects", () => {
    const baseProps = {
        id: "finding-1",
        view: BodyView.DORSAL,
        x: 0.55,
        y: 0.3,
        zone: "lomo",
        type: BodyFindingType.WOUND,
        description: "Laceración de 3 cm",
        severity: BodyFindingSeverity.MILD,
        sizeCm: 3,
        petId: "pet-1",
        medicalRecordId: "mr-1",
        veterinarianId: "vet-1",
    };

    it("creates a valid finding with boundary and decimal coordinates", () => {
        const finding = BodyFindingEntity.create(baseProps);
        const primitives = finding.toPrimitives();

        expect(primitives.x).toBe(0.55);
        expect(primitives.y).toBe(0.3);
        expect(primitives.status).toBe(BodyFindingStatus.ACTIVE);
        expect(primitives.ownerReadable).toBe(true);
        expect(primitives.resolvedAt).toBeNull();
        expect(primitives.sizeCm).toBe(3);

        const zeroOne = BodyFindingEntity.create({ ...baseProps, x: 0, y: 1 });
        expect(zeroOne.getX()).toBe(0);
        expect(zeroOne.getY()).toBe(1);
    });

    it("throws InvalidBodyCoordinatesException when x or y is outside [0, 1]", () => {
        expect(() => BodyFindingEntity.create({ ...baseProps, x: -0.01 })).toThrow(
            InvalidBodyCoordinatesException,
        );
        expect(() => BodyFindingEntity.create({ ...baseProps, y: 1.01 })).toThrow(
            InvalidBodyCoordinatesException,
        );
        expect(() => BodyFindingEntity.create({ ...baseProps, x: Number.NaN })).toThrow(
            InvalidBodyCoordinatesException,
        );
    });

    it("throws InvalidFindingSizeException when sizeCm is <= 0", () => {
        expect(() => BodyFindingEntity.create({ ...baseProps, sizeCm: 0 })).toThrow(
            InvalidFindingSizeException,
        );
        expect(() => BodyFindingEntity.create({ ...baseProps, sizeCm: -2.5 })).toThrow(
            InvalidFindingSizeException,
        );
    });

    it("copies view, x, y, zone, type and sets originFindingId when creating a follow-up", () => {
        const original = BodyFindingEntity.create({
            ...baseProps,
            type: BodyFindingType.MASS,
            sizeCm: 1.5,
            ownerReadable: false,
        });

        const followUp = BodyFindingEntity.createFollowUp(original, {
            id: "finding-2",
            medicalRecordId: "mr-2",
            veterinarianId: "vet-2",
            sizeCm: 2.8,
            description: "Creció 3 mm",
        });

        expect(followUp.getView()).toBe(original.getView());
        expect(followUp.getX()).toBe(original.getX());
        expect(followUp.getY()).toBe(original.getY());
        expect(followUp.getZone()).toBe(original.getZone());
        expect(followUp.getType()).toBe(BodyFindingType.MASS);
        expect(followUp.getOriginFindingId()).toBe(original.getId());
        expect(followUp.getStatus()).toBe(BodyFindingStatus.FOLLOW_UP);
        expect(followUp.isOwnerReadable()).toBe(false);
        expect(followUp.getSizeCm()).toBe(2.8);
    });

    it("automatically populates resolvedAt when status transitions to RESOLVED and clears it if reopened", () => {
        const finding = BodyFindingEntity.create(baseProps);
        expect(finding.getResolvedAt()).toBeNull();

        finding.update({ status: BodyFindingStatus.RESOLVED });
        expect(finding.getStatus()).toBe(BodyFindingStatus.RESOLVED);
        expect(finding.getResolvedAt()).toBeInstanceOf(Date);

        finding.update({ status: BodyFindingStatus.ACTIVE });
        expect(finding.getResolvedAt()).toBeNull();
    });
});
