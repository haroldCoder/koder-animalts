import { BodyMapTemplateEntity, BodyMapTemplatePrimitives } from "../entities";
import { BodyTemplateView, BodyView } from "../enums";

export interface PersistedBodyMapTemplate {
    id?: string | null;
    species?: string;
    view: string;
    svgUrl: string;
}

export type BodyMapTemplatesByView = Record<BodyView, BodyMapTemplateEntity>;
export type BodyMapTemplatesPrimitivesByView = Record<BodyView, BodyMapTemplatePrimitives>;

export class BodyMapTemplatePolicy {
    private static readonly DOG_ALIASES = new Set(["DOG", "PERRO", "CANINO", "CANINE"]);
    private static readonly CAT_ALIASES = new Set(["CAT", "GATO", "FELINO", "FELINE"]);

    /**
     * Normalizes DB view names such as "LATERAL-LEFT", "LATERAL-RIGHT", "DORSAL", or "LATERAL"
     * to canonical uppercase underscore format ("LATERAL_LEFT", "LATERAL_RIGHT", "DORSAL", "LATERAL").
     */
    static normalizeDbViewKey(dbView: string): string {
        return (dbView || "")
            .trim()
            .toUpperCase()
            .replace(/[\s-]+/g, "_");
    }

    /**
     * Maps BodyView (LATERAL_RIGHT | LATERAL_LEFT | DORSAL) into template view and default mirror flag.
     */
    static resolveViewProjection(view: BodyView): { view: BodyTemplateView; mirrored: boolean } {
        if (view === BodyView.DORSAL) {
            return { view: BodyTemplateView.DORSAL, mirrored: false };
        }

        return {
            view: BodyTemplateView.LATERAL,
            mirrored: view === BodyView.LATERAL_LEFT,
        };
    }

    /**
     * Returns candidate species keys for DB lookup in BodyMapTemplate, handling English/Spanish aliases.
     */
    static resolveSpeciesCandidates(rawSpecies: string): string[] {
        const trimmed = (rawSpecies || "").trim();
        const upper = trimmed.toUpperCase();

        if (BodyMapTemplatePolicy.DOG_ALIASES.has(upper)) {
            return Array.from(new Set([trimmed, upper, "DOG", "PERRO", "Perro"])).filter(Boolean);
        }

        if (BodyMapTemplatePolicy.CAT_ALIASES.has(upper)) {
            return Array.from(new Set([trimmed, upper, "CAT", "GATO", "Gato"])).filter(Boolean);
        }

        return Array.from(new Set([trimmed, upper, trimmed.toLowerCase()])).filter(Boolean);
    }

    /**
     * Computes deterministic fallback SVG path (e.g. "/body-map/perro_lateral.svg") when no DB row exists.
     */
    static buildFallbackSvgUrl(rawSpecies: string, templateView: BodyTemplateView): string {
        const upper = (rawSpecies || "").trim().toUpperCase();
        let speciesSlug: string;

        if (BodyMapTemplatePolicy.DOG_ALIASES.has(upper)) {
            speciesSlug = "perro";
        } else if (BodyMapTemplatePolicy.CAT_ALIASES.has(upper)) {
            speciesSlug = "gato";
        } else {
            speciesSlug = (rawSpecies || "mascota")
                .trim()
                .toLowerCase()
                .replace(/\s+/g, "_") || "mascota";
        }

        return `/body-map/${speciesSlug}_${templateView.toLowerCase()}.svg`;
    }

    static buildTemplate(
        rawSpecies: string,
        view: BodyView,
        persistedSvgUrl?: string | null,
        id?: string | null,
    ): BodyMapTemplateEntity {
        const projection = BodyMapTemplatePolicy.resolveViewProjection(view);
        const svgUrl =
            persistedSvgUrl || BodyMapTemplatePolicy.buildFallbackSvgUrl(rawSpecies, projection.view);

        return BodyMapTemplateEntity.create({
            id: id ?? null,
            view: projection.view,
            mirrored: projection.mirrored,
            svgUrl,
        });
    }

    /**
     * Resolves all 3 anatomical positions (LATERAL_RIGHT, LATERAL_LEFT, DORSAL) for a species
     * from persisted BodyMapTemplate rows (supporting "LATERAL-RIGHT", "LATERAL-LEFT", "DORSAL", or "LATERAL").
     * If LATERAL-LEFT has its own distinct svgUrl in DB, mirrored is false; if it shares or falls back
     * to a single lateral SVG, mirrored is true so the frontend mirrors it.
     */
    static buildTemplatesForSpecies(
        rawSpecies: string,
        persistedRows: PersistedBodyMapTemplate[] = [],
    ): BodyMapTemplatesByView {
        const byKey = new Map<string, PersistedBodyMapTemplate>();
        for (const row of persistedRows) {
            const key = BodyMapTemplatePolicy.normalizeDbViewKey(row.view);
            if (key && !byKey.has(key)) {
                byKey.set(key, row);
            }
        }

        const rightRow = byKey.get("LATERAL_RIGHT") ?? byKey.get("LATERAL");
        const leftSpecificRow = byKey.get("LATERAL_LEFT");
        const genericLateralRow = byKey.get("LATERAL") ?? rightRow;
        const dorsalRow = byKey.get("DORSAL");

        const lateralRight = BodyMapTemplateEntity.create({
            id: rightRow?.id ?? null,
            view: BodyTemplateView.LATERAL,
            mirrored: false,
            svgUrl:
                rightRow?.svgUrl ??
                BodyMapTemplatePolicy.buildFallbackSvgUrl(rawSpecies, BodyTemplateView.LATERAL),
        });

        let lateralLeft: BodyMapTemplateEntity;
        if (leftSpecificRow) {
            const sharesSameSvgAsRight = Boolean(
                rightRow?.svgUrl && leftSpecificRow.svgUrl === rightRow.svgUrl,
            );
            lateralLeft = BodyMapTemplateEntity.create({
                id: leftSpecificRow.id ?? null,
                view: BodyTemplateView.LATERAL,
                mirrored: sharesSameSvgAsRight,
                svgUrl: leftSpecificRow.svgUrl,
            });
        } else {
            lateralLeft = BodyMapTemplateEntity.create({
                id: genericLateralRow?.id ?? null,
                view: BodyTemplateView.LATERAL,
                mirrored: true,
                svgUrl:
                    genericLateralRow?.svgUrl ??
                    BodyMapTemplatePolicy.buildFallbackSvgUrl(rawSpecies, BodyTemplateView.LATERAL),
            });
        }

        const dorsal = BodyMapTemplateEntity.create({
            id: dorsalRow?.id ?? null,
            view: BodyTemplateView.DORSAL,
            mirrored: false,
            svgUrl:
                dorsalRow?.svgUrl ??
                BodyMapTemplatePolicy.buildFallbackSvgUrl(rawSpecies, BodyTemplateView.DORSAL),
        });

        return {
            [BodyView.LATERAL_RIGHT]: lateralRight,
            [BodyView.LATERAL_LEFT]: lateralLeft,
            [BodyView.DORSAL]: dorsal,
        };
    }
}
