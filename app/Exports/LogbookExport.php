<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;

/** @implements FromCollection<int, list<string|null>> */
class LogbookExport implements FromCollection, ShouldAutoSize, WithHeadings
{
    /** @param array<int, array<string, mixed>> $rows */
    public function __construct(private readonly array $rows) {}

    /** @return Collection<int, list<string|null>> */
    public function collection(): Collection
    {
        $result = [];

        foreach ($this->rows as $row) {
            $result[] = array_map(
                static fn (mixed $value): ?string => $value === null ? null : (string) $value,
                array_values($row),
            );
        }

        return collect($result);
    }

    /** @return list<string> */
    public function headings(): array
    {
        return [
            'Mahasiswa',
            'NIM',
            'Peran Pembimbing',
            'Topik',
            'Jadwal',
            'Status Sesi',
            'Status Verifikasi',
            'Ringkasan Diskusi',
            'Rencana Tindak Lanjut',
            'Umpan Balik Dosen',
            'Dikirim Pada',
            'Diverifikasi Pada',
        ];
    }
}
