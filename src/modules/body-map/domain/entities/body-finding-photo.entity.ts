import { BodyFindingIdRequiredException } from "../exceptions";

export interface BodyFindingPhotoPrimitives {
    id: string;
    url: string;
    createdAt: Date;
}

export class BodyFindingPhotoEntity {
    private readonly id: string;
    private readonly url: string;
    private readonly fileKey: string | null;
    private readonly findingId: string;
    private readonly createdAt: Date;

    private constructor(props: {
        id: string;
        url: string;
        fileKey?: string | null;
        findingId: string;
        createdAt?: Date;
    }) {
        if (!props.findingId) {
            throw new BodyFindingIdRequiredException();
        }
        this.id = props.id;
        this.url = props.url;
        this.fileKey = props.fileKey ?? null;
        this.findingId = props.findingId;
        this.createdAt = props.createdAt ?? new Date();
    }

    public static create(props: {
        id: string;
        url: string;
        fileKey?: string | null;
        findingId: string;
        createdAt?: Date;
    }): BodyFindingPhotoEntity {
        return new BodyFindingPhotoEntity(props);
    }

    public getId(): string { return this.id; }
    public getUrl(): string { return this.url; }
    public getFileKey(): string | null { return this.fileKey; }
    public getFindingId(): string { return this.findingId; }
    public getCreatedAt(): Date { return this.createdAt; }

    public toSummary(): { id: string; url: string } {
        return {
            id: this.id,
            url: this.url,
        };
    }

    public toPrimitives(): BodyFindingPhotoPrimitives {
        return {
            id: this.id,
            url: this.url,
            createdAt: this.createdAt,
        };
    }
}
