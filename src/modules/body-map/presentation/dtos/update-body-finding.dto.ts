import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
    IsBoolean,
    IsEnum,
    IsNumber,
    IsOptional,
    IsPositive,
    IsString,
    Max,
    MaxLength,
    Min,
    ValidateIf,
} from "class-validator";
import {
    BodyFindingSeverity,
    BodyFindingStatus,
    BodyFindingType,
} from "../../domain/enums";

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

export class UpdateBodyFindingDto {
    @ApiPropertyOptional({
        example: 0.55,
        minimum: 0,
        maximum: 1,
        description: "Coordenada normalizada X (entre 0 y 1)",
    })
    @Transform(({ obj, key, value }) => {
        const raw = obj && key in obj ? obj[key] : value;
        if (raw === undefined) return undefined;
        return typeof raw === "number" ? raw : Number(raw);
    })
    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(1)
    x?: number;

    @ApiPropertyOptional({
        example: 0.3,
        minimum: 0,
        maximum: 1,
        description: "Coordenada normalizada Y (entre 0 y 1)",
    })
    @Transform(({ obj, key, value }) => {
        const raw = obj && key in obj ? obj[key] : value;
        if (raw === undefined) return undefined;
        return typeof raw === "number" ? raw : Number(raw);
    })
    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(1)
    y?: number;

    @ApiPropertyOptional({
        example: "lomo",
        nullable: true,
        description: "Zona anatómica del SVG",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsString()
    @MaxLength(100)
    zone?: string | null;

    @ApiPropertyOptional({
        enum: BodyFindingType,
        description: "Tipo de hallazgo corporal",
    })
    @IsOptional()
    @IsEnum(BodyFindingType)
    type?: BodyFindingType;

    @ApiPropertyOptional({
        example: "Cicatrizando adecuadamente",
        nullable: true,
        description: "Descripción clínica del hallazgo",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsString()
    @MaxLength(2000)
    description?: string | null;

    @ApiPropertyOptional({
        enum: BodyFindingSeverity,
        nullable: true,
        description: "Severidad del hallazgo",
    })
    @ValidateIf((_, v) => v !== undefined && v !== null)
    @IsEnum(BodyFindingSeverity)
    severity?: BodyFindingSeverity | null;

    @ApiPropertyOptional({
        example: 2.0,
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
        enum: BodyFindingStatus,
        description: "Estado del hallazgo (si pasa a RESOLVED, se asigna resolvedAt automáticamente)",
    })
    @IsOptional()
    @IsEnum(BodyFindingStatus)
    status?: BodyFindingStatus;

    @ApiPropertyOptional({
        example: true,
        description: "Visibilidad para el dueño de la mascota",
    })
    @Transform(parseOptionalBoolean)
    @IsOptional()
    @IsBoolean()
    ownerReadable?: boolean;
}
