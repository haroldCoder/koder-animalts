import { Inject, Injectable } from "@nestjs/common";
import {
    PetIdNotExistException,
    PetIdNotFoundException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import {
    BodyFindingPrimitives,
    BodyMapTemplatePrimitives,
} from "../../domain/entities";
import { BodyFindingStatus, BodyView } from "../../domain/enums";
import { BodyMapAccessDeniedException } from "../../domain/exceptions";
import {
    BodyMapAccessPolicy,
    BodyMapTemplatePolicy,
    BodyMapTemplatesPrimitivesByView,
} from "../../domain/policies";
import type { IBodyFindingRepository } from "../../domain/ports";

export interface PetBodyMapResult {
    pet: {
        id: string;
        name: string;
        species: string;
    };
    template: BodyMapTemplatePrimitives;
    templates: BodyMapTemplatesPrimitivesByView;
    findings: BodyFindingPrimitives[];
}

@Injectable()
export class GetPetBodyMapUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
    ) { }

    async execute(params: {
        petId: string;
        userId: string;
        view?: BodyView;
        status?: BodyFindingStatus;
    }): Promise<PetBodyMapResult> {
        const { petId, userId, view, status } = params;
        if (!petId) throw new PetIdNotFoundException();
        if (!userId) throw new UserIdNotFoundException();

        const actor = await this.bodyFindingRepository.resolveActorContext(userId);
        if (!actor) throw new UserIdNotFoundException();

        const pet = await this.bodyFindingRepository.findPetContextById(petId);
        if (!pet) throw new PetIdNotExistException();

        if (!BodyMapAccessPolicy.canReadPetBodyMap(actor, pet)) {
            throw new BodyMapAccessDeniedException();
        }

        const speciesCandidates = BodyMapTemplatePolicy.resolveSpeciesCandidates(pet.species);
        const persistedTemplates = await this.bodyFindingRepository.findTemplatesBySpecies(
            speciesCandidates,
        );
        const templatesByView = BodyMapTemplatePolicy.buildTemplatesForSpecies(
            pet.species,
            persistedTemplates,
        );

        const activeView = view ?? BodyView.LATERAL_RIGHT;
        const activeTemplate = templatesByView[activeView];

        const { data: findings } = await this.bodyFindingRepository.findByPetId(pet.id, {
            ...(view ? { view } : {}),
            status,
            ownerReadableOnly: BodyMapAccessPolicy.mustFilterOwnerReadable(actor),
        });

        return {
            pet: {
                id: pet.id,
                name: pet.name,
                species: pet.species,
            },
            template: activeTemplate.toPrimitives(),
            templates: {
                [BodyView.LATERAL_RIGHT]: templatesByView[BodyView.LATERAL_RIGHT].toPrimitives(),
                [BodyView.LATERAL_LEFT]: templatesByView[BodyView.LATERAL_LEFT].toPrimitives(),
                [BodyView.DORSAL]: templatesByView[BodyView.DORSAL].toPrimitives(),
            },
            findings: findings.map((f) => f.toPrimitives()),
        };
    }
}
