import { BodyFindingEntity, BodyFindingPhotoEntity } from "../entities";
import { BodyFindingStatus, BodyFindingType, BodyView } from "../enums";
import { BodyMapActorContext, PersistedBodyMapTemplate } from "../policies";

export interface PetBodyMapContext {
    id: string;
    name: string;
    species: string;
    ownerId: string;
    clinicId: string;
}

export interface MedicalRecordBodyMapContext {
    id: string;
    petId: string;
}

export interface VaccinationBodyMapContext {
    id: string;
    petId: string;
}

export interface FindBodyFindingsFilters {
    view?: BodyView;
    type?: BodyFindingType;
    status?: BodyFindingStatus;
    from?: Date;
    to?: Date;
    ownerReadableOnly?: boolean;
}

export interface IBodyFindingRepository {
    resolveActorContext(userId: string): Promise<BodyMapActorContext | null>;
    findPetContextById(petId: string): Promise<PetBodyMapContext | null>;
    findMedicalRecordContextById(medicalRecordId: string): Promise<MedicalRecordBodyMapContext | null>;
    findVaccinationContextById(vaccinationId: string): Promise<VaccinationBodyMapContext | null>;
    findTemplatesBySpecies(speciesCandidates: string[]): Promise<PersistedBodyMapTemplate[]>;

    create(finding: BodyFindingEntity): Promise<BodyFindingEntity>;
    update(finding: BodyFindingEntity): Promise<BodyFindingEntity>;
    findById(id: string): Promise<BodyFindingEntity | null>;
    findByPetId(
        petId: string,
        filters: FindBodyFindingsFilters,
    ): Promise<{ data: BodyFindingEntity[]; total: number }>;
    findByMedicalRecordId(
        medicalRecordId: string,
        options?: { ownerReadableOnly?: boolean },
    ): Promise<BodyFindingEntity[]>;
    findFollowUpChain(
        findingId: string,
        options?: { ownerReadableOnly?: boolean },
    ): Promise<BodyFindingEntity[]>;

    addPhoto(photo: BodyFindingPhotoEntity): Promise<BodyFindingPhotoEntity>;
    findPhotoById(photoId: string): Promise<BodyFindingPhotoEntity | null>;
    deletePhoto(photoId: string): Promise<void>;
}
