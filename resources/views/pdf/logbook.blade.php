<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Logbook Bimbingan</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 9px; color: #111827; }
        h1 { font-size: 16px; margin: 0 0 4px; }
        .meta { color: #4b5563; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #d1d5db; padding: 4px; vertical-align: top; text-align: left; }
        th { background: #f3f4f6; font-size: 8px; }
        .verify { margin-top: 12px; }
        .verify img { width: 70px; height: 70px; }
        .checksum { font-family: DejaVu Sans Mono, monospace; font-size: 6px; word-break: break-all; }
    </style>
</head>
<body>
    <h1>Logbook Bimbingan Mahasiswa</h1>
    <div class="meta">
        Dosen: {{ $lecturer->name }} &middot; NIDN: {{ $lecturer->identity_number ?? '-' }} &middot;
        Dibuat: {{ $generatedAt }}
    </div>
    <table>
        <thead>
        <tr>
            <th>Mahasiswa</th>
            <th>NIM</th>
            <th>Peran</th>
            <th>Topik</th>
            <th>Jadwal</th>
            <th>Sesi</th>
            <th>Verifikasi</th>
            <th>Ringkasan</th>
            <th>Rencana</th>
            <th>Umpan Balik</th>
        </tr>
        </thead>
        <tbody>
        @forelse ($rows as $row)
            <tr>
                <td>{{ $row['student_name'] }}</td>
                <td>{{ $row['student_identity_number'] ?? '-' }}</td>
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
            <tr><td colspan="10">Belum ada data logbook.</td></tr>
        @endforelse
        </tbody>
    </table>
    <div class="verify">
        <img src="{{ $qrCode }}" alt="QR verifikasi logbook">
        <div>Pindai QR atau cocokkan checksum berikut untuk memverifikasi keaslian laporan:</div>
        <div class="checksum">sha256:{{ $checksum }}</div>
    </div>
</body>
</html>
