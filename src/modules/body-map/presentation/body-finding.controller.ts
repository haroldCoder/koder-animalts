import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpException,
    HttpStatus,
    InternalServerErrorException,
    Param,
    Patch,
    Post,
    UploadedFile,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
    ApiBearerAuth,
    ApiBody,
    ApiConsumes,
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
    BodyFindingDetailResult,
    CreateBodyFindingFollowUpUseCase,
    DeleteBodyFindingPhotoUseCase,
    GetBodyFindingDetailUseCase,
    UpdateBodyFindingUseCase,
    UploadBodyFindingPhotoUseCase,
} from "../application/use-cases";
import { BodyFindingPrimitives } from "../domain/entities";
import {
    CreateBodyFindingFollowUpDto,
    UpdateBodyFindingDto,
} from "./dtos";

@ApiTags("Body-findings")
@ApiBearerAuth("bearer")
@Controller("body-findings")
export class BodyFindingController {
    constructor(
        private readonly getBodyFindingDetailUseCase: GetBodyFindingDetailUseCase,
        private readonly updateBodyFindingUseCase: UpdateBodyFindingUseCase,
        private readonly createBodyFindingFollowUpUseCase: CreateBodyFindingFollowUpUseCase,
        private readonly uploadBodyFindingPhotoUseCase: UploadBodyFindingPhotoUseCase,
        private readonly deleteBodyFindingPhotoUseCase: DeleteBodyFindingPhotoUseCase,
    ) { }

    @Get(":id")
    @Roles(UserRole.VETERINARIAN, UserRole.OWNER)
    @ApiOperation({
        summary: "Obtener el detalle de un hallazgo corporal con fotos e historial de seguimiento",
    })
    @ApiParam({ name: "id", description: "ID del hallazgo corporal" })
    @ApiResponse({ status: 200, description: "Detalle del hallazgo e historial obtenidos exitosamente.", type: ResponseDto })
    @ApiResponse({ status: 403, description: "Sin permisos para ver este hallazgo." })
    @ApiResponse({ status: 404, description: "Hallazgo no encontrado." })
    async getDetail(
        @Param("id") id: string,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<BodyFindingDetailResult>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.getBodyFindingDetailUseCase.execute({
                findingId: id,
                userId,
            });
            return new ResponseDto(
                HttpStatus.OK,
                "Body finding detail retrieved successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to retrieve body finding detail",
            );
        }
    }

    @Patch(":id")
    @Roles(UserRole.VETERINARIAN)
    @ApiOperation({
        summary: "Actualizar un hallazgo corporal (solo veterinario de la clínica)",
    })
    @ApiParam({ name: "id", description: "ID del hallazgo corporal" })
    @ApiResponse({ status: 200, description: "Hallazgo actualizado exitosamente.", type: ResponseDto })
    @ApiResponse({ status: 400, description: "Datos de actualización inválidos." })
    @ApiResponse({ status: 403, description: "No autorizado para editar este hallazgo." })
    @ApiResponse({ status: 404, description: "Hallazgo no encontrado." })
    async update(
        @Param("id") id: string,
        @Body() dto: UpdateBodyFindingDto,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<BodyFindingPrimitives>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.updateBodyFindingUseCase.execute({
                findingId: id,
                userId,
                changes: dto,
            });
            return new ResponseDto(
                HttpStatus.OK,
                "Body finding updated successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to update body finding",
            );
        }
    }

    @Post(":id/follow-ups")
    @Roles(UserRole.VETERINARIAN)
    @ApiOperation({
        summary: "Crear un seguimiento para un hallazgo copiando vista, coordenadas, zona y tipo",
    })
    @ApiParam({ name: "id", description: "ID del hallazgo origen" })
    @ApiResponse({ status: 201, description: "Seguimiento registrado exitosamente.", type: ResponseDto })
    @ApiResponse({ status: 400, description: "Datos inválidos o consulta no pertenece al paciente." })
    @ApiResponse({ status: 403, description: "No autorizado para registrar seguimientos en este paciente." })
    @ApiResponse({ status: 404, description: "Hallazgo origen o consulta no encontrada." })
    async createFollowUp(
        @Param("id") id: string,
        @Body() dto: CreateBodyFindingFollowUpDto,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<BodyFindingPrimitives>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.createBodyFindingFollowUpUseCase.execute({
                originFindingId: id,
                userId,
                ...dto,
            });
            return new ResponseDto(
                HttpStatus.CREATED,
                "Body finding follow-up created successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to create body finding follow-up",
            );
        }
    }

    @Post(":id/photos")
    @Roles(UserRole.VETERINARIAN)
    @UseInterceptors(FileInterceptor("file"))
    @ApiOperation({
        summary: "Subir una fotografía asociada a un hallazgo corporal (Supabase Storage)",
    })
    @ApiConsumes("multipart/form-data")
    @ApiParam({ name: "id", description: "ID del hallazgo corporal" })
    @ApiBody({
        schema: {
            type: "object",
            required: ["file"],
            properties: {
                file: {
                    type: "string",
                    format: "binary",
                    description: "Imagen del hallazgo corporal",
                },
            },
        },
    })
    @ApiResponse({ status: 201, description: "Fotografía subida exitosamente.", type: ResponseDto })
    @ApiResponse({ status: 400, description: "Archivo faltante o formato inválido." })
    @ApiResponse({ status: 403, description: "No autorizado para subir fotos a este hallazgo." })
    @ApiResponse({ status: 404, description: "Hallazgo no encontrado." })
    async uploadPhoto(
        @Param("id") id: string,
        @UploadedFile() file: Express.Multer.File,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<ResponseDto<{ id: string; url: string }>> {
        try {
            const userId = user?.id || user?.userId;
            const data = await this.uploadBodyFindingPhotoUseCase.execute({
                findingId: id,
                userId,
                file,
            });
            return new ResponseDto(
                HttpStatus.CREATED,
                "Body finding photo uploaded successfully",
                data,
            );
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to upload body finding photo",
            );
        }
    }

    @Delete(":id/photos/:photoId")
    @Roles(UserRole.VETERINARIAN)
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({
        summary: "Eliminar una fotografía de un hallazgo corporal",
    })
    @ApiParam({ name: "id", description: "ID del hallazgo corporal" })
    @ApiParam({ name: "photoId", description: "ID de la fotografía" })
    @ApiResponse({ status: 204, description: "Fotografía eliminada exitosamente." })
    @ApiResponse({ status: 403, description: "No autorizado para eliminar esta fotografía." })
    @ApiResponse({ status: 404, description: "Hallazgo o fotografía no encontrada." })
    async deletePhoto(
        @Param("id") id: string,
        @Param("photoId") photoId: string,
        @CurrentUser() user: CurrentUserPayload,
    ): Promise<void> {
        try {
            const userId = user?.id || user?.userId;
            await this.deleteBodyFindingPhotoUseCase.execute({
                findingId: id,
                photoId,
                userId,
            });
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(
                error?.message || "Failed to delete body finding photo",
            );
        }
    }
}
