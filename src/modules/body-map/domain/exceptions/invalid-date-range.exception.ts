import { BadRequestException } from "@nestjs/common";

export class InvalidDateRangeException extends BadRequestException {
    constructor(message = "The 'from' date cannot be after the 'to' date") {
        super(message);
    }
}
