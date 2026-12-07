<?php

namespace Tests\Unit;

use App\Models\LoyaltyProgram;
use PHPUnit\Framework\TestCase;

class LoyaltyProgramTest extends TestCase
{
    public function test_points_calculation_uses_floor_with_no_decimals(): void
    {
        $program = new LoyaltyProgram([
            'mode' => LoyaltyProgram::MODE_POINTS,
            'points_dh_unit' => 10,
            'points_per_unit' => 1,
        ]);

        $this->assertSame(0, $program->calculatePoints(9));
        $this->assertSame(1, $program->calculatePoints(10));
        $this->assertSame(1, $program->calculatePoints(19.99));
        $this->assertSame(2, $program->calculatePoints(20));
        $this->assertSame(2, $program->calculatePoints(25));
    }

    public function test_tampons_program_returns_zero_points(): void
    {
        $program = new LoyaltyProgram([
            'mode' => LoyaltyProgram::MODE_TAMPONS,
            'tampons_target' => 8,
        ]);

        $this->assertSame(0, $program->calculatePoints(100));
    }
}
