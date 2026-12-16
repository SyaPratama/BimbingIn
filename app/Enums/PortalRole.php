<?php

namespace App\Enums;

enum PortalRole: string
{
    case Mahasiswa = 'mahasiswa';
    case Dosen = 'dosen';
    case Admin = 'admin';

    public function isStudent(): bool
    {
        return $this === self::Mahasiswa;
    }

    public function isLecturer(): bool
    {
        return $this === self::Dosen;
    }

    public function isAdmin(): bool
    {
        return $this === self::Admin;
    }
}
