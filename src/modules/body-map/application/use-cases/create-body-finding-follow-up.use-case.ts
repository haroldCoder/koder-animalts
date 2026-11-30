import { Inject, Injectable } from "@nestjs/common";
import {
    MedicalRecordIdNotFoundException,
    PetIdNotExistException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import { MedicalRecordNotExistException } from "@medical-record/domain/exceptions";
import { BodyFindingEntity, BodyFindingPrimitives } from "../../domain/entities";
import { BodyFindingSeverity, BodyFindingStatus } from "../../domain/enums";
import {
    BodyFindingIdRequiredException,
    BodyFindingNotFoundException,
    BodyMapAccessDeniedException,
    MedicalRecordPetMismatchException,
} from "../../domain/exceptions";
import { BodyFindingClinicalPolicy, BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository } from "../../domain/ports";

export interface CreateBodyFindingFollowUpInput {
    originFindingId: string;
    userId: string;
    medicalRecordId: string;
    sizeCm?: number | null;
    description?: string | null;
    severity?: BodyFindingSeverity | null;
    status?: BodyFindingStatus;
    ownerReadable?: boolean;
}

@Injectable()
export class CreateBodyFindingFollowUpUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
        @Inject("IIdGenerator")
        private readonly idGenerator: () => string,
    ) { }

    async execute(input: CreateBodyFindingFollowUpInput): Promise<BodyFindingPrimitives> {
        if (!input.originFindingId) throw new BodyFindingIdRequiredException();
        if (!input.userId) throw new UserIdNotFoundException();
        if (!input.medicalRecordId) throw new MedicalRecordIdNotFoundException();

        const actor = await this.bodyFindingRepository.resolveActorContext(input.userId);
        if (!actor) throw new UserIdNotFoundException();

        const original = await this.bodyFindingRepository.findById(input.originFindingId);
        if (!original) throw new BodyFindingNotFoundException();

        const pet = await this.bodyFindingRepository.findPetContextById(original.getPetId());
        if (!pet) throw new PetIdNotExistException();

        if (!BodyMapAccessPolicy.canMutatePetBodyFindings(actor, pet)) {
            throw new BodyMapAccessDeniedException();
        }

        const medicalRecord = await this.bodyFindingRepository.findMedicalRecordContextById(
            input.medicalRecordId,
        );
        if (!medicalRecord) throw new MedicalRecordNotExistException();

        if (!BodyFindingClinicalPolicy.belongsMedicalRecordToPet(medicalRecord, pet.id)) {
            throw new MedicalRecordPetMismatchException();
        }

        const followUp = BodyFindingEntity.createFollowUp(original, {
            id: this.idGenerator(),
            medicalRecordId: input.medicalRecordId,
            veterinarianId: actor.veterinarianId!,
            sizeCm: input.sizeCm,
            description: input.description,
            severity: input.severity,
            status: input.status ?? BodyFindingStatus.FOLLOW_UP,
            ownerReadable: input.ownerReadable,
        });

        const saved = await this.bodyFindingRepository.create(followUp);

        return saved.toPrimitives();
    }
}
