import { BodyTemplateView } from "../enums";

export interface BodyMapTemplatePrimitives {
    id: string | null;
    view: BodyTemplateView;
    mirrored: boolean;
    svgUrl: string;
}

export class BodyMapTemplateEntity {
    private readonly id: string | null;
    private readonly view: BodyTemplateView;
    private readonly mirrored: boolean;
    private readonly svgUrl: string;

    private constructor(props: {
        id?: string | null;
        view: BodyTemplateView;
        mirrored: boolean;
        svgUrl: string;
    }) {
        this.id = props.id ?? null;
        this.view = props.view;
        this.mirrored = props.mirrored;
        this.svgUrl = props.svgUrl;
    }

    public static create(props: {
        id?: string | null;
        view: BodyTemplateView;
        mirrored: boolean;
        svgUrl: string;
    }): BodyMapTemplateEntity {
        return new BodyMapTemplateEntity(props);
    }

    public getId(): string | null { return this.id; }
    public getView(): BodyTemplateView { return this.view; }
    public isMirrored(): boolean { return this.mirrored; }
    public getSvgUrl(): string { return this.svgUrl; }

    public toPrimitives(): BodyMapTemplatePrimitives {
        return {
            id: this.id,
            view: this.view,
            mirrored: this.mirrored,
            svgUrl: this.svgUrl,
        };
    }
}
