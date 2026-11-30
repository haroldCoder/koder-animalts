import { Inject, Injectable } from "@nestjs/common";
import {
    PetIdNotExistException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import { BodyFindingPrimitives, UpdateBodyFindingProps } from "../../domain/entities";
import {
    BodyFindingIdRequiredException,
    BodyFindingNotFoundException,
    BodyMapAccessDeniedException,
} from "../../domain/exceptions";
import { BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository } from "../../domain/ports";

@Injectable()
export class UpdateBodyFindingUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
    ) { }

    async execute(params: {
        findingId: string;
        userId: string;
        changes: UpdateBodyFindingProps;
    }): Promise<BodyFindingPrimitives> {
        const { findingId, userId, changes } = params;
        if (!findingId) throw new BodyFindingIdRequiredException();
        if (!userId) throw new UserIdNotFoundException();

        const actor = await this.bodyFindingRepository.resolveActorContext(userId);
        if (!actor) throw new UserIdNotFoundException();

        const finding = await this.bodyFindingRepository.findById(findingId);
        if (!finding) throw new BodyFindingNotFoundException();

        const pet = await this.bodyFindingRepository.findPetContextById(finding.getPetId());
        if (!pet) throw new PetIdNotExistException();

        if (!BodyMapAccessPolicy.canMutatePetBodyFindings(actor, pet)) {
            throw new BodyMapAccessDeniedException();
        }

        finding.update(changes);

        const updated = await this.bodyFindingRepository.update(finding);

        return updated.toPrimitives();
    }
}
