import { BadRequestException } from "@nestjs/common";

export class InvalidPhotoTypeException extends BadRequestException {
    constructor(message = "Uploaded file must be a valid image (image/*)") {
        super(message);
    }
}
