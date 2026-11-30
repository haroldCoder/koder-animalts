import { Injectable } from "@nestjs/common";
import { UploadFileCommand } from "@/common/upload/application/use-cases";
import { FolderUploadTypes, UploadPlatformEnum } from "@/common/upload/domain/enums";
import { UploadFileSupabaseS3Repository } from "@/common/upload/infrastructure/repositories";
import {
    IBodyFindingStoragePort,
    UploadedBodyFindingPhoto,
} from "../../domain/ports";

@Injectable()
export class SupabaseBodyFindingStorageAdapter implements IBodyFindingStoragePort {
    async uploadPhoto(
        findingId: string,
        file: Express.Multer.File,
    ): Promise<UploadedBodyFindingPhoto> {
        const { fileUrl, fileKey } = await new UploadFileCommand(
            file,
            UploadPlatformEnum.SUPABASE,
            FolderUploadTypes.BODY_FINDINGS,
        ).execute(findingId);

        return {
            url: fileUrl,
            fileKey: fileKey ?? "",
        };
    }

    async deletePhoto(fileKey: string): Promise<void> {
        if (!fileKey) return;
        await new UploadFileSupabaseS3Repository().deleteFile(fileKey);
    }
}
