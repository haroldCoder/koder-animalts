export interface UploadedBodyFindingPhoto {
    url: string;
    fileKey: string;
}

export interface IBodyFindingStoragePort {
    uploadPhoto(findingId: string, file: Express.Multer.File): Promise<UploadedBodyFindingPhoto>;
    deletePhoto(fileKey: string): Promise<void>;
}
