import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaModule } from "@/common/infrastructure/prisma.module";
import { AuthModule } from "@auth/auth.module";
import { OwnerModule } from "@owner/owner.module";
import { VeterinarianModule } from "@veterinarian/veterinarian.module";
import { VeterinaryClinicsModule } from "@veterinary-clinics/veterinary-clinics.module";
import { DocumentModule } from "@document/document.module";
import { PetModule } from "@pet/pet.module";
import { MedicalRecordModule } from "@medical-record/medical-record.module";
import { VaccinationModule } from "@vaccination/vaccination.module";
import { UserModule } from "./modules/user/user.module";
import { AppointmentModule } from "./modules/appointment/appointment.module";
import { AppointmentRequestModule } from "./modules/appointment-request/appointment-request.module";
import { BodyMapModule } from "@body-map/body-map.module";
import { JwtAuthGuard } from "@auth/infrastructure/guards";
import { RolesGuard } from "@user/presentation/guards";

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    OwnerModule,
    VeterinarianModule,
    VeterinaryClinicsModule,
    DocumentModule,
    PetModule,
    MedicalRecordModule,
    VaccinationModule,
    UserModule,
    AppointmentModule,
    AppointmentRequestModule,
    BodyMapModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule { }
