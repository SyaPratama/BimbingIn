<?php

namespace App\Enums;

enum DocumentStage: string
{
    case Proposal = 'proposal';
    case Bab1 = 'bab_1';
    case Bab2 = 'bab_2';
    case Bab3 = 'bab_3';
    case Bab4 = 'bab_4';
    case Bab5 = 'bab_5';
    case FullDraft = 'full_draft';
    case RevisiSidang = 'revisi_sidang';
}
