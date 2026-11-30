import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEnum, IsOptional } from "class-validator";
import { BodyFindingStatus, BodyView } from "../../domain/enums";

export class GetPetBodyMapQueryDto {
    @ApiPropertyOptional({
        enum: BodyView,
        default: BodyView.LATERAL_RIGHT,
        description: "Vista del mapa corporal (LATERAL_RIGHT, LATERAL_LEFT, DORSAL)",
    })
    @Transform(({ value }) => (value === "" ? undefined : value))
    @IsOptional()
    @IsEnum(BodyView)
    view?: BodyView;

    @ApiPropertyOptional({
        enum: BodyFindingStatus,
        description: "Filtrar hallazgos por estado (ACTIVE, FOLLOW_UP, RESOLVED)",
    })
    @Transform(({ value }) => (value === "" ? undefined : value))
    @IsOptional()
    @IsEnum(BodyFindingStatus)
    status?: BodyFindingStatus;
}
