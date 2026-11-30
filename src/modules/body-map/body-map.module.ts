import { Module } from "@nestjs/common";
import { randomUUID } from "crypto";
import { PrismaModule } from "@/common/infrastructure/prisma.module";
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
} from "./application/use-cases";
import {
    PrismaBodyFindingService,
    SupabaseBodyFindingStorageAdapter,
} from "./infrastructure";
import { BodyFindingController } from "./presentation";

@Module({
    imports: [PrismaModule],
    controllers: [BodyFindingController],
    providers: [
        GetPetBodyMapUseCase,
        CreateBodyFindingUseCase,
        ListPetBodyFindingsUseCase,
        GetBodyFindingDetailUseCase,
        UpdateBodyFindingUseCase,
        CreateBodyFindingFollowUpUseCase,
        UploadBodyFindingPhotoUseCase,
        DeleteBodyFindingPhotoUseCase,
        GetMedicalRecordBodyFindingsUseCase,
        {
            provide: "IBodyFindingRepository",
            useClass: PrismaBodyFindingService,
        },
        {
            provide: "IBodyFindingStoragePort",
            useClass: SupabaseBodyFindingStorageAdapter,
        },
        {
            provide: "IIdGenerator",
            useValue: randomUUID,
        },
    ],
    exports: [
        GetPetBodyMapUseCase,
        CreateBodyFindingUseCase,
        ListPetBodyFindingsUseCase,
        GetBodyFindingDetailUseCase,
        UpdateBodyFindingUseCase,
        CreateBodyFindingFollowUpUseCase,
        UploadBodyFindingPhotoUseCase,
        DeleteBodyFindingPhotoUseCase,
        GetMedicalRecordBodyFindingsUseCase,
    ],
})
export class BodyMapModule { }
