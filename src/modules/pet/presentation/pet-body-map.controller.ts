import {
    Body,
    Controller,
    Get,
    HttpException,
    HttpStatus,
    InternalServerErrorException,
    Param,
    Post,
    Query,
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
import {
    CreateBodyFindingUseCase,
    GetPetBodyMapUseCase,
    ListPetBodyFindingsResult,
    ListPetBodyFindingsUseCase,
    PetBodyMapResult,
} from "@body-map/application/use-cases";
import { BodyFindingPrimitives } from "@body-map/domain/entities";
import {
    CreateBodyFindingDto,
    GetPetBodyMapQueryDto,
    ListPetBodyFindingsQueryDto,
} from "@body-map/presentation/dtos";

@ApiTags("Pets")
@ApiBearerAuth("bearer")
@Controller("pets")
export class PetBodyMapController {
    constructor(
        private readonly getPetBodyMapUseCase: GetPetBodyMapUseCase,
        private readonly createBodyFindingUseCase: CreateBodyFindingUseCase,
        private readonly listPetBodyFindingsUseCase: ListPetBodyFindingsUseCase,
    ) { }

    @Get(":petId/body-map")
    @Roles(UserRole.VETERINARIAN, UserRole.OWNER)
    @ApiOperation({
        summary: "Cargar el mapa corporal de un paciente (plantilla según especie + hallazgos)",
    })
    @ApiParam({ name: "petId", description: "ID de la mascota" })
    @ApiResponse({ status: 200, description: "Mapa corporal obtenido exitosamente.", type: ResponseDto })
    @ApiResponse({ status: 403, description: "No autorizado para acceder al mapa de esta mascota." })
    @ApiResponse({ status: 404, description: "Mascota no encontrada." })
    async getPetBodyMap(
        @Param("petId") petId: string,
        @Query() query: GetPetBodyMapQueryDto,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<PetBodyMapResult>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.getPetBodyMapUseCase.execute({
                petId,
                userId,
                view: query.view,
                status: query.status,
            });
            return new ResponseDto(
                HttpStatus.OK,
                "Pet body map retrieved successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to retrieve pet body map",
            );
        }
    }

    @Post(":petId/body-findings")
    @Roles(UserRole.VETERINARIAN)
    @ApiOperation({
        summary: "Crear un hallazgo corporal en una mascota (solo veterinario de la clínica)",
    })
    @ApiParam({ name: "petId", description: "ID de la mascota" })
    @ApiResponse({ status: 201, description: "Hallazgo corporal creado exitosamente.", type: ResponseDto })
    @ApiResponse({ status: 400, description: "Coordenadas o referencias clínicas inválidas." })
    @ApiResponse({ status: 403, description: "No autorizado para registrar hallazgos en esta mascota." })
    @ApiResponse({ status: 404, description: "Mascota o consulta no encontrada." })
    async createBodyFinding(
        @Param("petId") petId: string,
        @Body() dto: CreateBodyFindingDto,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<BodyFindingPrimitives>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.createBodyFindingUseCase.execute({
                petId,
                userId,
                ...dto,
            });
            return new ResponseDto(
                HttpStatus.CREATED,
                "Body finding created successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to create body finding",
            );
        }
    }

    @Get(":petId/body-findings")
    @Roles(UserRole.VETERINARIAN, UserRole.OWNER)
    @ApiOperation({
        summary: "Listar hallazgos corporales de una mascota con filtros (sin plantilla)",
    })
    @ApiParam({ name: "petId", description: "ID de la mascota" })
    @ApiResponse({ status: 200, description: "Lista de hallazgos corporales.", type: ResponseDto })
    @ApiResponse({ status: 403, description: "No autorizado para consultar los hallazgos de esta mascota." })
    @ApiResponse({ status: 404, description: "Mascota no encontrada." })
    async listPetBodyFindings(
        @Param("petId") petId: string,
        @Query() query: ListPetBodyFindingsQueryDto,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<ListPetBodyFindingsResult>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.listPetBodyFindingsUseCase.execute({
                petId,
                userId,
                view: query.view,
                type: query.type,
                status: query.status,
                from: query.from ? new Date(query.from) : undefined,
                to: query.to ? new Date(query.to) : undefined,
            });
            return new ResponseDto(
                HttpStatus.OK,
                "Body findings retrieved successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to list pet body findings",
            );
        }
    }
}
