import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/common/infrastructure/db";
import { UserRole } from "@user/domain/enums";
import {
    BodyFindingEntity,
    BodyFindingPhotoEntity,
} from "../../domain/entities";
import {
    BodyFindingSeverity,
    BodyFindingStatus,
    BodyFindingType,
    BodyView,
} from "../../domain/enums";
import { BodyMapActorContext, PersistedBodyMapTemplate } from "../../domain/policies";
import {
    FindBodyFindingsFilters,
    IBodyFindingRepository,
    MedicalRecordBodyMapContext,
    PetBodyMapContext,
    VaccinationBodyMapContext,
} from "../../domain/ports";

@Injectable()
export class PrismaBodyFindingService implements IBodyFindingRepository {
    constructor(private readonly prisma: PrismaService) { }

    private mapPhotoToDomain(photo: any): BodyFindingPhotoEntity {
        return BodyFindingPhotoEntity.create({
            id: photo.id,
            url: photo.url,
            fileKey: photo.fileKey,
            findingId: photo.findingId,
            createdAt: photo.createdAt,
        });
    }

    private mapToDomain(record: any): BodyFindingEntity {
        return BodyFindingEntity.create({
            id: record.id,
            view: record.view as BodyView,
            x: Number(record.x),
            y: Number(record.y),
            zone: record.zone,
            type: record.type as BodyFindingType,
            description: record.description,
            severity: (record.severity as BodyFindingSeverity) ?? null,
            sizeCm:
                record.sizeCm !== null && record.sizeCm !== undefined
                    ? Number(record.sizeCm)
                    : null,
            status: record.status as BodyFindingStatus,
            ownerReadable: record.ownerReadable,
            resolvedAt: record.resolvedAt,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
            petId: record.petId,
            medicalRecordId: record.medicalRecordId,
            veterinarianId: record.veterinarianId,
            vaccinationId: record.vaccinationId,
            originFindingId: record.originFindingId,
            photos: (record.photos ?? []).map((p: any) => this.mapPhotoToDomain(p)),
        });
    }

    async resolveActorContext(userId: string): Promise<BodyMapActorContext | null> {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: {
                veterinarian: true,
                owner: true,
            },
        });

        if (!user) return null;

        if (user.veterinarian) {
            return {
                userId: user.id,
                role: UserRole.VETERINARIAN,
                veterinarianId: user.veterinarian.id,
                clinicId: user.veterinarian.clinicId,
                ownerId: user.owner?.id ?? null,
            };
        }

        if (user.owner) {
            return {
                userId: user.id,
                role: UserRole.OWNER,
                ownerId: user.owner.id,
                veterinarianId: null,
                clinicId: null,
            };
        }

        return {
            userId: user.id,
            role: UserRole.UNKNOWN,
            veterinarianId: null,
            clinicId: null,
            ownerId: null,
        };
    }

    async findPetContextById(petId: string): Promise<PetBodyMapContext | null> {
        const pet = await this.prisma.pet.findUnique({
            where: { id: petId },
            select: {
                id: true,
                name: true,
                species: true,
                ownerId: true,
                clinicId: true,
            },
        });

        if (!pet) return null;
        return pet;
    }

    async findMedicalRecordContextById(
        medicalRecordId: string,
    ): Promise<MedicalRecordBodyMapContext | null> {
        const record = await this.prisma.medicalRecord.findUnique({
            where: { id: medicalRecordId },
            select: {
                id: true,
                petId: true,
            },
        });

        if (!record) return null;
        return record;
    }

    async findVaccinationContextById(
        vaccinationId: string,
    ): Promise<VaccinationBodyMapContext | null> {
        const vaccination = await this.prisma.vaccination.findUnique({
            where: { id: vaccinationId },
            select: {
                id: true,
                medicalRecord: {
                    select: {
                        petId: true,
                    },
                },
            },
        });

        if (!vaccination) return null;
        return {
            id: vaccination.id,
            petId: vaccination.medicalRecord.petId,
        };
    }

    async findTemplatesBySpecies(
        speciesCandidates: string[],
    ): Promise<PersistedBodyMapTemplate[]> {
        if (!speciesCandidates.length) return [];

        const templates = await this.prisma.bodyMapTemplate.findMany({
            where: {
                OR: speciesCandidates.map((species) => ({
                    species: { equals: species, mode: "insensitive" },
                })),
            },
            select: {
                id: true,
                species: true,
                view: true,
                svgUrl: true,
            },
        });

        return templates;
    }

    async create(finding: BodyFindingEntity): Promise<BodyFindingEntity> {
        const created = await this.prisma.bodyFinding.create({
            data: {
                id: finding.getId(),
                view: finding.getView(),
                x: finding.getX(),
                y: finding.getY(),
                zone: finding.getZone(),
                type: finding.getType(),
                description: finding.getDescription(),
                severity: finding.getSeverity(),
                sizeCm: finding.getSizeCm(),
                status: finding.getStatus(),
                ownerReadable: finding.isOwnerReadable(),
                resolvedAt: finding.getResolvedAt(),
                petId: finding.getPetId(),
                medicalRecordId: finding.getMedicalRecordId(),
                veterinarianId: finding.getVeterinarianId(),
                vaccinationId: finding.getVaccinationId(),
                originFindingId: finding.getOriginFindingId(),
            },
            include: {
                photos: {
                    orderBy: { createdAt: "asc" },
                },
            },
        });

        return this.mapToDomain(created);
    }

    async update(finding: BodyFindingEntity): Promise<BodyFindingEntity> {
        const updated = await this.prisma.bodyFinding.update({
            where: { id: finding.getId() },
            data: {
                x: finding.getX(),
                y: finding.getY(),
                zone: finding.getZone(),
                type: finding.getType(),
                description: finding.getDescription(),
                severity: finding.getSeverity(),
                sizeCm: finding.getSizeCm(),
                status: finding.getStatus(),
                ownerReadable: finding.isOwnerReadable(),
                resolvedAt: finding.getResolvedAt(),
            },
            include: {
                photos: {
                    orderBy: { createdAt: "asc" },
                },
            },
        });

        return this.mapToDomain(updated);
    }

    async findById(id: string): Promise<BodyFindingEntity | null> {
        const record = await this.prisma.bodyFinding.findUnique({
            where: { id },
            include: {
                photos: {
                    orderBy: { createdAt: "asc" },
                },
            },
        });

        if (!record) return null;
        return this.mapToDomain(record);
    }

    async findByPetId(
        petId: string,
        filters: FindBodyFindingsFilters,
    ): Promise<{ data: BodyFindingEntity[]; total: number }> {
        const where: any = {
            petId,
            ...(filters.view ? { view: filters.view } : {}),
            ...(filters.type ? { type: filters.type } : {}),
            ...(filters.status ? { status: filters.status } : {}),
            ...(filters.ownerReadableOnly ? { ownerReadable: true } : {}),
            ...(filters.from || filters.to
                ? {
                    createdAt: {
                        ...(filters.from ? { gte: filters.from } : {}),
                        ...(filters.to ? { lte: filters.to } : {}),
                    },
                }
                : {}),
        };

        const [records, total] = await Promise.all([
            this.prisma.bodyFinding.findMany({
                where,
                include: {
                    photos: {
                        orderBy: { createdAt: "asc" },
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
            }),
            this.prisma.bodyFinding.count({ where }),
        ]);

        return {
            data: records.map((r) => this.mapToDomain(r)),
            total,
        };
    }

    async findByMedicalRecordId(
        medicalRecordId: string,
        options?: { ownerReadableOnly?: boolean },
    ): Promise<BodyFindingEntity[]> {
        const records = await this.prisma.bodyFinding.findMany({
            where: {
                medicalRecordId,
                ...(options?.ownerReadableOnly ? { ownerReadable: true } : {}),
            },
            include: {
                photos: {
                    orderBy: { createdAt: "asc" },
                },
            },
            orderBy: {
                createdAt: "asc",
            },
        });

        return records.map((r) => this.mapToDomain(r));
    }

    async findFollowUpChain(
        findingId: string,
        options?: { ownerReadableOnly?: boolean },
    ): Promise<BodyFindingEntity[]> {
        let rootId = findingId;
        const visitedUp = new Set<string>();

        while (true) {
            if (visitedUp.has(rootId)) break;
            visitedUp.add(rootId);

            const node = await this.prisma.bodyFinding.findUnique({
                where: { id: rootId },
                select: { id: true, originFindingId: true },
            });

            if (!node) return [];
            if (!node.originFindingId || visitedUp.has(node.originFindingId)) {
                rootId = node.id;
                break;
            }
            rootId = node.originFindingId;
        }

        const rootRecord = await this.prisma.bodyFinding.findUnique({
            where: { id: rootId },
            include: {
                photos: {
                    orderBy: { createdAt: "asc" },
                },
            },
        });

        if (!rootRecord) return [];

        const allRecords: any[] = [rootRecord];
        const visitedDown = new Set<string>([rootRecord.id]);
        let frontier: string[] = [rootRecord.id];

        while (frontier.length > 0) {
            const children = await this.prisma.bodyFinding.findMany({
                where: {
                    originFindingId: { in: frontier },
                },
                include: {
                    photos: {
                        orderBy: { createdAt: "asc" },
                    },
                },
            });

            const nextFrontier: string[] = [];
            for (const child of children) {
                if (!visitedDown.has(child.id)) {
                    visitedDown.add(child.id);
                    allRecords.push(child);
                    nextFrontier.push(child.id);
                }
            }
            frontier = nextFrontier;
        }

        const visibleRecords = options?.ownerReadableOnly
            ? allRecords.filter((r) => r.ownerReadable)
            : allRecords;

        visibleRecords.sort(
            (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );

        return visibleRecords.map((r) => this.mapToDomain(r));
    }

    async addPhoto(photo: BodyFindingPhotoEntity): Promise<BodyFindingPhotoEntity> {
        const created = await this.prisma.bodyFindingPhoto.create({
            data: {
                id: photo.getId(),
                url: photo.getUrl(),
                fileKey: photo.getFileKey(),
                findingId: photo.getFindingId(),
            },
        });

        return this.mapPhotoToDomain(created);
    }

    async findPhotoById(photoId: string): Promise<BodyFindingPhotoEntity | null> {
        const photo = await this.prisma.bodyFindingPhoto.findUnique({
            where: { id: photoId },
        });

        if (!photo) return null;
        return this.mapPhotoToDomain(photo);
    }

    async deletePhoto(photoId: string): Promise<void> {
        await this.prisma.bodyFindingPhoto.delete({
            where: { id: photoId },
        });
    }
}
