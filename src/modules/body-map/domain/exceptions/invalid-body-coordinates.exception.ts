import { BadRequestException } from "@nestjs/common";

export class InvalidBodyCoordinatesException extends BadRequestException {
    constructor(message = "Coordinates x and y must be numbers between 0 and 1") {
        super(message);
    }
}
