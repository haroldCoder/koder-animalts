import { NotFoundException } from "@nestjs/common";

export class BodyFindingNotFoundException extends NotFoundException {
    constructor(message = "Body finding not found") {
        super(message);
    }
}
