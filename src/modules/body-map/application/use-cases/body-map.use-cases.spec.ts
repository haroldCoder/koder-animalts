import { UserRole } from "@user/domain/enums";
import { BodyFindingEntity, BodyFindingPhotoEntity } from "../../domain/entities";
import {
    BodyFindingSeverity,
    BodyFindingStatus,
    BodyFindingType,
    BodyView,
} from "../../domain/enums";
import {
    BodyFindingPhotoNotFoundException,
    BodyMapAccessDeniedException,
    InvalidBodyCoordinatesException,
    InvalidDateRangeException,
    InvalidPhotoTypeException,
    MedicalRecordPetMismatchException,
} from "../../domain/exceptions";
import { IBodyFindingRepository, IBodyFindingStoragePort } from "../../domain/ports";
import {
    CreateBodyFindingFollowUpUseCase,
    CreateBodyFindingUseCase,
    DeleteBodyFindingPhotoUseCase,
    GetBodyFindingDetailUseCase,
    GetMedicalRecordBodyFindingsUseCase,
    GetPetBodyMapUseCase,
    ListPetBodyFindingsUseCase,
    UpdateBodyFindingUseCase,
    UploadBodyFindingPhotoUseCase,
} from "./index";

describe("BodyMap Application Use Cases", () => {
    let repo: jest.Mocked<IBodyFindingRepository>;
    let storage: jest.Mocked<IBodyFindingStoragePort>;
    const idGenerator = jest.fn(() => "generated-uuid");

    const vetActor = {
        userId: "user-vet",
        role: UserRole.VETERINARIAN,
        veterinarianId: "vet-1",
        clinicId: "clinic-1",
    };

    const ownerActor = {
        userId: "user-owner",
        role: UserRole.OWNER,
        ownerId: "owner-1",
    };

    const petContext = {
        id: "pet-1",
        name: "Max",
        species: "DOG",
        ownerId: "owner-1",
        clinicId: "clinic-1",
    };

    const sampleFinding = () =>
        BodyFindingEntity.create({
            id: "finding-1",
            view: BodyView.LATERAL_LEFT,
            x: 0.55,
            y: 0.3,
            zone: "lomo",
            type: BodyFindingType.MASS,
            description: "Masa subcutánea",
            severity: BodyFindingSeverity.MILD,
            sizeCm: 1.5,
            status: BodyFindingStatus.ACTIVE,
            ownerReadable: true,
            petId: "pet-1",
            medicalRecordId: "mr-1",
            veterinarianId: "vet-1",
        });

    beforeEach(() => {
        jest.clearAllMocks();
        repo = {
            resolveActorContext: jest.fn(),
            findPetContextById: jest.fn(),
            findMedicalRecordContextById: jest.fn(),
            findVaccinationContextById: jest.fn(),
            findTemplatesBySpecies: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            findById: jest.fn(),
            findByPetId: jest.fn(),
            findByMedicalRecordId: jest.fn(),
            findFollowUpChain: jest.fn(),
            addPhoto: jest.fn(),
            findPhotoById: jest.fn(),
            deletePhoto: jest.fn(),
        };
        storage = {
            uploadPhoto: jest.fn(),
            deletePhoto: jest.fn(),
        };
    });

    it("1. GetPetBodyMapUseCase returns pure map result with all species templates and filters ownerReadable for Owner", async () => {
        const useCase = new GetPetBodyMapUseCase(repo);
        repo.resolveActorContext.mockResolvedValue(ownerActor);
        repo.findPetContextById.mockResolvedValue(petContext);
        repo.findTemplatesBySpecies.mockResolvedValue([
            {
                id: "tpl-right",
                species: "DOG",
                view: "LATERAL-RIGHT",
                svgUrl: "https://supabase.co/dog-right.svg",
            },
            {
                id: "tpl-left",
                species: "DOG",
                view: "LATERAL-LEFT",
                svgUrl: "https://supabase.co/dog-left.svg",
            },
            {
                id: "tpl-dorsal",
                species: "DOG",
                view: "DORSAL",
                svgUrl: "https://supabase.co/dog-dorsal.svg",
            },
        ]);
        repo.findByPetId.mockResolvedValue({ data: [sampleFinding()], total: 1 });

        const res = await useCase.execute({
            petId: "pet-1",
            userId: "user-owner",
            view: BodyView.LATERAL_LEFT,
            status: BodyFindingStatus.ACTIVE,
        });

        expect(res.pet).toEqual({ id: "pet-1", name: "Max", species: "DOG" });
        expect(res.template).toEqual({
            id: "tpl-left",
            view: "LATERAL",
            mirrored: false,
            svgUrl: "https://supabase.co/dog-left.svg",
        });
        expect(res.templates).toEqual({
            LATERAL_RIGHT: {
                id: "tpl-right",
                view: "LATERAL",
                mirrored: false,
                svgUrl: "https://supabase.co/dog-right.svg",
            },
            LATERAL_LEFT: {
                id: "tpl-left",
                view: "LATERAL",
                mirrored: false,
                svgUrl: "https://supabase.co/dog-left.svg",
            },
            DORSAL: {
                id: "tpl-dorsal",
                view: "DORSAL",
                mirrored: false,
                svgUrl: "https://supabase.co/dog-dorsal.svg",
            },
        });
        expect(repo.findByPetId).toHaveBeenCalledWith("pet-1", {
            view: BodyView.LATERAL_LEFT,
            status: BodyFindingStatus.ACTIVE,
            ownerReadableOnly: true,
        });
    });

    it("2. CreateBodyFindingUseCase uses veterinarianId from session and validates coordinates + medicalRecord ownership", async () => {
        const useCase = new CreateBodyFindingUseCase(repo, idGenerator);
        repo.resolveActorContext.mockResolvedValue(vetActor);
        repo.findPetContextById.mockResolvedValue(petContext);
        repo.findMedicalRecordContextById.mockResolvedValue({ id: "mr-1", petId: "pet-1" });
        repo.create.mockImplementation(async (f) => f);

        const created = await useCase.execute({
            petId: "pet-1",
            userId: "user-vet",
            medicalRecordId: "mr-1",
            view: BodyView.DORSAL,
            x: 0.55,
            y: 0.3,
            zone: "lomo",
            type: BodyFindingType.WOUND,
            description: "Laceración de 3 cm",
            severity: BodyFindingSeverity.MILD,
            sizeCm: 3,
        });

        expect(created.veterinarianId).toBe("vet-1");
        expect(created.id).toBe("generated-uuid");

        repo.findMedicalRecordContextById.mockResolvedValueOnce({ id: "mr-other", petId: "pet-99" });
        await expect(
            useCase.execute({
                petId: "pet-1",
                userId: "user-vet",
                medicalRecordId: "mr-other",
                view: BodyView.DORSAL,
                x: 0.5,
                y: 0.5,
                type: BodyFindingType.WOUND,
            }),
        ).rejects.toThrow(MedicalRecordPetMismatchException);

        await expect(
            useCase.execute({
                petId: "pet-1",
                userId: "user-vet",
                medicalRecordId: "mr-1",
                view: BodyView.DORSAL,
                x: 1.5,
                y: 0.5,
                type: BodyFindingType.WOUND,
            }),
        ).rejects.toThrow(InvalidBodyCoordinatesException);

        repo.resolveActorContext.mockResolvedValueOnce(ownerActor);
        await expect(
            useCase.execute({
                petId: "pet-1",
                userId: "user-owner",
                medicalRecordId: "mr-1",
                view: BodyView.DORSAL,
                x: 0.5,
                y: 0.5,
                type: BodyFindingType.WOUND,
            }),
        ).rejects.toThrow(BodyMapAccessDeniedException);
    });

    it("3. ListPetBodyFindingsUseCase returns { data, total } and rejects invalid date range", async () => {
        const useCase = new ListPetBodyFindingsUseCase(repo);
        repo.resolveActorContext.mockResolvedValue(vetActor);
        repo.findPetContextById.mockResolvedValue(petContext);
        repo.findByPetId.mockResolvedValue({ data: [sampleFinding()], total: 12 });

        const res = await useCase.execute({
            petId: "pet-1",
            userId: "user-vet",
            from: new Date("2026-10-01"),
            to: new Date("2026-11-29"),
        });

        expect(res.total).toBe(12);
        expect(res.data).toHaveLength(1);

        await expect(
            useCase.execute({
                petId: "pet-1",
                userId: "user-vet",
                from: new Date("2026-12-01"),
                to: new Date("2026-10-01"),
            }),
        ).rejects.toThrow(InvalidDateRangeException);
    });

    it("4. GetBodyFindingDetailUseCase returns finding and growth history", async () => {
        const useCase = new GetBodyFindingDetailUseCase(repo);
        const f1 = sampleFinding();
        const f2 = BodyFindingEntity.createFollowUp(f1, {
            id: "finding-2",
            medicalRecordId: "mr-2",
            veterinarianId: "vet-1",
            sizeCm: 2.0,
        });

        repo.resolveActorContext.mockResolvedValue(vetActor);
        repo.findById.mockResolvedValue(f2);
        repo.findPetContextById.mockResolvedValue(petContext);
        repo.findFollowUpChain.mockResolvedValue([f1, f2]);

        const res = await useCase.execute({ findingId: "finding-2", userId: "user-vet" });

        expect(res.finding.id).toBe("finding-2");
        expect(res.history).toEqual([
            expect.objectContaining({ id: "finding-1", sizeCm: 1.5, status: BodyFindingStatus.ACTIVE }),
            expect.objectContaining({ id: "finding-2", sizeCm: 2.0, status: BodyFindingStatus.FOLLOW_UP }),
        ]);
    });

    it("5. UpdateBodyFindingUseCase sets resolvedAt automatically when status becomes RESOLVED", async () => {
        const useCase = new UpdateBodyFindingUseCase(repo);
        const finding = sampleFinding();
        repo.resolveActorContext.mockResolvedValue(vetActor);
        repo.findById.mockResolvedValue(finding);
        repo.findPetContextById.mockResolvedValue(petContext);
        repo.update.mockImplementation(async (f) => f);

        const updated = await useCase.execute({
            findingId: "finding-1",
            userId: "user-vet",
            changes: { status: BodyFindingStatus.RESOLVED },
        });

        expect(updated.status).toBe(BodyFindingStatus.RESOLVED);
        expect(updated.resolvedAt).toBeInstanceOf(Date);
    });

    it("6. CreateBodyFindingFollowUpUseCase copies coordinates/view/zone/type and links originFindingId", async () => {
        const useCase = new CreateBodyFindingFollowUpUseCase(repo, idGenerator);
        const original = sampleFinding();
        repo.resolveActorContext.mockResolvedValue(vetActor);
        repo.findById.mockResolvedValue(original);
        repo.findPetContextById.mockResolvedValue(petContext);
        repo.findMedicalRecordContextById.mockResolvedValue({ id: "mr-2", petId: "pet-1" });
        repo.create.mockImplementation(async (f) => f);

        const created = await useCase.execute({
            originFindingId: "finding-1",
            userId: "user-vet",
            medicalRecordId: "mr-2",
            sizeCm: 2.8,
            description: "Creció 3 mm",
            status: BodyFindingStatus.FOLLOW_UP,
        });

        expect(created.originFindingId).toBe("finding-1");
        expect(created.view).toBe(original.getView());
        expect(created.x).toBe(original.getX());
        expect(created.y).toBe(original.getY());
        expect(created.zone).toBe(original.getZone());
        expect(created.type).toBe(original.getType());
        expect(created.sizeCm).toBe(2.8);
    });

    it("7. UploadBodyFindingPhotoUseCase and DeleteBodyFindingPhotoUseCase manage Supabase photos", async () => {
        const uploadUC = new UploadBodyFindingPhotoUseCase(repo, storage, idGenerator);
        const deleteUC = new DeleteBodyFindingPhotoUseCase(repo, storage);

        repo.resolveActorContext.mockResolvedValue(vetActor);
        repo.findById.mockResolvedValue(sampleFinding());
        repo.findPetContextById.mockResolvedValue(petContext);
        storage.uploadPhoto.mockResolvedValue({
            url: "https://supabase.co/storage/v1/object/public/photo.jpg",
            fileKey: "body-findings/finding-1/photo.jpg",
        });
        repo.addPhoto.mockImplementation(async (p) => p);

        const mockFile = {
            originalname: "photo.jpg",
            mimetype: "image/jpeg",
            size: 1024,
            buffer: Buffer.from("img"),
        } as Express.Multer.File;

        const uploaded = await uploadUC.execute({
            findingId: "finding-1",
            userId: "user-vet",
            file: mockFile,
        });

        expect(uploaded).toEqual({
            id: "generated-uuid",
            url: "https://supabase.co/storage/v1/object/public/photo.jpg",
        });

        await expect(
            uploadUC.execute({
                findingId: "finding-1",
                userId: "user-vet",
                file: { ...mockFile, mimetype: "application/pdf" },
            }),
        ).rejects.toThrow(InvalidPhotoTypeException);

        repo.findPhotoById.mockResolvedValue(
            BodyFindingPhotoEntity.create({
                id: "photo-1",
                url: "https://supabase.co/photo.jpg",
                fileKey: "body-findings/finding-1/photo.jpg",
                findingId: "finding-1",
            }),
        );

        await expect(
            deleteUC.execute({
                findingId: "finding-1",
                photoId: "photo-1",
                userId: "user-vet",
            }),
        ).resolves.toBeUndefined();

        expect(storage.deletePhoto).toHaveBeenCalledWith("body-findings/finding-1/photo.jpg");
        expect(repo.deletePhoto).toHaveBeenCalledWith("photo-1");

        repo.findPhotoById.mockResolvedValueOnce(
            BodyFindingPhotoEntity.create({
                id: "photo-other",
                url: "https://supabase.co/other.jpg",
                fileKey: "key",
                findingId: "finding-other",
            }),
        );
        await expect(
            deleteUC.execute({
                findingId: "finding-1",
                photoId: "photo-other",
                userId: "user-vet",
            }),
        ).rejects.toThrow(BodyFindingPhotoNotFoundException);
    });

    it("8. GetMedicalRecordBodyFindingsUseCase returns consultation findings filtered by ownerReadable for Owner", async () => {
        const useCase = new GetMedicalRecordBodyFindingsUseCase(repo);
        repo.resolveActorContext.mockResolvedValue(ownerActor);
        repo.findMedicalRecordContextById.mockResolvedValue({ id: "mr-1", petId: "pet-1" });
        repo.findPetContextById.mockResolvedValue(petContext);
        repo.findByMedicalRecordId.mockResolvedValue([sampleFinding()]);

        const res = await useCase.execute({ medicalRecordId: "mr-1", userId: "user-owner" });

        expect(res).toHaveLength(1);
        expect(repo.findByMedicalRecordId).toHaveBeenCalledWith("mr-1", {
            ownerReadableOnly: true,
        });
    });
});
