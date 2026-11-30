import { UserRole } from "@user/domain/enums";
import { BodyFindingEntity } from "../entities";

export interface BodyMapActorContext {
    userId: string;
    role: UserRole | string;
    veterinarianId?: string | null;
    clinicId?: string | null;
    ownerId?: string | null;
}

export interface PetAccessTarget {
    id: string;
    ownerId: string;
    clinicId: string;
}

export class BodyMapAccessPolicy {
    /**
     * Veterinarian: can read only if they belong to the pet's clinic.
     * Owner: can read only if the pet belongs to them.
     */
    static canReadPetBodyMap(actor: BodyMapActorContext, pet: PetAccessTarget): boolean {
        if (actor.role === UserRole.VETERINARIAN) {
            return Boolean(actor.veterinarianId && actor.clinicId && actor.clinicId === pet.clinicId);
        }

        if (actor.role === UserRole.OWNER) {
            return Boolean(actor.ownerId && actor.ownerId === pet.ownerId);
        }

        return false;
    }

    /**
     * Only a Veterinarian belonging to the pet's clinic can create, edit, follow-up, or manage photos.
     * Owners must never be allowed to mutate body findings.
     */
    static canMutatePetBodyFindings(actor: BodyMapActorContext, pet: PetAccessTarget): boolean {
        if (actor.role !== UserRole.VETERINARIAN) {
            return false;
        }

        return Boolean(actor.veterinarianId && actor.clinicId && actor.clinicId === pet.clinicId);
    }

    /**
     * Owners only ever see findings with ownerReadable: true.
     */
    static mustFilterOwnerReadable(actor: BodyMapActorContext): boolean {
        return actor.role === UserRole.OWNER;
    }

    /**
     * Checks whether the actor can read a specific finding (enforcing clinic/ownership + ownerReadable).
     */
    static canReadFinding(
        actor: BodyMapActorContext,
        pet: PetAccessTarget,
        finding: BodyFindingEntity,
    ): boolean {
        if (!BodyMapAccessPolicy.canReadPetBodyMap(actor, pet)) {
            return false;
        }

        if (BodyMapAccessPolicy.mustFilterOwnerReadable(actor) && !finding.isOwnerReadable()) {
            return false;
        }

        return true;
    }
}
