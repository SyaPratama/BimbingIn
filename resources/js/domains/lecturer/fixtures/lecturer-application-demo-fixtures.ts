export type LecturerApplicationDemoStatus = 'pending' | 'accepted' | 'rejected';

export type LecturerApplicationDemoFixture = {
    id: string;
    studentName: string;
    initials: string;
    department: string;
    cohort: string;
    identityNumber: string;
    semester: number;
    title: string;
    submittedAt: string;
    replyBy: string;
    topicOverview: string;
    reasonForLecturer: string;
    proposalName: string;
    proposalSize: string;
    submittedAgo: string;
    replyDeadlineDate: string;
    replyDeadlineDays: string;
    status: LecturerApplicationDemoStatus;
    rejectionReason?: string;
    suggestion?: string;
};

export const lecturerApplicationDemoFixtures: LecturerApplicationDemoFixture[] =
    [
        {
            id: 'application-rina',
            studentName: 'Rina Prasetya',
            initials: 'RP',
            department: 'Informatika',
            cohort: '2022',
            identityNumber: '5210419001',
            semester: 7,
            title: 'Aplikasi Peminjaman Alat Laboratorium Berbasis Web',
            submittedAt: '14 Sep 2026',
            replyBy: '17 Sep',
            topicOverview:
                'Peminjaman alat laboratorium masih dicatat di buku, sehingga stok dan keterlambatan sulit dipantau. Penelitian ini merancang aplikasi web untuk pengajuan, persetujuan, dan pengembalian alat, lalu menguji kemudahan penggunaannya.',
            reasonForLecturer:
                'Topik saya sesuai dengan bidang rekayasa perangkat lunak dan pengujian sistem yang Bapak ampu.',
            proposalName: 'proposal-awal-rina.pdf',
            proposalSize: '0,8 MB',
            submittedAgo: '2 hari lalu',
            replyDeadlineDate: 'Kamis, 17 September 2026',
            replyDeadlineDays: '3 hari kerja sejak dikirim',
            status: 'pending',
        },
        {
            id: 'application-yoga',
            studentName: 'Yoga Saputra',
            initials: 'YS',
            department: 'Informatika',
            cohort: '2022',
            identityNumber: '5210419036',
            semester: 7,
            title: 'Sistem Antrean Layanan Administrasi Kampus',
            submittedAt: '15 Sep 2026',
            replyBy: '18 Sep',
            topicOverview:
                'Sistem antrean digital untuk membantu mahasiswa memantau waktu tunggu dan mengurangi penumpukan pada layanan administrasi kampus.',
            reasonForLecturer:
                'Saya ingin mengembangkan aplikasi layanan kampus dengan alur yang mudah digunakan.',
            proposalName: 'proposal-yoga.pdf',
            proposalSize: '1,1 MB',
            submittedAgo: '1 hari lalu',
            replyDeadlineDate: 'Jumat, 18 September 2026',
            replyDeadlineDays: '3 hari kerja sejak dikirim',
            status: 'pending',
        },
        {
            id: 'application-intan',
            studentName: 'Intan Permata',
            initials: 'IP',
            department: 'Informatika',
            cohort: '2022',
            identityNumber: '5210419044',
            semester: 7,
            title: 'Pengujian Otomatis pada Aplikasi Perpustakaan',
            submittedAt: '15 Sep 2026',
            replyBy: '18 Sep',
            topicOverview:
                'Evaluasi penerapan pengujian otomatis untuk meningkatkan keandalan aplikasi layanan perpustakaan.',
            reasonForLecturer:
                'Saya tertarik mendalami kualitas perangkat lunak dan pengujian aplikasi.',
            proposalName: 'proposal-intan.pdf',
            proposalSize: '0,9 MB',
            submittedAgo: '1 hari lalu',
            replyDeadlineDate: 'Jumat, 18 September 2026',
            replyDeadlineDays: '3 hari kerja sejak dikirim',
            status: 'pending',
        },
        {
            id: 'application-fajar',
            studentName: 'Fajar Nugroho',
            initials: 'FN',
            department: 'Informatika',
            cohort: '2022',
            identityNumber: '5210419011',
            semester: 7,
            title: 'Aplikasi Inventaris Toko Berbasis Web',
            submittedAt: '8 Sep 2026',
            replyBy: '9 Sep',
            topicOverview:
                'Aplikasi untuk mencatat stok dan transaksi inventaris toko secara terpusat.',
            reasonForLecturer:
                'Saya ingin membangun solusi web yang membantu pencatatan inventaris.',
            proposalName: 'proposal-fajar.pdf',
            proposalSize: '1,0 MB',
            submittedAgo: '8 hari lalu',
            replyDeadlineDate: 'Rabu, 9 September 2026',
            replyDeadlineDays: '1 hari kerja sejak dikirim',
            status: 'accepted',
        },
        {
            id: 'application-laras',
            studentName: 'Laras Wulandari',
            initials: 'LW',
            department: 'Informatika',
            cohort: '2022',
            identityNumber: '5210419029',
            semester: 7,
            title: 'Klasifikasi Citra Daun Tanaman Obat',
            submittedAt: '7 Sep 2026',
            replyBy: '8 Sep',
            topicOverview:
                'Klasifikasi citra daun tanaman obat menggunakan pembelajaran mesin.',
            reasonForLecturer:
                'Saya ingin melakukan penelitian pada pengolahan citra.',
            proposalName: 'proposal-laras.pdf',
            proposalSize: '1,2 MB',
            submittedAgo: '9 hari lalu',
            replyDeadlineDate: 'Selasa, 8 September 2026',
            replyDeadlineDays: '1 hari kerja sejak dikirim',
            status: 'rejected',
            rejectionReason: 'Topik di luar bidang saya',
            suggestion:
                'Topik ini lebih dekat ke bidang interaksi manusia-komputer. Coba ajukan ke Bu Maya Anggraini.',
        },
    ];

export const lecturerApplicationDemoRejectionReasons = [
    'Topik di luar bidang saya',
    'Topik perlu diperjelas',
    'Kuota bimbingan sudah penuh',
] as const;

export const lecturerApplicationDemoInitialCapacity = {
    occupied: 10,
    total: 12,
};

export const lecturerApplicationDemoDateLabel = 'RABU, 16 SEPTEMBER 2026';
export const lecturerApplicationDemoMessagePlaceholder =
    'Contoh: siapkan rumusan masalah untuk pertemuan pertama.';
export const lecturerApplicationDemoDefaultRejectionSuggestion =
    'Topik ini lebih dekat ke bidang interaksi manusia-komputer. Coba ajukan ke Bu Maya Anggraini.';
