import {
    MedicalRecordIdNotFoundException,
    PetIdNotFoundException,
    VeterinarianIdNotFoundException,
} from "@/common/domain/exceptions";
import {
    BodyFindingSeverity,
    BodyFindingStatus,
    BodyFindingType,
    BodyView,
} from "../enums";
import { BodyFindingIdRequiredException } from "../exceptions";
import { FindingSize, NormalizedCoordinates } from "../value-objects";
import { BodyFindingPhotoEntity, BodyFindingPhotoPrimitives } from "./body-finding-photo.entity";

export interface BodyFindingPrimitives {
    id: string;
    view: BodyView;
    x: number;
    y: number;
    zone: string | null;
    type: BodyFindingType;
    description: string | null;
    severity: BodyFindingSeverity | null;
    sizeCm: number | null;
    status: BodyFindingStatus;
    ownerReadable: boolean;
    resolvedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    petId: string;
    medicalRecordId: string;
    veterinarianId: string;
    vaccinationId: string | null;
    originFindingId: string | null;
    photos: BodyFindingPhotoPrimitives[];
}

export interface BodyFindingHistoryItem {
    id: string;
    createdAt: Date;
    sizeCm: number | null;
    status: BodyFindingStatus;
}

export interface UpdateBodyFindingProps {
    x?: number;
    y?: number;
    zone?: string | null;
    type?: BodyFindingType;
    description?: string | null;
    severity?: BodyFindingSeverity | null;
    sizeCm?: number | null;
    status?: BodyFindingStatus;
    ownerReadable?: boolean;
}

export class BodyFindingEntity {
    private readonly id: string;
    private view: BodyView;
    private coordinates: NormalizedCoordinates;
    private zone: string | null;
    private type: BodyFindingType;
    private description: string | null;
    private severity: BodyFindingSeverity | null;
    private size: FindingSize;
    private status: BodyFindingStatus;
    private ownerReadable: boolean;
    private resolvedAt: Date | null;
    private readonly createdAt: Date;
    private updatedAt: Date;
    private readonly petId: string;
    private readonly medicalRecordId: string;
    private readonly veterinarianId: string;
    private readonly vaccinationId: string | null;
    private readonly originFindingId: string | null;
    private readonly photos: BodyFindingPhotoEntity[];

    private constructor(props: {
        id: string;
        view: BodyView;
        coordinates: NormalizedCoordinates;
        zone: string | null;
        type: BodyFindingType;
        description: string | null;
        severity: BodyFindingSeverity | null;
        size: FindingSize;
        status: BodyFindingStatus;
        ownerReadable: boolean;
        resolvedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
        petId: string;
        medicalRecordId: string;
        veterinarianId: string;
        vaccinationId: string | null;
        originFindingId: string | null;
        photos: BodyFindingPhotoEntity[];
    }) {
        if (!props.id) throw new BodyFindingIdRequiredException();
        if (!props.petId) throw new PetIdNotFoundException();
        if (!props.medicalRecordId) throw new MedicalRecordIdNotFoundException();
        if (!props.veterinarianId) throw new VeterinarianIdNotFoundException();

        this.id = props.id;
        this.view = props.view;
        this.coordinates = props.coordinates;
        this.zone = props.zone;
        this.type = props.type;
        this.description = props.description;
        this.severity = props.severity;
        this.size = props.size;
        this.status = props.status;
        this.ownerReadable = props.ownerReadable;
        this.resolvedAt = props.resolvedAt;
        this.createdAt = props.createdAt;
        this.updatedAt = props.updatedAt;
        this.petId = props.petId;
        this.medicalRecordId = props.medicalRecordId;
        this.veterinarianId = props.veterinarianId;
        this.vaccinationId = props.vaccinationId;
        this.originFindingId = props.originFindingId;
        this.photos = props.photos;
    }

    public static create(props: {
        id: string;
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
        resolvedAt?: Date | null;
        createdAt?: Date;
        updatedAt?: Date;
        petId: string;
        medicalRecordId: string;
        veterinarianId: string;
        vaccinationId?: string | null;
        originFindingId?: string | null;
        photos?: BodyFindingPhotoEntity[];
    }): BodyFindingEntity {
        const status = props.status ?? BodyFindingStatus.ACTIVE;
        const resolvedAt =
            status === BodyFindingStatus.RESOLVED
                ? (props.resolvedAt ?? new Date())
                : null;

        return new BodyFindingEntity({
            id: props.id,
            view: props.view,
            coordinates: NormalizedCoordinates.create(props.x, props.y),
            zone: props.zone ?? null,
            type: props.type,
            description: props.description ?? null,
            severity: props.severity ?? null,
            size: FindingSize.create(props.sizeCm),
            status,
            ownerReadable: props.ownerReadable ?? true,
            resolvedAt,
            createdAt: props.createdAt ?? new Date(),
            updatedAt: props.updatedAt ?? new Date(),
            petId: props.petId,
            medicalRecordId: props.medicalRecordId,
            veterinarianId: props.veterinarianId,
            vaccinationId: props.vaccinationId ?? null,
            originFindingId: props.originFindingId ?? null,
            photos: props.photos ?? [],
        });
    }

    public static createFollowUp(
        original: BodyFindingEntity,
        props: {
            id: string;
            medicalRecordId: string;
            veterinarianId: string;
            sizeCm?: number | null;
            description?: string | null;
            severity?: BodyFindingSeverity | null;
            status?: BodyFindingStatus;
            ownerReadable?: boolean;
        },
    ): BodyFindingEntity {
        return BodyFindingEntity.create({
            id: props.id,
            view: original.getView(),
            x: original.getX(),
            y: original.getY(),
            zone: original.getZone(),
            type: original.getType(),
            description: props.description ?? null,
            severity: props.severity !== undefined ? props.severity : original.getSeverity(),
            sizeCm: props.sizeCm ?? null,
            status: props.status ?? BodyFindingStatus.FOLLOW_UP,
            ownerReadable: props.ownerReadable ?? original.isOwnerReadable(),
            petId: original.getPetId(),
            medicalRecordId: props.medicalRecordId,
            veterinarianId: props.veterinarianId,
            vaccinationId: null,
            originFindingId: original.getId(),
        });
    }

    public update(changes: UpdateBodyFindingProps): void {
        if (changes.x !== undefined || changes.y !== undefined) {
            const nextX = changes.x !== undefined ? changes.x : this.getX();
            const nextY = changes.y !== undefined ? changes.y : this.getY();
            this.coordinates = NormalizedCoordinates.create(nextX, nextY);
        }

        if (changes.zone !== undefined) {
            this.zone = changes.zone;
        }

        if (changes.type !== undefined) {
            this.type = changes.type;
        }

        if (changes.description !== undefined) {
            this.description = changes.description;
        }

        if (changes.severity !== undefined) {
            this.severity = changes.severity;
        }

        if (changes.sizeCm !== undefined) {
            this.size = FindingSize.create(changes.sizeCm);
        }

        if (changes.ownerReadable !== undefined) {
            this.ownerReadable = changes.ownerReadable;
        }

        if (changes.status !== undefined) {
            const previousStatus = this.status;
            this.status = changes.status;

            if (this.status === BodyFindingStatus.RESOLVED) {
                if (previousStatus !== BodyFindingStatus.RESOLVED || !this.resolvedAt) {
                    this.resolvedAt = new Date();
                }
            } else {
                this.resolvedAt = null;
            }
        }

        this.updatedAt = new Date();
    }

    // Getters
    public getId(): string { return this.id; }
    public getView(): BodyView { return this.view; }
    public getX(): number { return this.coordinates.getX(); }
    public getY(): number { return this.coordinates.getY(); }
    public getZone(): string | null { return this.zone; }
    public getType(): BodyFindingType { return this.type; }
    public getDescription(): string | null { return this.description; }
    public getSeverity(): BodyFindingSeverity | null { return this.severity; }
    public getSizeCm(): number | null { return this.size.getValue(); }
    public getStatus(): BodyFindingStatus { return this.status; }
    public isOwnerReadable(): boolean { return this.ownerReadable; }
    public getResolvedAt(): Date | null { return this.resolvedAt; }
    public getCreatedAt(): Date { return this.createdAt; }
    public getUpdatedAt(): Date { return this.updatedAt; }
    public getPetId(): string { return this.petId; }
    public getMedicalRecordId(): string { return this.medicalRecordId; }
    public getVeterinarianId(): string { return this.veterinarianId; }
    public getVaccinationId(): string | null { return this.vaccinationId; }
    public getOriginFindingId(): string | null { return this.originFindingId; }
    public getPhotos(): BodyFindingPhotoEntity[] { return this.photos; }

    public toHistoryItem(): BodyFindingHistoryItem {
        return {
            id: this.id,
            createdAt: this.createdAt,
            sizeCm: this.getSizeCm(),
            status: this.status,
        };
    }

    public toPrimitives(): BodyFindingPrimitives {
        return {
            id: this.id,
            view: this.view,
            x: this.getX(),
            y: this.getY(),
            zone: this.zone,
            type: this.type,
            description: this.description,
            severity: this.severity,
            sizeCm: this.getSizeCm(),
            status: this.status,
            ownerReadable: this.ownerReadable,
            resolvedAt: this.resolvedAt,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt,
            petId: this.petId,
            medicalRecordId: this.medicalRecordId,
            veterinarianId: this.veterinarianId,
            vaccinationId: this.vaccinationId,
            originFindingId: this.originFindingId,
            photos: this.photos.map((photo) => photo.toPrimitives()),
        };
    }
}
