import { Form, Head, Link } from '@inertiajs/react';
import { AlertCircle, Check, Info } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TeamInvitationAlert from '@/components/team-invitation-alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { login } from '@/routes';
import { request as passwordRequestRoute } from '@/routes/password';
import { store } from '@/routes/register';
import type { TeamInvitationContext } from '@/types';

type Props = {
    passwordRules: string;
    teamInvitation?: TeamInvitationContext | null;
};

type RegisterStep = 1 | 2 | 3;

const STEP_TITLES: Record<RegisterStep, string> = {
    1: 'Daftar akun',
    2: 'Lengkapi profil',
    3: 'Buat kata sandi',
};

export default function Register({ passwordRules, teamInvitation }: Props) {
    const [step, setStep] = useState<RegisterStep>(1);
    const [nim, setNim] = useState('');
    const [emailValue, setEmailValue] = useState('');
    const [nameValue, setNameValue] = useState('');
    const [department, setDepartment] = useState('S1 Informatika');
    const [cohort, setCohort] = useState('2022');
    const [passwordValue, setPasswordValue] = useState('');
    const [confirmValue, setConfirmValue] = useState('');
    const [stepError, setStepError] = useState<string | null>(null);

    const loginHref = teamInvitation
        ? login.url({ query: { invitation: teamInvitation.code } })
        : login().url;

    const hasMinLen = passwordValue.length >= 8;
    const hasMixedCase =
        /[a-z]/.test(passwordValue) && /[A-Z]/.test(passwordValue);
    const hasDigit = /\d/.test(passwordValue);
    const passwordsMatch =
        passwordValue.length > 0 && passwordValue === confirmValue;

    const goToStep2 = () => {
        setStepError(null);
        if (!emailValue.trim()) {
            setStepError('Isi email kampus aktif terlebih dahulu.');
            return;
        }
        setStep(2);
    };

    const goToStep3 = () => {
        setStepError(null);
        if (!nameValue.trim()) {
            setStepError('Nama lengkap wajib diisi.');
            return;
        }
        setStep(3);
    };

    return (
        <>
            <Head title={STEP_TITLES[step]} />
            <StudentSubpageFrame>
                <StudentAppBar title={STEP_TITLES[step]} backHref={loginHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-8">
                    {teamInvitation ? (
                        <TeamInvitationAlert
                            invitation={teamInvitation}
                            action="Register"
                        />
                    ) : null}

                    <Form
                        {...store.form()}
                        resetOnSuccess={['password', 'password_confirmation']}
                        disableWhileProcessing
                        className="flex flex-col gap-4"
                    >
                        {({ processing, errors }) => {
                            const effectiveStep: RegisterStep = errors.email
                                ? 1
                                : step;
                            const profileStepErrors = [
                                errors.name,
                                errors.identity_number,
                                errors.department,
                            ].filter(Boolean);

                            return (
                                <>
                                    <div className="flex flex-col gap-2">
                                        <p className="text-xs leading-4 font-semibold text-navy-800">
                                            Langkah {effectiveStep} dari 3
                                        </p>
                                        <div className="grid grid-cols-3 gap-1.5">
                                            {[1, 2, 3].map((segment) => (
                                                <span
                                                    key={segment}
                                                    className={`h-1.5 rounded-full transition-colors ${
                                                        segment <= effectiveStep
                                                            ? 'bg-navy-800'
                                                            : 'bg-navy-100'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Hidden fields ensure Form posts values across steps */}
                                    {step !== 1 && !errors.email ? (
                                        <input
                                            type="hidden"
                                            name="email"
                                            value={emailValue}
                                        />
                                    ) : null}
                                    {step !== 1 ? (
                                        <input
                                            type="hidden"
                                            name="identity_number"
                                            value={nim}
                                        />
                                    ) : null}
                                    {step !== 2 ? (
                                        <>
                                            <input
                                                type="hidden"
                                                name="name"
                                                value={nameValue}
                                            />
                                            <input
                                                type="hidden"
                                                name="department"
                                                value={department}
                                            />
                                        </>
                                    ) : null}

                                    {errors.email ? (
                                        <>
                                            <div className="flex flex-col gap-1">
                                                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                                                    Email sudah terdaftar
                                                </h2>
                                                <p className="text-sm leading-5 text-[#46566B]">
                                                    Email kampus ini sudah punya
                                                    akun. Masuk dengan kata
                                                    sandimu, atau atur ulang
                                                    kata sandi bila lupa.
                                                </p>
                                            </div>

                                            <div
                                                role="alert"
                                                className="flex items-start gap-2.5 rounded-xl bg-[#FDECEC] p-3.5 text-xs leading-4 font-medium text-[#A3231B]"
                                            >
                                                <AlertCircle
                                                    aria-hidden="true"
                                                    className="mt-0.5 size-4 shrink-0"
                                                />
                                                <p>
                                                    Satu email kampus hanya
                                                    untuk satu akun mahasiswa.
                                                    Gunakan email lain atau
                                                    masuk ke akunmu.
                                                </p>
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="email"
                                                    className="text-xs leading-4 font-semibold text-[#46566B]"
                                                >
                                                    Email kampus
                                                </Label>
                                                <Input
                                                    id="email"
                                                    type="email"
                                                    name="email"
                                                    required
                                                    value={emailValue}
                                                    onChange={(event) =>
                                                        setEmailValue(
                                                            event.target.value,
                                                        )
                                                    }
                                                    aria-invalid="true"
                                                    className="h-12 rounded-xl border border-[#A3231B] bg-white px-3.5 text-sm shadow-none"
                                                />
                                                <InputError
                                                    message={errors.email}
                                                />
                                            </div>

                                            <Link
                                                href={loginHref}
                                                className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                            >
                                                Masuk ke portal
                                            </Link>

                                            <Link
                                                href={
                                                    passwordRequestRoute().url
                                                }
                                                className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 hover:bg-navy-050"
                                            >
                                                Butuh bantuan?
                                            </Link>
                                        </>
                                    ) : step === 1 ? (
                                        <>
                                            <div className="flex flex-col gap-1">
                                                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                                                    Daftar dengan email kampus
                                                </h2>
                                                <p className="text-sm leading-5 text-[#46566B]">
                                                    Isi NIM dan email kampus
                                                    aktifmu untuk mulai
                                                    menggunakan portal
                                                    bimbingan.
                                                </p>
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="nim"
                                                    className="text-xs leading-4 font-semibold text-[#46566B]"
                                                >
                                                    NIM
                                                </Label>
                                                <Input
                                                    id="nim"
                                                    type="text"
                                                    name="identity_number"
                                                    value={nim}
                                                    onChange={(event) =>
                                                        setNim(
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="Contoh: 5210419001"
                                                    className="h-12 rounded-xl border border-[#C3CEDD] bg-white px-3.5 text-sm shadow-none"
                                                />
                                                <InputError
                                                    message={
                                                        errors.identity_number
                                                    }
                                                />
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="email"
                                                    className="text-xs leading-4 font-semibold text-[#46566B]"
                                                >
                                                    Email kampus
                                                </Label>
                                                <Input
                                                    id="email"
                                                    type="email"
                                                    name="email"
                                                    required
                                                    autoComplete="email"
                                                    value={emailValue}
                                                    onChange={(event) =>
                                                        setEmailValue(
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="nama@student.uty.ac.id"
                                                    className="h-12 rounded-xl border border-[#C3CEDD] bg-white px-3.5 text-sm shadow-none"
                                                />
                                                <InputError
                                                    message={errors.email}
                                                />
                                            </div>

                                            <aside className="flex items-start gap-2.5 rounded-xl bg-[#EEF3F9] p-3.5 text-xs leading-4 text-[#46566B]">
                                                <Info
                                                    aria-hidden="true"
                                                    className="mt-0.5 size-4 shrink-0 text-navy-800"
                                                />
                                                <p>
                                                    Gunakan email kampus aktif
                                                    berakhiran
                                                    @student.uty.ac.id. Satu
                                                    email untuk satu akun.
                                                </p>
                                            </aside>

                                            {stepError ? (
                                                <p
                                                    role="alert"
                                                    className="text-xs font-medium text-[#A3231B]"
                                                >
                                                    {stepError}
                                                </p>
                                            ) : null}

                                            <button
                                                type="button"
                                                onClick={goToStep2}
                                                className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                            >
                                                Lanjutkan
                                            </button>

                                            <Link
                                                href={loginHref}
                                                data-test="team-invitation-login-link"
                                                className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 hover:bg-navy-050"
                                            >
                                                Sudah punya akun? Masuk
                                            </Link>
                                        </>
                                    ) : step === 2 ? (
                                        <>
                                            <div className="flex flex-col gap-1">
                                                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                                                    Lengkapi profil akademik
                                                </h2>
                                                <p className="text-sm leading-5 text-[#46566B]">
                                                    Periksa data yang akan
                                                    tampil di profil dan dikenal
                                                    dosen pembimbing.
                                                </p>
                                            </div>

                                            <div className="flex flex-col gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                                <div className="flex flex-col gap-1.5">
                                                    <Label
                                                        htmlFor="name"
                                                        className="text-xs leading-4 font-semibold text-[#46566B]"
                                                    >
                                                        Nama lengkap
                                                    </Label>
                                                    <Input
                                                        id="name"
                                                        type="text"
                                                        name="name"
                                                        required
                                                        autoFocus
                                                        autoComplete="name"
                                                        value={nameValue}
                                                        onChange={(event) =>
                                                            setNameValue(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        placeholder="Contoh: Rina Prasetya"
                                                        className="h-11 rounded-xl border border-[#C3CEDD] bg-white px-3.5 text-sm shadow-none"
                                                    />
                                                    <InputError
                                                        message={errors.name}
                                                    />
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div className="flex flex-col gap-1">
                                                        <Label
                                                            htmlFor="department"
                                                            className="text-xs leading-4 font-semibold text-[#46566B]"
                                                        >
                                                            Program studi
                                                        </Label>
                                                        <Input
                                                            id="department"
                                                            type="text"
                                                            name="department"
                                                            value={department}
                                                            onChange={(event) =>
                                                                setDepartment(
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="h-11 rounded-xl border border-[#C3CEDD] bg-white px-3 text-sm shadow-none"
                                                        />
                                                        <InputError
                                                            message={
                                                                errors.department
                                                            }
                                                        />
                                                    </div>
                                                    <div className="flex flex-col gap-1">
                                                        <Label
                                                            htmlFor="cohort"
                                                            className="text-xs leading-4 font-semibold text-[#46566B]"
                                                        >
                                                            Angkatan
                                                        </Label>
                                                        <Input
                                                            id="cohort"
                                                            type="text"
                                                            value={cohort}
                                                            onChange={(event) =>
                                                                setCohort(
                                                                    event.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="h-11 rounded-xl border border-[#C3CEDD] bg-white px-3 text-sm shadow-none"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="border-t border-[#DCE3EC] pt-2.5 text-xs leading-4 text-[#5A6A80]">
                                                    NIM: {nim || '—'} · Email:{' '}
                                                    {emailValue}
                                                </div>
                                            </div>

                                            {stepError ? (
                                                <p
                                                    role="alert"
                                                    className="text-xs font-medium text-[#A3231B]"
                                                >
                                                    {stepError}
                                                </p>
                                            ) : null}

                                            <button
                                                type="button"
                                                onClick={goToStep3}
                                                className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                            >
                                                Simpan profil
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setStep(1)}
                                                className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 hover:bg-navy-050"
                                            >
                                                Kembali ke pendaftaran
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <div className="flex flex-col gap-1">
                                                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                                                    Buat kata sandi
                                                </h2>
                                                <p className="text-sm leading-5 text-[#46566B]">
                                                    Dipakai saat kamu masuk
                                                    dengan email kampus.
                                                </p>
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="password"
                                                    className="text-xs leading-4 font-semibold text-[#46566B]"
                                                >
                                                    Kata sandi
                                                </Label>
                                                <PasswordInput
                                                    id="password"
                                                    required
                                                    autoComplete="new-password"
                                                    name="password"
                                                    value={passwordValue}
                                                    onChange={(event) =>
                                                        setPasswordValue(
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="Minimal 8 karakter"
                                                    passwordrules={
                                                        passwordRules
                                                    }
                                                    className="h-12 rounded-xl border border-[#C3CEDD] bg-white px-3.5 text-sm shadow-none"
                                                />
                                                <InputError
                                                    message={errors.password}
                                                />
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="password_confirmation"
                                                    className="text-xs leading-4 font-semibold text-[#46566B]"
                                                >
                                                    Ulangi kata sandi
                                                </Label>
                                                <PasswordInput
                                                    id="password_confirmation"
                                                    required
                                                    autoComplete="new-password"
                                                    name="password_confirmation"
                                                    value={confirmValue}
                                                    onChange={(event) =>
                                                        setConfirmValue(
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="Masukkan ulang kata sandi"
                                                    passwordrules={
                                                        passwordRules
                                                    }
                                                    className="h-12 rounded-xl border border-[#C3CEDD] bg-white px-3.5 text-sm shadow-none"
                                                />
                                                <InputError
                                                    message={
                                                        errors.password_confirmation
                                                    }
                                                />
                                            </div>

                                            <ul className="flex flex-col gap-1.5 text-xs leading-4">
                                                {[
                                                    {
                                                        ok: hasMinLen,
                                                        label: 'Minimal 8 karakter',
                                                    },
                                                    {
                                                        ok: hasMixedCase,
                                                        label: 'Ada huruf besar dan huruf kecil',
                                                    },
                                                    {
                                                        ok: hasDigit,
                                                        label: 'Ada angka',
                                                    },
                                                    {
                                                        ok: passwordsMatch,
                                                        label: 'Kedua kata sandi sama',
                                                    },
                                                ].map((rule) => (
                                                    <li
                                                        key={rule.label}
                                                        className={`flex items-center gap-2 ${
                                                            rule.ok
                                                                ? 'font-medium text-[#146C43]'
                                                                : 'text-[#5A6A80]'
                                                        }`}
                                                    >
                                                        <Check
                                                            aria-hidden="true"
                                                            className="size-3.5 shrink-0"
                                                        />
                                                        {rule.label}
                                                    </li>
                                                ))}
                                            </ul>

                                            {profileStepErrors.length > 0 ? (
                                                <div
                                                    role="alert"
                                                    className="flex flex-col gap-1 rounded-xl bg-[#FDECEC] p-3.5 text-xs leading-4 font-medium text-[#A3231B]"
                                                >
                                                    {profileStepErrors.map(
                                                        (msg) => (
                                                            <p key={msg}>
                                                                {msg}
                                                            </p>
                                                        ),
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setStep(
                                                                errors.identity_number
                                                                    ? 1
                                                                    : 2,
                                                            )
                                                        }
                                                        className="mt-1 self-start font-semibold underline"
                                                    >
                                                        Perbaiki data
                                                        pendaftaran
                                                    </button>
                                                </div>
                                            ) : null}

                                            <button
                                                type="submit"
                                                disabled={processing}
                                                data-test="register-user-button"
                                                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 disabled:opacity-60"
                                            >
                                                {processing ? (
                                                    <Spinner />
                                                ) : null}
                                                Buat akun
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setStep(2)}
                                                className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 hover:bg-navy-050"
                                            >
                                                Kembali ke profil
                                            </button>
                                        </>
                                    )}
                                </>
                            );
                        }}
                    </Form>
                </main>
            </StudentSubpageFrame>
        </>
    );
}
