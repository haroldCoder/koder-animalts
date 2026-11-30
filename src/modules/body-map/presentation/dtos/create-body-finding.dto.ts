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
    Min,
    ValidateIf,
} from "class-validator";
import {
    BodyFindingSeverity,
    BodyFindingType,
    BodyView,
} from "../../domain/enums";

const parseNullableNumber = ({ obj, key, value }: any) => {
    const raw = obj && key in obj ? obj[key] : value;
    if (raw === null || raw === undefined || raw === "") return raw === null ? null : undefined;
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

export class CreateBodyFindingDto {
    @ApiProperty({
        description: "ID de la consulta médica asociada al paciente",
        example: "123e4567-e89b-12d3-a456-426614174000",
    })
    @IsUUID()
    medicalRecordId: string;

    @ApiProperty({
        enum: BodyView,
        example: BodyView.DORSAL,
        description: "Vista anatómica donde se marca el hallazgo",
    })
    @IsEnum(BodyView)
    view: BodyView;

    @ApiProperty({
        example: 0.55,
        minimum: 0,
        maximum: 1,
        description: "Coordenada normalizada X (entre 0 y 1)",
    })
    @Transform(({ obj, key, value }) => {
        const raw = obj && key in obj ? obj[key] : value;
        return typeof raw === "number" ? raw : Number(raw);
    })
    @IsNumber()
    @Min(0)
    @Max(1)
    x: number;

    @ApiProperty({
        example: 0.3,
        minimum: 0,
        maximum: 1,
        description: "Coordenada normalizada Y (entre 0 y 1)",
    })
    @Transform(({ obj, key, value }) => {
        const raw = obj && key in obj ? obj[key] : value;
        return typeof raw === "number" ? raw : Number(raw);
    })
    @IsNumber()
    @Min(0)
    @Max(1)
    y: number;

    @ApiPropertyOptional({
        example: "lomo",
        nullable: true,
        description: "Zona anatómica del SVG (data-zona)",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsString()
    @MaxLength(100)
    zone?: string | null;

    @ApiProperty({
        enum: BodyFindingType,
        example: BodyFindingType.WOUND,
        description: "Tipo de hallazgo corporal",
    })
    @IsEnum(BodyFindingType)
    type: BodyFindingType;

    @ApiPropertyOptional({
        example: "Laceración de 3 cm",
        nullable: true,
        description: "Descripción clínica del hallazgo",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsString()
    @MaxLength(2000)
    description?: string | null;

    @ApiPropertyOptional({
        enum: BodyFindingSeverity,
        example: BodyFindingSeverity.MILD,
        nullable: true,
        description: "Severidad del hallazgo",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsEnum(BodyFindingSeverity)
    severity?: BodyFindingSeverity | null;

    @ApiPropertyOptional({
        example: 3,
        nullable: true,
        description: "Tamaño en centímetros",
    })
    @Transform(parseNullableNumber)
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsNumber()
    @IsPositive()
    @Max(9999.9)
    sizeCm?: number | null;

    @ApiPropertyOptional({
        example: true,
        default: true,
        description: "Indica si el dueño de la mascota puede visualizar este hallazgo",
    })
    @Transform(parseOptionalBoolean)
    @IsOptional()
    @IsBoolean()
    ownerReadable?: boolean;

    @ApiPropertyOptional({
        example: null,
        nullable: true,
        description: "ID de vacunación asociada (opcional, ej. para VACCINE_SITE)",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsUUID()
    vaccinationId?: string | null;

    @ApiPropertyOptional({
        example: null,
        nullable: true,
        description: "ID del hallazgo origen en caso de seguimiento",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsUUID()
    originFindingId?: string | null;
}
