import { InvalidBodyCoordinatesException } from "../exceptions";

export class NormalizedCoordinates {
    private readonly x: number;
    private readonly y: number;

    private constructor(x: number, y: number) {
        if (
            typeof x !== "number" ||
            typeof y !== "number" ||
            Number.isNaN(x) ||
            Number.isNaN(y) ||
            !Number.isFinite(x) ||
            !Number.isFinite(y) ||
            x < 0 ||
            x > 1 ||
            y < 0 ||
            y > 1
        ) {
            throw new InvalidBodyCoordinatesException();
        }

        this.x = Math.round(x * 10000) / 10000;
        this.y = Math.round(y * 10000) / 10000;
    }

    public static create(x: number, y: number): NormalizedCoordinates {
        return new NormalizedCoordinates(x, y);
    }

    public getX(): number {
        return this.x;
    }

    public getY(): number {
        return this.y;
    }
}
