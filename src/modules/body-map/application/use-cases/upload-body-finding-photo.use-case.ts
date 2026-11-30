import { Inject, Injectable } from "@nestjs/common";
import {
    PetIdNotExistException,
    UserIdNotFoundException,
} from "@/common/domain/exceptions";
import { BodyFindingPhotoEntity } from "../../domain/entities";
import {
    BodyFindingIdRequiredException,
    BodyFindingNotFoundException,
    BodyMapAccessDeniedException,
    InvalidPhotoTypeException,
    PhotoFileRequiredException,
} from "../../domain/exceptions";
import { BodyMapAccessPolicy } from "../../domain/policies";
import type { IBodyFindingRepository, IBodyFindingStoragePort } from "../../domain/ports";

@Injectable()
export class UploadBodyFindingPhotoUseCase {
    constructor(
        @Inject("IBodyFindingRepository")
        private readonly bodyFindingRepository: IBodyFindingRepository,
        @Inject("IBodyFindingStoragePort")
        private readonly storagePort: IBodyFindingStoragePort,
        @Inject("IIdGenerator")
        private readonly idGenerator: () => string,
    ) { }

    async execute(params: {
        findingId: string;
        userId: string;
        file?: Express.Multer.File;
    }): Promise<{ id: string; url: string }> {
        const { findingId, userId, file } = params;
        if (!findingId) throw new BodyFindingIdRequiredException();
        if (!userId) throw new UserIdNotFoundException();
        if (!file) throw new PhotoFileRequiredException();
        if (!file.mimetype || !file.mimetype.startsWith("image/")) {
            throw new InvalidPhotoTypeException();
        }

        const actor = await this.bodyFindingRepository.resolveActorContext(userId);
        if (!actor) throw new UserIdNotFoundException();

        const finding = await this.bodyFindingRepository.findById(findingId);
        if (!finding) throw new BodyFindingNotFoundException();

        const pet = await this.bodyFindingRepository.findPetContextById(finding.getPetId());
        if (!pet) throw new PetIdNotExistException();

        if (!BodyMapAccessPolicy.canMutatePetBodyFindings(actor, pet)) {
            throw new BodyMapAccessDeniedException();
        }

        const uploaded = await this.storagePort.uploadPhoto(finding.getId(), file);

        const photoEntity = BodyFindingPhotoEntity.create({
            id: this.idGenerator(),
            url: uploaded.url,
            fileKey: uploaded.fileKey,
            findingId: finding.getId(),
        });

        const savedPhoto = await this.bodyFindingRepository.addPhoto(photoEntity);

        return savedPhoto.toSummary();
    }
}
