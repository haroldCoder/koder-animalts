import { Inject, Injectable } from "@nestjs/common";
import {
    PetIdNotExistException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import {
    BodyFindingIdRequiredException,
    BodyFindingNotFoundException,
    BodyFindingPhotoNotFoundException,
    BodyMapAccessDeniedException,
} from "../../domain/exceptions";
import { BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository, IBodyFindingStoragePort } from "../../domain/ports";

@Injectable()
export class DeleteBodyFindingPhotoUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
        @Inject("IBodyFindingStoragePort")
        private readonly storagePort: IBodyFindingStoragePort,
    ) { }

    async execute(params: {
        findingId: string;
        photoId: string;
        userId: string;
    }): Promise<void> {
        const { findingId, photoId, userId } = params;
        if (!findingId) throw new BodyFindingIdRequiredException();
        if (!photoId) throw new BodyFindingPhotoNotFoundException();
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

        const photo = await this.bodyFindingRepository.findPhotoById(photoId);
        if (!photo || photo.getFindingId() !== finding.getId()) {
            throw new BodyFindingPhotoNotFoundException();
        }

        const fileKey = photo.getFileKey();
        if (fileKey) {
            await this.storagePort.deletePhoto(fileKey);
        }

        await this.bodyFindingRepository.deletePhoto(photo.getId());
    }
}
