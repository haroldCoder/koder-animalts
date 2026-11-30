import { Inject, Injectable } from "@nestjs/common";
import {
    MedicalRecordIdNotFoundException,
    PetIdNotExistException,
    PetIdNotFoundException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import { MedicalRecordNotExistException } from "@medical-record/domain/exceptions";
import { VaccinationNotFoundException } from "@vaccination/domain/exceptions";
import { BodyFindingEntity, BodyFindingPrimitives } from "../../domain/entities";
import {
    BodyFindingSeverity,
    BodyFindingStatus,
    BodyFindingType,
    BodyView,
} from "../../domain/enums";
import {
    BodyFindingNotFoundException,
    BodyMapAccessDeniedException,
    MedicalRecordPetMismatchException,
    OriginFindingPetMismatchException,
    VaccinationPetMismatchException,
} from "../../domain/exceptions";
import { BodyFindingClinicalPolicy, BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository } from "../../domain/ports";

export interface CreateBodyFindingInput {
    petId: string;
    userId: string;
    medicalRecordId: string;
    view: BodyView;
    x: number;
    y: number;
    zone?: string | null;
    type: BodyFindingType;
    description?: string | null;
    severity?: BodyFindingSeverity | null;
    sizeCm?: number | null;
    status?: BodyFindingStatus;
    ownerReadable?: boolean;
    vaccinationId?: string | null;
    originFindingId?: string | null;
}

@Injectable()
export class CreateBodyFindingUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
        @Inject("IIdGenerator")
        private readonly idGenerator: () => string,
    ) { }

    async execute(input: CreateBodyFindingInput): Promise<BodyFindingPrimitives> {
        if (!input.petId) throw new PetIdNotFoundException();
        if (!input.userId) throw new UserIdNotFoundException();
        if (!input.medicalRecordId) throw new MedicalRecordIdNotFoundException();

        const actor = await this.bodyFindingRepository.resolveActorContext(input.userId);
        if (!actor) throw new UserIdNotFoundException();

        const pet = await this.bodyFindingRepository.findPetContextById(input.petId);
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

        if (input.vaccinationId) {
            const vaccination = await this.bodyFindingRepository.findVaccinationContextById(
                input.vaccinationId,
            );
            if (!vaccination) throw new VaccinationNotFoundException();

            if (!BodyFindingClinicalPolicy.belongsVaccinationToPet(vaccination, pet.id)) {
                throw new VaccinationPetMismatchException();
            }
        }

        if (input.originFindingId) {
            const originFinding = await this.bodyFindingRepository.findById(
                input.originFindingId,
            );
            if (!originFinding) throw new BodyFindingNotFoundException("Origin body finding not found");

            if (!BodyFindingClinicalPolicy.belongsOriginFindingToPet(originFinding, pet.id)) {
                throw new OriginFindingPetMismatchException();
            }
        }

        const finding = BodyFindingEntity.create({
            id: this.idGenerator(),
            view: input.view,
            x: input.x,
            y: input.y,
            zone: input.zone,
            type: input.type,
            description: input.description,
            severity: input.severity,
            sizeCm: input.sizeCm,
            status: input.status ?? BodyFindingStatus.ACTIVE,
            ownerReadable: input.ownerReadable ?? true,
            petId: pet.id,
            medicalRecordId: input.medicalRecordId,
            veterinarianId: actor.veterinarianId!,
            vaccinationId: input.vaccinationId,
            originFindingId: input.originFindingId,
        });

        const savedFinding = await this.bodyFindingRepository.create(finding);

        return savedFinding.toPrimitives();
    }
}
