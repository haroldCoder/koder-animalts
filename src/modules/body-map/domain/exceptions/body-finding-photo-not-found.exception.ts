import { NotFoundException } from "@nestjs/common";

export class BodyFindingPhotoNotFoundException extends NotFoundException {
    constructor(message = "Body finding photo not found") {
        super(message);
    }
}
