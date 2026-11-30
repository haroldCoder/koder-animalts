import { ForbiddenException } from "@nestjs/common";

export class BodyMapAccessDeniedException extends ForbiddenException {
    constructor(message = "User is not authorized to access or modify this pet's body map") {
        super(message);
    }
}
