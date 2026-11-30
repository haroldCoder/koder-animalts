import { Inject, Injectable } from "@nestjs/common";
import {
    MedicalRecordIdNotFoundException,
    PetIdNotExistException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import { MedicalRecordNotExistException } from "@medical-record/domain/exceptions";
import { BodyFindingPrimitives } from "../../domain/entities";
import { BodyMapAccessDeniedException } from "../../domain/exceptions";
import { BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository } from "../../domain/ports";

@Injectable()
export class GetMedicalRecordBodyFindingsUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
    ) { }

    async execute(params: {
        medicalRecordId: string;
        userId: string;
    }): Promise<BodyFindingPrimitives[]> {
        const { medicalRecordId, userId } = params;
        if (!medicalRecordId) throw new MedicalRecordIdNotFoundException();
        if (!userId) throw new UserIdNotFoundException();

        const actor = await this.bodyFindingRepository.resolveActorContext(userId);
        if (!actor) throw new UserIdNotFoundException();

        const medicalRecord = await this.bodyFindingRepository.findMedicalRecordContextById(
            medicalRecordId,
        );
        if (!medicalRecord) throw new MedicalRecordNotExistException();

        const pet = await this.bodyFindingRepository.findPetContextById(medicalRecord.petId);
        if (!pet) throw new PetIdNotExistException();

        if (!BodyMapAccessPolicy.canReadPetBodyMap(actor, pet)) {
            throw new BodyMapAccessDeniedException();
        }

        const findings = await this.bodyFindingRepository.findByMedicalRecordId(
            medicalRecord.id,
            {
                ownerReadableOnly: BodyMapAccessPolicy.mustFilterOwnerReadable(actor),
            },
        );

        return findings.map((finding) => finding.toPrimitives());
    }
}
