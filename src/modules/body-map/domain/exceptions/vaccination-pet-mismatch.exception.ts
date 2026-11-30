import { BadRequestException } from "@nestjs/common";

export class VaccinationPetMismatchException extends BadRequestException {
    constructor(message = "Vaccination does not belong to the specified pet") {
        super(message);
    }
}
