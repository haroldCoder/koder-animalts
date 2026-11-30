import {
    ArgumentMetadata,
    BadRequestException,
    HttpStatus,
    InternalServerErrorException,
    ValidationPipe,
} from "@nestjs/common";
import { ResponseDto } from "@/common/domain/dto";
import { PetBodyMapController } from "@pet/presentation";
import { MedicalRecordBodyFindingsController } from "@medical-record/presentation";
import { UserRole } from "@user/domain/enums";
import { BodyFindingController } from "./body-finding.controller";
import {
    CreateBodyFindingDto,
    ListPetBodyFindingsQueryDto,
    UpdateBodyFindingDto,
} from "./dtos";
import { BodyFindingStatus, BodyFindingType, BodyView } from "../domain/enums";
import { BodyMapAccessDeniedException } from "../domain/exceptions";

describe("BodyMap Controllers & DTO ValidationPipe", () => {
    const validationPipe = new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
            enableImplicitConversion: true,
        },
    });

    const user = {
        id: "user-vet",
        userId: "user-vet",
        email: "vet@clinic.com",
        role: UserRole.VETERINARIAN,
    };

    describe("DTO Validation with main.ts ValidationPipe", () => {
        it("validates CreateBodyFindingDto with null optional UUIDs and rejects veterinarianId in body", async () => {
            const meta: ArgumentMetadata = { type: "body", metatype: CreateBodyFindingDto };
            const validPayload = {
                medicalRecordId: "123e4567-e89b-12d3-a456-426614174000",
                view: "DORSAL",
                x: 0.55,
                y: 0.3,
                zone: "lomo",
                type: "WOUND",
                description: "Laceración de 3 cm",
                severity: "MILD",
                sizeCm: 3,
                vaccinationId: null,
                originFindingId: null,
            };

            const transformed = await validationPipe.transform(validPayload, meta);
            expect(transformed.x).toBe(0.55);
            expect(transformed.y).toBe(0.3);
            expect(transformed.vaccinationId).toBeNull();
            expect(transformed.originFindingId).toBeNull();

            await expect(
                validationPipe.transform(
                    { ...validPayload, veterinarianId: "123e4567-e89b-12d3-a456-426614174999" },
                    meta,
                ),
            ).rejects.toThrow(BadRequestException);

            await expect(
                validationPipe.transform({ ...validPayload, x: 1.2 }, meta),
            ).rejects.toThrow(BadRequestException);
        });

        it("handles empty query params (?view=&type=&status=&from=&to=) on ListPetBodyFindingsQueryDto", async () => {
            const meta: ArgumentMetadata = { type: "query", metatype: ListPetBodyFindingsQueryDto };
            const transformed = await validationPipe.transform(
                { view: "", type: "", status: "", from: "", to: "" },
                meta,
            );
            expect(transformed.view).toBeUndefined();
            expect(transformed.type).toBeUndefined();
            expect(transformed.status).toBeUndefined();
            expect(transformed.from).toBeUndefined();
            expect(transformed.to).toBeUndefined();
        });

        it("preserves ownerReadable: false on UpdateBodyFindingDto under enableImplicitConversion", async () => {
            const meta: ArgumentMetadata = { type: "body", metatype: UpdateBodyFindingDto };
            const transformed = await validationPipe.transform(
                { ownerReadable: false, status: BodyFindingStatus.RESOLVED },
                meta,
            );
            expect(transformed.ownerReadable).toBe(false);
            expect(transformed.status).toBe(BodyFindingStatus.RESOLVED);
        });
    });

    describe("Controllers delegation & ResponseDto wrapping", () => {
        it("wraps use case outputs in ResponseDto in controllers and preserves HttpExceptions", async () => {
            const mockMapData = { pet: { id: "pet-1", name: "Max", species: "DOG" }, findings: [] };
            const mockFinding = { id: "f-1", view: BodyView.DORSAL };
            const mockList = { data: [mockFinding], total: 1 };
            const mockDetail = { finding: mockFinding, history: [] };
            const mockPhoto = { id: "p-1", url: "https://supabase.co/p.jpg" };

            const getMapUC = { execute: jest.fn().mockResolvedValue(mockMapData) } as any;
            const createUC = { execute: jest.fn().mockResolvedValue(mockFinding) } as any;
            const listUC = { execute: jest.fn().mockResolvedValue(mockList) } as any;
            const detailUC = { execute: jest.fn().mockResolvedValue(mockDetail) } as any;
            const updateUC = { execute: jest.fn().mockResolvedValue(mockFinding) } as any;
            const followUpUC = { execute: jest.fn().mockResolvedValue(mockFinding) } as any;
            const uploadPhotoUC = { execute: jest.fn().mockResolvedValue(mockPhoto) } as any;
            const deletePhotoUC = { execute: jest.fn().mockResolvedValue(undefined) } as any;
            const mrFindingsUC = { execute: jest.fn().mockResolvedValue([mockFinding]) } as any;

            const petCtrl = new PetBodyMapController(getMapUC, createUC, listUC);
            const findingCtrl = new BodyFindingController(
                detailUC,
                updateUC,
                followUpUC,
                uploadPhotoUC,
                deletePhotoUC,
            );
            const mrCtrl = new MedicalRecordBodyFindingsController(mrFindingsUC);

            const mapRes = await petCtrl.getPetBodyMap("pet-1", { view: BodyView.LATERAL_RIGHT }, user);
            expect(mapRes).toBeInstanceOf(ResponseDto);
            expect(mapRes.statusCode).toBe(HttpStatus.OK);
            expect(mapRes.data).toEqual(mockMapData);

            const createRes = await petCtrl.createBodyFinding(
                "pet-1",
                {
                    medicalRecordId: "mr-1",
                    view: BodyView.DORSAL,
                    x: 0.5,
                    y: 0.5,
                    type: BodyFindingType.WOUND,
                },
                user,
            );
            expect(createRes).toBeInstanceOf(ResponseDto);
            expect(createRes.statusCode).toBe(HttpStatus.CREATED);
            expect(createRes.data).toEqual(mockFinding);

            const photoRes = await findingCtrl.uploadPhoto("f-1", {} as any, user);
            expect(photoRes.statusCode).toBe(HttpStatus.CREATED);
            expect(photoRes.data).toEqual(mockPhoto);

            await expect(findingCtrl.deletePhoto("f-1", "p-1", user)).resolves.toBeUndefined();

            const mrRes = await mrCtrl.getMedicalRecordBodyFindings("mr-1", user);
            expect(mrRes.statusCode).toBe(HttpStatus.OK);
            expect(mrRes.data).toEqual([mockFinding]);

            // Rethrows domain HttpExceptions
            getMapUC.execute.mockRejectedValueOnce(new BodyMapAccessDeniedException());
            await expect(petCtrl.getPetBodyMap("pet-1", {}, user)).rejects.toThrow(
                BodyMapAccessDeniedException,
            );

            // Wraps unexpected errors in InternalServerErrorException
            getMapUC.execute.mockRejectedValueOnce(new Error("Unexpected failure"));
            await expect(petCtrl.getPetBodyMap("pet-1", {}, user)).rejects.toThrow(
                InternalServerErrorException,
            );
        });
    });
});
