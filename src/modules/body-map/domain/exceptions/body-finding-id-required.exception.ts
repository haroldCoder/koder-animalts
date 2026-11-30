import { BadRequestException } from "@nestjs/common";

export class BodyFindingIdRequiredException extends BadRequestException {
    constructor(message = "Body finding ID is required") {
        super(message);
    }
}
