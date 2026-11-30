import { Inject, Injectable } from "@nestjs/common";
import {
    PetIdNotExistException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import { BodyFindingHistoryItem, BodyFindingPrimitives } from "../../domain/entities";
import {
    BodyFindingIdRequiredException,
    BodyFindingNotFoundException,
    BodyMapAccessDeniedException,
} from "../../domain/exceptions";
import { BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository } from "../../domain/ports";

export interface BodyFindingDetailResult {
    finding: BodyFindingPrimitives;
    history: BodyFindingHistoryItem[];
}

@Injectable()
export class GetBodyFindingDetailUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
    ) { }

    async execute(params: {
        findingId: string;
        userId: string;
    }): Promise<BodyFindingDetailResult> {
        const { findingId, userId } = params;
        if (!findingId) throw new BodyFindingIdRequiredException();
        if (!userId) throw new UserIdNotFoundException();

        const actor = await this.bodyFindingRepository.resolveActorContext(userId);
        if (!actor) throw new UserIdNotFoundException();

        const finding = await this.bodyFindingRepository.findById(findingId);
        if (!finding) throw new BodyFindingNotFoundException();

        const pet = await this.bodyFindingRepository.findPetContextById(finding.getPetId());
        if (!pet) throw new PetIdNotExistException();

        if (!BodyMapAccessPolicy.canReadFinding(actor, pet, finding)) {
            throw new BodyMapAccessDeniedException();
        }

        const chain = await this.bodyFindingRepository.findFollowUpChain(finding.getId(), {
            ownerReadableOnly: BodyMapAccessPolicy.mustFilterOwnerReadable(actor),
        });

        return {
            finding: finding.toPrimitives(),
            history: chain.map((item) => item.toHistoryItem()),
        };
    }
}
