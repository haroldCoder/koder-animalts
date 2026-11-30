import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsDateString, IsEnum, IsOptional } from "class-validator";
import { BodyFindingStatus, BodyFindingType, BodyView } from "../../domain/enums";

export class ListPetBodyFindingsQueryDto {
    @ApiPropertyOptional({
        enum: BodyView,
        description: "Filtrar por vista corporal",
    })
    @Transform(({ value }) => (value === "" ? undefined : value))
    @IsOptional()
    @IsEnum(BodyView)
    view?: BodyView;

    @ApiPropertyOptional({
        enum: BodyFindingType,
        description: "Filtrar por tipo de hallazgo",
    })
    @Transform(({ value }) => (value === "" ? undefined : value))
    @IsOptional()
    @IsEnum(BodyFindingType)
    type?: BodyFindingType;

    @ApiPropertyOptional({
        enum: BodyFindingStatus,
        description: "Filtrar por estado del hallazgo",
    })
    @Transform(({ value }) => (value === "" ? undefined : value))
    @IsOptional()
    @IsEnum(BodyFindingStatus)
    status?: BodyFindingStatus;

    @ApiPropertyOptional({
        example: "2026-10-01",
        description: "Fecha inicial del rango (ISO 8601)",
    })
    @Transform(({ value }) => (value === "" ? undefined : value))
    @IsOptional()
    @IsDateString()
    from?: string;

    @ApiPropertyOptional({
        example: "2026-11-29",
        description: "Fecha final del rango (ISO 8601)",
    })
    @Transform(({ value }) => (value === "" ? undefined : value))
    @IsOptional()
    @IsDateString()
    to?: string;
}
