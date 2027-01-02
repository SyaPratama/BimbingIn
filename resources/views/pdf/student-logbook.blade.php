<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Logbook Bimbingan Mahasiswa</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 9px; color: #111827; }
        h1 { font-size: 16px; margin: 0 0 4px; color: #0B1F3A; }
        .meta { color: #4b5563; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #d1d5db; padding: 4px; vertical-align: top; text-align: left; }
        th { background: #f1f5fb; color: #0B1F3A; font-size: 8px; }
        .verify { margin-top: 12px; }
        .verify img { width: 70px; height: 70px; }
        .checksum { font-family: DejaVu Sans Mono, monospace; font-size: 6px; word-break: break-all; }
    </style>
</head>
<body>
    <h1>Logbook Bimbingan Mahasiswa — Portal Bimbingan UTY</h1>
    <div class="meta">
        Mahasiswa: {{ $student->name }} &middot; NIM: {{ $student->identity_number ?? '-' }} &middot;
        Prodi: {{ $student->department ?? '-' }} &middot; Dibuat: {{ $generatedAt }}
    </div>
    <table>
        <thead>
        <tr>
            <th>No</th>
            <th>Dosen Pembimbing</th>
            <th>Peran</th>
            <th>Topik</th>
            <th>Jadwal</th>
            <th>Sesi</th>
            <th>Verifikasi</th>
            <th>Ringkasan</th>
            <th>Tindak Lanjut</th>
            <th>Arahan Dosen</th>
        </tr>
        </thead>
        <tbody>
        @forelse ($rows as $index => $row)
            <tr>
                <td>{{ $index + 1 }}</td>
                <td>{{ $row['lecturer_name'] }}</td>
                <td>{{ $row['role_type'] }}</td>
                <td>{{ $row['topic'] }}</td>
                <td>{{ $row['scheduled_at'] }}</td>
                <td>{{ $row['session_status'] }}</td>
                <td>{{ $row['verification_status'] ?? 'belum ada catatan' }}</td>
                <td>{{ $row['discussion_summary'] ?? '-' }}</td>
                <td>{{ $row['next_action_plan'] ?? '-' }}</td>
                <td>{{ $row['lecturer_feedback'] ?? '-' }}</td>
            </tr>
        @empty
            <tr><td colspan="10">Belum ada data logbook bimbingan.</td></tr>
        @endforelse
        </tbody>
    </table>
    <div class="verify">
        <img src="{{ $qrCode }}" alt="QR verifikasi logbook">
        <div>Pindai QR atau cocokkan checksum berikut untuk memverifikasi keaslian logbook:</div>
        <div class="checksum">sha256:{{ $checksum }}</div>
    </div>
</body>
</html>
