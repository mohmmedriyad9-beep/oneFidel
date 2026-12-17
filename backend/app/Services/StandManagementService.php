<?php

namespace App\Services;

use App\Models\Merchant;
use App\Models\Stand;
use App\Models\StandAssignment;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StandManagementService
{
    public function __construct(
        private readonly AuditService $auditService
    ) {}

    /**
     * Generate N new physical stands in the pool inside a transaction.
     *
     * @return Collection<int, Stand>
     */
    public function createBatch(int $count, User $actor, ?string $ipAddress = null): Collection
    {
        return DB::transaction(function () use ($count, $actor, $ipAddress) {
            $nextNumber = $this->resolveNextStandNumber();
            $created = collect();

            for ($i = 0; $i < $count; $i++) {
                $standCode = sprintf('OF-%04d', $nextNumber + $i);

                $created->push(Stand::create([
                    'stand_code' => $standCode,
                    'status' => Stand::STATUS_AVAILABLE,
                    'assigned_merchant_id' => null,
                    'allocated_to_user_id' => null,
                    'assigned_at' => null,
                ]));
            }

            $this->auditService->log(
                actor: $actor,
                action: 'stands.batch_created',
                entity: Stand::class,
                newValues: [
                    'count' => $count,
                    'first_code' => $created->first()?->stand_code,
                    'last_code' => $created->last()?->stand_code,
                ],
                ipAddress: $ipAddress
            );

            return $created;
        });
    }

    /**
     * Create and assign a fresh stand to a merchant.
     */
    public function createNewForMerchant(
        Merchant $merchant,
        User $actor,
        ?string $ipAddress = null
    ): Stand {
        return DB::transaction(function () use ($merchant, $actor, $ipAddress) {
            $stand = $this->createBatch(1, $actor, $ipAddress)->firstOrFail();

            return $this->assignToMerchant(
                stand: $stand,
                merchant: $merchant,
                actor: $actor,
                notes: 'Nouveau stand créé lors de la création du commerçant',
                ipAddress: $ipAddress
            );
        });
    }

    /** Allocate a free stand from the admin pool to a commercial account. */
    public function allocateToCommercial(Stand $stand, User $commercial, User $actor, ?string $ipAddress = null): Stand
    {
        return DB::transaction(function () use ($stand, $commercial, $actor, $ipAddress) {
            $lockedStand = Stand::whereKey($stand->id)->lockForUpdate()->firstOrFail();
            if (!$commercial->isCommercial() || !$commercial->is_active || !$lockedStand->isAvailable() || $lockedStand->allocated_to_user_id !== null) {
                throw ValidationException::withMessages(['stands' => ['Un ou plusieurs stands ne sont plus disponibles.']]);
            }
            $lockedStand->update(['allocated_to_user_id' => $commercial->id]);
            $this->auditService->log(
                actor: $actor,
                action: 'stand.allocated_to_commercial',
                entity: $lockedStand,
                newValues: ['allocated_to_user_id' => $commercial->id],
                ipAddress: $ipAddress
            );
            return $lockedStand->load('allocatedTo');
        });
    }

    /**
     * Assign an available stand to an active merchant atomically.
     */
    public function assignToMerchant(
        Stand $stand,
        Merchant $merchant,
        User $actor,
        ?string $notes = null,
        ?string $ipAddress = null
    ): Stand {
        return DB::transaction(function () use ($stand, $merchant, $actor, $notes, $ipAddress) {
            /** @var Merchant $lockedMerchant */
            $lockedMerchant = Merchant::whereKey($merchant->id)->lockForUpdate()->firstOrFail();

            if (!in_array($lockedMerchant->status, [Merchant::STATUS_ACTIVE, Merchant::STATUS_PENDING_ACTIVATION], true)) {
                throw ValidationException::withMessages([
                    'merchant_id' => ['Le commerçant doit être actif pour recevoir un stand.'],
                ]);
            }

            if (Stand::where('assigned_merchant_id', $lockedMerchant->id)->exists()) {
                throw ValidationException::withMessages([
                    'merchant_id' => ['Ce commerçant a déjà un stand attribué. Libérez-le avant d’en attribuer un autre.'],
                ]);
            }

            /** @var Stand $lockedStand */
            $lockedStand = Stand::whereKey($stand->id)->lockForUpdate()->firstOrFail();

            if (!$lockedStand->isAvailable() || ($lockedStand->allocated_to_user_id !== null && (!$actor->isCommercial() || (int) $lockedStand->allocated_to_user_id !== (int) $actor->id))) {
                throw ValidationException::withMessages([
                    'stand' => ['Ce stand n’est pas disponible pour une attribution.'],
                ]);
            }

            $now = now();
            $oldValues = [
                'status' => $lockedStand->status,
                'assigned_merchant_id' => $lockedStand->assigned_merchant_id,
            ];

            $lockedStand->update([
                'status' => Stand::STATUS_ASSIGNED,
                'assigned_merchant_id' => $merchant->id,
                'allocated_to_user_id' => null,
                'assigned_at' => $now,
            ]);

            StandAssignment::create([
                'stand_id' => $lockedStand->id,
                'merchant_id' => $lockedMerchant->id,
                'assigned_by' => $actor->id,
                'assigned_at' => $now,
                'notes' => $notes,
            ]);

            $this->auditService->log(
                actor: $actor,
                action: 'stand.assigned',
                entity: $lockedStand,
                oldValues: $oldValues,
                newValues: [
                    'status' => Stand::STATUS_ASSIGNED,
                    'assigned_merchant_id' => $lockedMerchant->id,
                ],
                merchantId: $lockedMerchant->id,
                ipAddress: $ipAddress
            );

            return $lockedStand->load('assignedMerchant');
        });
    }

    /**
     * Unassign a stand from its merchant and return it to the available pool.
     */
    public function unassign(
        Stand $stand,
        User $actor,
        ?string $notes = null,
        ?string $ipAddress = null
    ): Stand {
        return DB::transaction(function () use ($stand, $actor, $notes, $ipAddress) {
            /** @var Stand $lockedStand */
            $lockedStand = Stand::whereKey($stand->id)->lockForUpdate()->firstOrFail();

            if ($lockedStand->status !== Stand::STATUS_ASSIGNED || $lockedStand->assigned_merchant_id === null) {
                throw ValidationException::withMessages([
                    'stand' => ['Ce stand n’est actuellement attribué à aucun commerçant.'],
                ]);
            }

            $previousMerchantId = $lockedStand->assigned_merchant_id;
            $now = now();

            $activeAssignment = StandAssignment::where('stand_id', $lockedStand->id)
                ->whereNull('unassigned_at')
                ->latest('assigned_at')
                ->first();

            if ($activeAssignment) {
                $activeAssignment->update([
                    'unassigned_by' => $actor->id,
                    'unassigned_at' => $now,
                    'notes' => $notes ?? $activeAssignment->notes,
                ]);
            }

            $lockedStand->update([
                'status' => Stand::STATUS_AVAILABLE,
                'assigned_merchant_id' => null,
                'allocated_to_user_id' => null,
                'assigned_at' => null,
            ]);

            $this->auditService->log(
                actor: $actor,
                action: 'stand.unassigned',
                entity: $lockedStand,
                oldValues: [
                    'status' => Stand::STATUS_ASSIGNED,
                    'assigned_merchant_id' => $previousMerchantId,
                ],
                newValues: [
                    'status' => Stand::STATUS_AVAILABLE,
                    'assigned_merchant_id' => null,
                ],
                merchantId: $previousMerchantId,
                ipAddress: $ipAddress
            );

            return $lockedStand;
        });
    }

    private function resolveNextStandNumber(): int
    {
        $latestCode = Stand::where('stand_code', 'like', 'OF-%')
            ->lockForUpdate()
            ->orderByDesc('id')
            ->value('stand_code');

        if (!$latestCode) {
            return 1001;
        }

        $numericPart = (int) substr($latestCode, 3);

        return max(1001, $numericPart + 1);
    }
}
