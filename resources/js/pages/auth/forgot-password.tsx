import { Form, Head, Link } from '@inertiajs/react';
import { CheckCircle2, LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { login } from '@/routes';
import { email } from '@/routes/password';

const HELP_STEPS = [
    {
        step: 1,
        title: 'Gunakan email kampus aktif',
        description: 'Pastikan alamat berakhiran @student.uty.ac.id.',
    },
    {
        step: 2,
        title: 'Minta tautan reset kata sandi',
        description: 'Kami kirim tautan ke email kampus; berlaku 60 menit.',
    },
    {
        step: 3,
        title: 'Hubungi admin prodi',
        description:
            'Jika email tidak masuk atau akun belum aktif di SIAKAD.',
    },
];

export default function ForgotPassword({ status }: { status?: string }) {
    const loginHref = login().url;

    return (
        <>
            <Head title="Bantuan akun" />
            <StudentSubpageFrame>
                <StudentAppBar
                    title={status ? 'Tautan reset dikirim' : 'Bantuan akun'}
                    backHref={loginHref}
                />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-8">
                    {status ? (
                        <section className="flex flex-col items-center gap-4 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-7 text-center">
                            <span className="flex size-16 items-center justify-center rounded-full bg-[#E6F4EC] text-[#146C43]">
                                <CheckCircle2
                                    aria-hidden="true"
                                    className="size-8"
                                />
                            </span>
                            <div className="flex flex-col gap-1">
                                <h2 className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                                    Tautan reset dikirim
                                </h2>
                                <p
                                    role="status"
                                    className="text-sm leading-5 text-[#46566B]"
                                >
                                    {status}
                                </p>
                            </div>
                            <Link
                                href={loginHref}
                                className="mt-1 flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                            >
                                Kembali ke halaman masuk
                            </Link>
                        </section>
                    ) : (
                        <>
                            <p className="text-sm leading-5 text-[#46566B]">
                                Tidak bisa masuk atau butuh bantuan akun kampus?
                                Ikuti langkah berikut.
                            </p>

                            <section className="flex flex-col gap-4 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                {HELP_STEPS.map((item) => (
                                    <div
                                        key={item.step}
                                        className="flex items-start gap-3"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy-050 text-xs leading-4 font-semibold text-navy-800"
                                        >
                                            {item.step}
                                        </span>
                                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                {item.title}
                                            </h2>
                                            <p className="text-xs leading-4 text-[#5A6A80]">
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </section>

                            <section className="flex flex-col gap-1.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                <h2 className="text-[15px] leading-6 font-semibold text-[#101B2D]">
                                    Akun dibuat dari data SIAKAD
                                </h2>
                                <p className="text-sm leading-5 text-[#46566B]">
                                    Perubahan data akademik mengikuti SIAKAD
                                    kampus.
                                </p>
                            </section>

                            <Form
                                {...email.form()}
                                className="flex flex-col gap-4"
                            >
                                {({ processing, errors }) => (
                                    <>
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
                                                autoComplete="email"
                                                autoFocus
                                                placeholder="nama@student.uty.ac.id"
                                                className="h-12 rounded-xl border border-[#C3CEDD] bg-white px-3.5 text-sm text-[#101B2D] shadow-none"
                                            />
                                            <InputError
                                                message={errors.email}
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={processing}
                                            data-test="email-password-reset-link-button"
                                            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 disabled:opacity-60"
                                        >
                                            {processing ? (
                                                <LoaderCircle className="size-4 animate-spin" />
                                            ) : null}
                                            Kirim tautan reset
                                        </button>

                                        <Link
                                            href={loginHref}
                                            className="flex h-12 w-full items-center justify-center rounded-full border border-[#C3CEDD] bg-white px-5 text-[15px] leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                        >
                                            Kembali ke halaman masuk
                                        </Link>
                                    </>
                                )}
                            </Form>
                        </>
                    )}
                </main>
            </StudentSubpageFrame>
        </>
    );
}
