import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
    IsBoolean,
    IsEnum,
    IsNumber,
    IsOptional,
    IsPositive,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    ValidateIf,
} from "class-validator";
import { BodyFindingSeverity, BodyFindingStatus } from "../../domain/enums";

const parseNullableNumber = ({ obj, key, value }: any) => {
    const raw = obj && key in obj ? obj[key] : value;
    if (raw === undefined) return undefined;
    if (raw === null) return null;
    if (raw === "") return undefined;
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? raw : parsed;
};

const parseOptionalBoolean = ({ obj, key, value }: any) => {
    const raw = obj && key in obj ? obj[key] : value;
    if (raw === undefined || raw === null) return undefined;
    if (raw === true || raw === "true") return true;
    if (raw === false || raw === "false") return false;
    return raw;
};

export class CreateBodyFindingFollowUpDto {
    @ApiProperty({
        description: "ID de la consulta médica del control/seguimiento",
        example: "123e4567-e89b-12d3-a456-426614174000",
    })
    @IsUUID()
    medicalRecordId: string;

    @ApiPropertyOptional({
        example: 2.8,
        nullable: true,
        description: "Nuevo tamaño registrado en centímetros",
    })
    @Transform(parseNullableNumber)
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsNumber()
    @IsPositive()
    @Max(9999.9)
    sizeCm?: number | null;

    @ApiPropertyOptional({
        example: "Creció 3 mm",
        nullable: true,
        description: "Observaciones del seguimiento",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsString()
    @MaxLength(2000)
    description?: string | null;

    @ApiPropertyOptional({
        enum: BodyFindingSeverity,
        nullable: true,
        description: "Severidad en el seguimiento",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsEnum(BodyFindingSeverity)
    severity?: BodyFindingSeverity | null;

    @ApiPropertyOptional({
        enum: BodyFindingStatus,
        default: BodyFindingStatus.FOLLOW_UP,
        description: "Estado del seguimiento (por defecto FOLLOW_UP)",
    })
    @IsOptional()
    @IsEnum(BodyFindingStatus)
    status?: BodyFindingStatus;

    @ApiPropertyOptional({
        example: true,
        description: "Visibilidad para el dueño (por defecto hereda del hallazgo original)",
    })
    @Transform(parseOptionalBoolean)
    @IsOptional()
    @IsBoolean()
    ownerReadable?: boolean;
}
