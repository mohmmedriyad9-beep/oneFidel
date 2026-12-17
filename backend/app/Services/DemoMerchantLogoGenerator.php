<?php

namespace App\Services;

use Illuminate\Support\Str;

final class DemoMerchantLogoGenerator
{
    private const PALETTES = [
        ['#5B3DF5', '#19C37D', '#F3F0FF'], ['#0F766E', '#F59E0B', '#ECFDF5'],
        ['#BE185D', '#FB7185', '#FFF1F2'], ['#1D4ED8', '#38BDF8', '#EFF6FF'],
        ['#B45309', '#FBBF24', '#FFFBEB'], ['#7C3AED', '#2DD4BF', '#F5F3FF'],
        ['#166534', '#84CC16', '#F0FDF4'], ['#C2410C', '#FDBA74', '#FFF7ED'],
        ['#0E7490', '#67E8F9', '#ECFEFF'], ['#4338CA', '#C4B5FD', '#EEF2FF'],
    ];

    private const CATEGORY_LABELS = [
        'cafe' => 'CAFÉ', 'restaurant' => 'RESTAURANT', 'barbershop' => 'BARBER SHOP',
        'beauty_salon' => 'BEAUTÉ', 'clothing' => 'MODE', 'supermarket' => 'SUPERMARCHÉ',
        'car_wash' => 'LAVAGE AUTO', 'bakery' => 'BOULANGERIE', 'pastry_shop' => 'PÂTISSERIE',
        'gym' => 'FITNESS', 'pharmacy' => 'PARAPHARMACIE', 'bookstore' => 'LIBRAIRIE',
        'hotel' => 'HÔTEL & RIAD', 'electronics' => 'ÉLECTRONIQUE', 'florist' => 'FLEURISTE',
        'optical' => 'OPTIQUE', 'spa' => 'SPA & BIEN-ÊTRE', 'jewelry' => 'BIJOUTERIE',
        'fast_food' => 'RESTAURATION RAPIDE', 'toy_store' => 'JOUETS', 'grocery' => 'ÉPICERIE',
        'pet_store' => 'ANIMALERIE',
    ];

    /** Return a distinct square vector logo tailored to the merchant's category. */
    public static function svg(string $name, string $category): string
    {
        $paletteIndex = abs(crc32(Str::lower($name))) % count(self::PALETTES);
        [$primary, $accent, $soft] = self::PALETTES[$paletteIndex];
        $categoryLabel = htmlspecialchars(self::CATEGORY_LABELS[$category] ?? 'COMMERCE', ENT_QUOTES | ENT_XML1, 'UTF-8');
        $nameLines = self::wrapName($name);
        $nameMarkup = '';
        $firstNameY = count($nameLines) > 1 ? 178 : 190;
        foreach ($nameLines as $index => $line) {
            $safeLine = htmlspecialchars($line, ENT_QUOTES | ENT_XML1, 'UTF-8');
            $nameMarkup .= '<text x="128" y="' . ($firstNameY + ($index * 16)) . '" text-anchor="middle" fill="#171717" font-family="Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="-.2">' . $safeLine . '</text>';
        }
        $categoryY = max(214, $firstNameY + count($nameLines) * 16 + 7);
        $icon = self::icon($category);

        return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">'
            . '<defs><linearGradient id="paper" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#FFFFFF"/><stop offset="1" stop-color="' . $soft . '"/></linearGradient></defs>'
            . '<rect x="7" y="7" width="242" height="242" rx="58" fill="url(#paper)" stroke="' . $primary . '" stroke-opacity=".12" stroke-width="2"/>'
            . '<circle cx="128" cy="88" r="64" fill="' . $primary . '" fill-opacity=".08"/>'
            . '<circle cx="205" cy="48" r="5" fill="' . $accent . '"/><path d="M43 57h12m-6-6v12" stroke="' . $accent . '" stroke-width="3" stroke-linecap="round"/>'
            . '<g transform="translate(78 38) scale(1.56)" fill="none" stroke="' . $primary . '" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'
            . str_replace('__ACCENT__', $accent, $icon)
            . '</g>'
            . '<path d="M51 164h154" stroke="' . $primary . '" stroke-opacity=".16" stroke-width="2" stroke-linecap="round"/>'
            . $nameMarkup
            . '<text x="128" y="' . $categoryY . '" text-anchor="middle" fill="' . $primary . '" font-family="Arial, sans-serif" font-size="9" font-weight="700" letter-spacing="1.3">' . $categoryLabel . '</text>'
            . '<path d="M94 237h68" stroke="' . $accent . '" stroke-width="3" stroke-linecap="round"/>'
            . '</svg>';
    }

    /** @return list<string> */
    private static function wrapName(string $name): array
    {
        $words = preg_split('/\s+/', trim($name), -1, PREG_SPLIT_NO_EMPTY) ?: ['Commerce'];
        $lines = [];
        $line = '';
        foreach ($words as $word) {
            $candidate = $line === '' ? $word : $line . ' ' . $word;
            if ($line !== '' && Str::length($candidate) > 19) {
                $lines[] = $line;
                $line = $word;
            } else {
                $line = $candidate;
            }
        }
        if ($line !== '') $lines[] = $line;
        if (count($lines) > 3) {
            $lines = [$lines[0], implode(' ', array_slice($lines, 1, -1)), $lines[array_key_last($lines)]];
        }
        return $lines;
    }

    private static function icon(string $category): string
    {
        return match ($category) {
            'cafe' => '<path d="M13 25h31v15a9 9 0 0 1-9 9H22a9 9 0 0 1-9-9z"/><path d="M44 29h4a6 6 0 0 1 0 12h-4M10 53h39"/><path d="M20 18c-3-4 3-5 0-9M31 18c-3-4 3-5 0-9M42 18c-3-4 3-5 0-9" stroke="__ACCENT__"/>',
            'restaurant', 'fast_food' => '<path d="M12 37h40M15 37a17 17 0 0 1 34 0M19 44h26M23 50h18"/><path d="M18 20h28M23 14v6m9-8v8m9-6v6" stroke="__ACCENT__"/><circle cx="32" cy="32" r="2" fill="__ACCENT__"/>',
            'barbershop' => '<circle cx="18" cy="17" r="6"/><circle cx="18" cy="47" r="6"/><path d="m23 21 25 22M23 43l25-22M31 29l8 8"/><path d="M42 12v40m-5-36 10 6-10 6 10 6-10 6 10 6" stroke="__ACCENT__"/>',
            'beauty_salon' => '<path d="M32 12c-2 10-6 13-16 14 10 2 14 6 16 16 2-10 6-14 16-16-10-1-14-5-16-14z"/><path d="M16 43c6-6 10-6 16 0s10 6 16 0"/><circle cx="32" cy="32" r="24" stroke="__ACCENT__" stroke-dasharray="2 5"/>',
            'clothing' => '<path d="m21 16 11-5 11 5 10 8-7 8-6-4v23H20V28l-6 4-7-8z"/><path d="m25 14 7 8 7-8" stroke="__ACCENT__"/><path d="M32 22v24" stroke="__ACCENT__"/>',
            'supermarket', 'grocery' => '<path d="M10 24h44l-5 28H17z"/><path d="m14 24-4-10h-5M19 31h27M21 39h23"/><path d="M25 23c-4-8 2-13 8-13 6 0 10 5 7 13" stroke="__ACCENT__"/><path d="M33 10v-4" stroke="__ACCENT__"/>',
            'car_wash' => '<path d="m10 37 5-14a6 6 0 0 1 6-4h22a6 6 0 0 1 6 4l5 14v11H10z"/><path d="M16 37h32M19 28h28M16 48v5m32-5v5"/><circle cx="19" cy="42" r="3" fill="__ACCENT__"/><circle cx="45" cy="42" r="3" fill="__ACCENT__"/><path d="M20 12c-3-4 3-5 0-9m12 9c-3-4 3-5 0-9m12 9c-3-4 3-5 0-9" stroke="__ACCENT__"/>',
            'bakery' => '<path d="M10 42c0-14 10-25 22-25s22 11 22 25v7H10z"/><path d="M19 39c3 2 5 2 8 0m3-13c3 2 5 2 8 0m3 13c3 2 5 2 8 0" stroke="__ACCENT__"/><path d="M23 16c1-4 4-6 8-7m4 7c1-4 4-6 8-7"/>',
            'pastry_shop' => '<path d="M11 31h42l-4 20H15z"/><path d="M13 31c0-5 5-7 9-5 1-6 8-8 12-4 5-5 14-1 14 6 4 0 6 2 6 3"/><path d="M31 15c-5-4 3-7 0-11" stroke="__ACCENT__"/><circle cx="31" cy="32" r="3" fill="__ACCENT__"/>',
            'gym' => '<path d="M9 25v14m7-20v26m32-20v14m-7-20v26M16 32h32"/><path d="M25 24v16m14-16v16" stroke="__ACCENT__"/>',
            'pharmacy' => '<path d="M23 11h18v12h12v18H41v12H23V41H11V23h12z"/><path d="M32 24v16m-8-8h16" stroke="__ACCENT__"/><circle cx="32" cy="32" r="25"/>',
            'bookstore' => '<path d="M9 16c10-3 17-1 23 4 6-5 13-7 23-4v33c-10-3-17-1-23 4-6-5-13-7-23-4z"/><path d="M32 20v33M15 25c5-1 9 0 12 2m-12 7c5-1 9 0 12 2m13-9c4-2 8-3 12-2m-12 11c4-2 8-3 12-2" stroke="__ACCENT__"/>',
            'hotel' => '<path d="M13 53V15h38v38M8 53h48M20 24h6m8 0h6m8 0h2M20 33h6m8 0h6m8 0h2M22 53V42h20v11"/><path d="M29 42v11m8-11v11" stroke="__ACCENT__"/>',
            'electronics' => '<rect x="18" y="8" width="28" height="48" rx="5"/><path d="M24 15h16v29H24zM28 50h8"/><path d="M8 22h7m-7 10h7m34-10h7m-7 10h7" stroke="__ACCENT__"/>',
            'florist' => '<path d="M32 32c-10-8-4-19 0-20 4 1 10 12 0 20zm0 0c8-10 19-4 20 0-1 4-12 10-20 0zm0 0c10 8 4 19 0 20-4-1-10-12 0-20zm0 0c-8 10-19 4-20 0 1-4 12-10 20 0z"/><circle cx="32" cy="32" r="5" fill="__ACCENT__"/><path d="M32 37v15m0-5c-7-5-12-4-14-3m14-3c6-6 11-6 14-5" stroke="__ACCENT__"/>',
            'optical' => '<path d="M8 28h7l4 16a8 8 0 0 0 15 1l4-16h3l4 16a8 8 0 0 0 15-1l4-16h7"/><path d="M23 26h18m-5 6h-7" stroke="__ACCENT__"/>',
            'spa' => '<path d="M32 53c-1-21 7-35 23-44 2 23-5 39-23 44z"/><path d="M32 53C31 34 23 21 9 15c-1 20 7 34 23 38z"/><path d="M19 28c6 7 10 15 13 25m16-26c-7 7-12 16-16 26" stroke="__ACCENT__"/>',
            'jewelry' => '<path d="m11 23 10-12h22l10 12-21 31z"/><path d="m11 23 21 1 21-1M21 11l11 13 11-13M21 24l11 30 11-30" stroke="__ACCENT__"/><path d="M32 5v4m25 13h-4"/>',
            'toy_store' => '<path d="M12 29 32 11l20 18-20 24z"/><path d="M32 11v42m-20-24h40"/><circle cx="32" cy="31" r="6" fill="__ACCENT__"/><path d="M10 53c8 5 13 5 22 0 9 5 14 5 22 0" stroke="__ACCENT__"/>',
            'pet_store' => '<path d="M18 33c-6 2-9 7-8 13 1 7 8 10 22 10s21-3 22-10c1-6-2-11-8-13-4 6-8 8-14 8s-10-2-14-8z"/><ellipse cx="15" cy="22" rx="6" ry="8" transform="rotate(-28 15 22)"/><ellipse cx="28" cy="16" rx="6" ry="8" transform="rotate(-8 28 16)"/><ellipse cx="41" cy="16" rx="6" ry="8" transform="rotate(8 41 16)"/><ellipse cx="53" cy="22" rx="6" ry="8" transform="rotate(28 53 22)"/><path d="M24 45c5-4 11-4 16 0" stroke="__ACCENT__"/>',
            default => '<path d="M12 18h40v34H12zM22 18V9h20v9"/><path d="M21 33h22m-18 8h14" stroke="__ACCENT__"/>',
        };
    }
}
