<?php

namespace App\Enums;

enum GuidanceType: string
{
    case Academic = 'akademik';
    case Thesis = 'skripsi';
    case Internship = 'kerja_praktik';
    case Mbkm = 'mbkm';
}
