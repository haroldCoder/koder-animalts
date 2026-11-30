import {
    Controller,
    Get,
    HttpException,
    HttpStatus,
    InternalServerErrorException,
    Param,
} from "@nestjs/common";
import {
    ApiBearerAuth,
    ApiOperation,
    ApiParam,
    ApiResponse,
    ApiTags,
} from "@nestjs/swagger";
import { ResponseDto } from "@/common/domain/dto";
import { CurrentUser } from "@/common/presentation/decorators";
import type { CurrentUserPayload } from "@/common/presentation/decorators";
import { UserRole } from "@user/domain/enums";
import { Roles } from "@user/presentation";
import { GetMedicalRecordBodyFindingsUseCase } from "@body-map/application/use-cases";
import { BodyFindingPrimitives } from "@body-map/domain/entities";

@ApiTags("Medical-record")
@ApiBearerAuth("bearer")
@Controller("medical-records")
export class MedicalRecordBodyFindingsController {
    constructor(
        private readonly getMedicalRecordBodyFindingsUseCase: GetMedicalRecordBodyFindingsUseCase,
    ) { }

    @Get(":id/body-findings")
    @Roles(UserRole.VETERINARIAN, UserRole.OWNER)
    @ApiOperation({
        summary: "Obtener los hallazgos corporales registrados en una consulta específica (para comparación)",
    })
    @ApiParam({ name: "id", description: "ID de la consulta / historial médico" })
    @ApiResponse({ status: 200, description: "Hallazgos de la consulta obtenidos exitosamente.", type: ResponseDto })
    @ApiResponse({ status: 403, description: "No autorizado para ver los hallazgos de esta consulta." })
    @ApiResponse({ status: 404, description: "Consulta médica no encontrada." })
    async getMedicalRecordBodyFindings(
        @Param("id") id: string,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<BodyFindingPrimitives[]>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.getMedicalRecordBodyFindingsUseCase.execute({
                medicalRecordId: id,
                userId,
            });
            return new ResponseDto(
                HttpStatus.OK,
                "Consultation body findings retrieved successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to retrieve consultation body findings",
            );
        }
    }
}
