import { UserRole } from "@user/domain/enums";
import { BodyFindingEntity } from "../entities";
import {
    BodyFindingType,
    BodyTemplateView,
    BodyView,
} from "../enums";
import {
    BodyFindingClinicalPolicy,
    BodyMapAccessPolicy,
    BodyMapTemplatePolicy,
} from "./index";

describe("BodyMap Domain Policies", () => {
    const pet = { id: "pet-1", ownerId: "owner-1", clinicId: "clinic-1" };

    describe("BodyMapAccessPolicy", () => {
        it("allows a veterinarian of the same clinic to read and mutate", () => {
            const vet = {
                userId: "u-vet",
                role: UserRole.VETERINARIAN,
                veterinarianId: "vet-1",
                clinicId: "clinic-1",
            };

            expect(BodyMapAccessPolicy.canReadPetBodyMap(vet, pet)).toBe(true);
            expect(BodyMapAccessPolicy.canMutatePetBodyFindings(vet, pet)).toBe(true);
            expect(BodyMapAccessPolicy.mustFilterOwnerReadable(vet)).toBe(false);
        });

        it("denies a veterinarian from a different clinic", () => {
            const otherVet = {
                userId: "u-vet-2",
                role: UserRole.VETERINARIAN,
                veterinarianId: "vet-2",
                clinicId: "clinic-other",
            };

            expect(BodyMapAccessPolicy.canReadPetBodyMap(otherVet, pet)).toBe(false);
            expect(BodyMapAccessPolicy.canMutatePetBodyFindings(otherVet, pet)).toBe(false);
        });

        it("allows the pet owner read-only access with ownerReadable filtering, never mutation", () => {
            const owner = {
                userId: "u-owner",
                role: UserRole.OWNER,
                ownerId: "owner-1",
            };

            expect(BodyMapAccessPolicy.canReadPetBodyMap(owner, pet)).toBe(true);
            expect(BodyMapAccessPolicy.canMutatePetBodyFindings(owner, pet)).toBe(false);
            expect(BodyMapAccessPolicy.mustFilterOwnerReadable(owner)).toBe(true);

            const privateFinding = BodyFindingEntity.create({
                id: "f-1",
                view: BodyView.DORSAL,
                x: 0.5,
                y: 0.5,
                type: BodyFindingType.MASS,
                ownerReadable: false,
                petId: "pet-1",
                medicalRecordId: "mr-1",
                veterinarianId: "vet-1",
            });

            expect(BodyMapAccessPolicy.canReadFinding(owner, pet, privateFinding)).toBe(false);
        });

        it("denies an owner who does not own the pet", () => {
            const otherOwner = {
                userId: "u-owner-2",
                role: UserRole.OWNER,
                ownerId: "owner-other",
            };

            expect(BodyMapAccessPolicy.canReadPetBodyMap(otherOwner, pet)).toBe(false);
            expect(BodyMapAccessPolicy.canMutatePetBodyFindings(otherOwner, pet)).toBe(false);
        });
    });

    describe("BodyFindingClinicalPolicy", () => {
        it("verifies medical record, vaccination, and origin finding belong to the same pet", () => {
            expect(
                BodyFindingClinicalPolicy.belongsMedicalRecordToPet({ id: "mr-1", petId: "pet-1" }, "pet-1"),
            ).toBe(true);
            expect(
                BodyFindingClinicalPolicy.belongsMedicalRecordToPet({ id: "mr-1", petId: "pet-2" }, "pet-1"),
            ).toBe(false);
            expect(
                BodyFindingClinicalPolicy.belongsVaccinationToPet({ id: "vac-1", petId: "pet-1" }, "pet-1"),
            ).toBe(true);
        });
    });

    describe("BodyMapTemplatePolicy", () => {
        it("returns LATERAL with mirrored: false for LATERAL_RIGHT and mirrored: true for LATERAL_LEFT fallback", () => {
            const right = BodyMapTemplatePolicy.buildTemplate("DOG", BodyView.LATERAL_RIGHT);
            expect(right.toPrimitives()).toEqual({
                id: null,
                view: BodyTemplateView.LATERAL,
                mirrored: false,
                svgUrl: "/body-map/perro_lateral.svg",
            });

            const left = BodyMapTemplatePolicy.buildTemplate("DOG", BodyView.LATERAL_LEFT);
            expect(left.toPrimitives()).toEqual({
                id: null,
                view: BodyTemplateView.LATERAL,
                mirrored: true,
                svgUrl: "/body-map/perro_lateral.svg",
            });

            const dorsalCat = BodyMapTemplatePolicy.buildTemplate("Gato", BodyView.DORSAL);
            expect(dorsalCat.toPrimitives()).toEqual({
                id: null,
                view: BodyTemplateView.DORSAL,
                mirrored: false,
                svgUrl: "/body-map/gato_dorsal.svg",
            });
        });

        it("maps hyphenated DB rows (LATERAL-RIGHT, LATERAL-LEFT, DORSAL) into all 3 nested templates", () => {
            const templates = BodyMapTemplatePolicy.buildTemplatesForSpecies("DOG", [
                {
                    id: "5db14a07-1520-41ff-b5d5-2a2e9addf100",
                    species: "DOG",
                    view: "DORSAL",
                    svgUrl: "https://supabase.co/storage/v1/object/public/dog-dorsal.svg",
                },
                {
                    id: "982f8737-6d9d-47df-993a-4401a8102000",
                    species: "DOG",
                    view: "LATERAL-RIGHT",
                    svgUrl: "https://supabase.co/storage/v1/object/public/dog-lateral-right.svg",
                },
                {
                    id: "a2076e01-0f70-42da-8cdb-c73f5eed2000",
                    species: "DOG",
                    view: "LATERAL-LEFT",
                    svgUrl: "https://supabase.co/storage/v1/object/public/dog-lateral-left.svg",
                },
            ]);

            expect(templates[BodyView.LATERAL_RIGHT].toPrimitives()).toEqual({
                id: "982f8737-6d9d-47df-993a-4401a8102000",
                view: BodyTemplateView.LATERAL,
                mirrored: false,
                svgUrl: "https://supabase.co/storage/v1/object/public/dog-lateral-right.svg",
            });
            expect(templates[BodyView.LATERAL_LEFT].toPrimitives()).toEqual({
                id: "a2076e01-0f70-42da-8cdb-c73f5eed2000",
                view: BodyTemplateView.LATERAL,
                mirrored: false,
                svgUrl: "https://supabase.co/storage/v1/object/public/dog-lateral-left.svg",
            });
            expect(templates[BodyView.DORSAL].toPrimitives()).toEqual({
                id: "5db14a07-1520-41ff-b5d5-2a2e9addf100",
                view: BodyTemplateView.DORSAL,
                mirrored: false,
                svgUrl: "https://supabase.co/storage/v1/object/public/dog-dorsal.svg",
            });
        });
    });
});
