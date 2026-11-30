import { Inject, Injectable } from "@nestjs/common";
import {
    PetIdNotExistException,
    PetIdNotFoundException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import { BodyFindingPrimitives } from "../../domain/entities";
import { BodyFindingStatus, BodyFindingType, BodyView } from "../../domain/enums";
import { BodyMapAccessDeniedException, InvalidDateRangeException } from "../../domain/exceptions";
import { BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository } from "../../domain/ports";

export interface ListPetBodyFindingsResult {
    data: BodyFindingPrimitives[];
    total: number;
}

@Injectable()
export class ListPetBodyFindingsUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
    ) { }

    async execute(params: {
        petId: string;
        userId: string;
        view?: BodyView;
        type?: BodyFindingType;
        status?: BodyFindingStatus;
        from?: Date;
        to?: Date;
    }): Promise<ListPetBodyFindingsResult> {
        const { petId, userId, view, type, status, from, to } = params;
        if (!petId) throw new PetIdNotFoundException();
        if (!userId) throw new UserIdNotFoundException();

        const actor = await this.bodyFindingRepository.resolveActorContext(userId);
        if (!actor) throw new UserIdNotFoundException();

        const pet = await this.bodyFindingRepository.findPetContextById(petId);
        if (!pet) throw new PetIdNotExistException();

        if (!BodyMapAccessPolicy.canReadPetBodyMap(actor, pet)) {
            throw new BodyMapAccessDeniedException();
        }

        let normalizedFrom: Date | undefined;
        let normalizedTo: Date | undefined;

        if (from) {
            normalizedFrom = new Date(from);
            normalizedFrom.setUTCHours(0, 0, 0, 0);
        }

        if (to) {
            normalizedTo = new Date(to);
            normalizedTo.setUTCHours(23, 59, 59, 999);
        }

        if (normalizedFrom && normalizedTo && normalizedFrom.getTime() > normalizedTo.getTime()) {
            throw new InvalidDateRangeException();
        }

        const result = await this.bodyFindingRepository.findByPetId(pet.id, {
            view,
            type,
            status,
            from: normalizedFrom,
            to: normalizedTo,
            ownerReadableOnly: BodyMapAccessPolicy.mustFilterOwnerReadable(actor),
        });

        return {
            data: result.data.map((finding) => finding.toPrimitives()),
            total: result.total,
        };
    }
}
