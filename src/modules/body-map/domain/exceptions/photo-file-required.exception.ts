import { BadRequestException } from "@nestjs/common";

export class PhotoFileRequiredException extends BadRequestException {
    constructor(message = "A photo file is required under field 'file'") {
        super(message);
    }
}
