import { BadRequestException } from "@nestjs/common";

export class InvalidFindingSizeException extends BadRequestException {
    constructor(message = "Finding size (sizeCm) must be a positive number less than 10000") {
        super(message);
    }
}
