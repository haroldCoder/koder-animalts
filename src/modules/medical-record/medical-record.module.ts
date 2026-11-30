import { Module } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { MedicalRecordController, MedicalRecordBodyFindingsController } from '@medical-record/presentation';
import { PrismaMedicalRecordService } from '@medical-record/infrastructure';
import { BodyMapModule } from '@body-map/body-map.module';
import { PetModule } from '@pet/pet.module';
import { VeterinarianModule } from '@veterinarian/veterinarian.module';
import { DocumentModule } from '@document/document.module';
import { VaccinationModule } from '@vaccination/vaccination.module';
import { PrismaModule } from '@/common/infrastructure/prisma.module';
import { PrismaPetService } from '@pet/infrastructure/persistence';

import {
    CreateMedicalRecordUseCase,
    GetMedicalRecordByIdUseCase,
    GetMedicalRecordByPetIdUseCase,
    GetMedicalRecordByVeterinarianIdUseCase,
    UploadDocumentToMedicalRecordUseCase,
    GetMedicalRecordByUserIdUseCase
} from '@medical-record/application/use-cases';
import { PrismaVeterinarianService } from '@veterinarian/infrastructure/persistence';

@Module({
    imports: [
        PrismaModule,
        PetModule,
        VeterinarianModule,
        DocumentModule,
        VaccinationModule,
        BodyMapModule,
    ],
    providers: [
        CreateMedicalRecordUseCase,
        GetMedicalRecordByIdUseCase,
        UploadDocumentToMedicalRecordUseCase,
        GetMedicalRecordByVeterinarianIdUseCase,
        GetMedicalRecordByPetIdUseCase,
        GetMedicalRecordByUserIdUseCase,
        PrismaVeterinarianService,
        {
            provide: "MedicalRecordRepository",
            useClass: PrismaMedicalRecordService
        },
        {
            provide: "IPetRepository",
            useClass: PrismaPetService
        },
        {
            provide: "IVeterinarianRepository",
            useClass: PrismaVeterinarianService
        },
        {
            provide: "IIdGenerator",
            useValue: randomUUID
        }
    ],
    controllers: [MedicalRecordController, MedicalRecordBodyFindingsController],
    exports: [
        CreateMedicalRecordUseCase,
        GetMedicalRecordByIdUseCase,
        UploadDocumentToMedicalRecordUseCase,
        GetMedicalRecordByVeterinarianIdUseCase,
        GetMedicalRecordByPetIdUseCase,
        GetMedicalRecordByUserIdUseCase
    ]
})
export class MedicalRecordModule { }
