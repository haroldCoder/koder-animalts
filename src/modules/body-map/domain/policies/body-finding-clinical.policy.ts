import { BodyFindingEntity } from "../entities";

export class BodyFindingClinicalPolicy {
    /**
     * Validates that the medicalRecord belongs to the target pet.
     */
    static belongsMedicalRecordToPet(
        medicalRecord: { id: string; petId: string },
        petId: string,
    ): boolean {
        return medicalRecord.petId === petId;
    }

    /**
     * Validates that an optional vaccination belongs to the target pet.
     */
    static belongsVaccinationToPet(
        vaccination: { id: string; petId: string },
        petId: string,
    ): boolean {
        return vaccination.petId === petId;
    }

    /**
     * Validates that an optional origin finding belongs to the target pet.
     */
    static belongsOriginFindingToPet(
        originFinding: BodyFindingEntity,
        petId: string,
    ): boolean {
        return originFinding.getPetId() === petId;
    }
}
