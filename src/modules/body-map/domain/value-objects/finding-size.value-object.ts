import { InvalidFindingSizeException } from "../exceptions";

export class FindingSize {
    private readonly sizeCm: number | null;

    private constructor(sizeCm: number | null | undefined) {
        if (sizeCm === null || sizeCm === undefined) {
            this.sizeCm = null;
            return;
        }

        if (
            typeof sizeCm !== "number" ||
            Number.isNaN(sizeCm) ||
            !Number.isFinite(sizeCm) ||
            sizeCm <= 0 ||
            sizeCm >= 10000
        ) {
            throw new InvalidFindingSizeException();
        }

        this.sizeCm = Math.round(sizeCm * 10) / 10;
    }

    public static create(sizeCm: number | null | undefined): FindingSize {
        return new FindingSize(sizeCm);
    }

    public getValue(): number | null {
        return this.sizeCm;
    }
}
