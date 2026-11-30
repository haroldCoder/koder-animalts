import { BadRequestException } from "@nestjs/common";

export class OriginFindingPetMismatchException extends BadRequestException {
    constructor(message = "Origin finding does not belong to the specified pet") {
        super(message);
    }
}
