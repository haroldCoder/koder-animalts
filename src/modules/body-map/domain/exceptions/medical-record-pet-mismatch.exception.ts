import { BadRequestException } from "@nestjs/common";

export class MedicalRecordPetMismatchException extends BadRequestException {
    constructor(message = "Medical record does not belong to the specified pet") {
        super(message);
    }
}
