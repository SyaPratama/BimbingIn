import { Form, Head, Link } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import loginLogo from '@/assets/auth/login-logo.png';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    return (
        <>
            <Head title="Masuk" />

            <main className="flex min-h-svh justify-center bg-background font-sans">
                <div className="flex w-full max-w-[390px] flex-col">
                    <div aria-hidden className="h-9 shrink-0" />

                    <section className="flex flex-col gap-4 px-6 pt-2 pb-3">
                        <div className="flex items-center gap-3">
                            <img
                                src={loginLogo}
                                alt=""
                                width={48}
                                height={48}
                                className="size-12 shrink-0 object-contain"
                            />
                            <div className="flex flex-col justify-center">
                                <p className="type-label-sm-strong text-navy-800">
                                    UNIVERSITAS TEKNOLOGI YOGYAKARTA
                                </p>
                                <p className="type-label-sm text-muted-foreground">
                                    Portal Bimbingan
                                </p>
                            </div>
                        </div>

                        <h1 className="type-heading-h1 text-navy-900">
                            Masuk ke portal bimbingan
                        </h1>

                        <p className="type-body-md text-text-secondary">
                            Ajukan pembimbing, jadwalkan sesi, dan catat
                            bimbingan dalam satu tempat.
                        </p>

                        {status && (
                            <p
                                role="status"
                                className="type-body-md text-success"
                            >
                                {status}
                            </p>
                        )}

                        <Form
                            {...store.form()}
                            resetOnSuccess={['password']}
                            className="flex flex-col gap-4"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <div className="flex flex-col gap-1.5">
                                        <Label
                                            htmlFor="email"
                                            className="type-label-sm-strong leading-4 text-text-secondary"
                                        >
                                            Email kampus
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            name="email"
                                            required
                                            autoComplete="email"
                                            placeholder="nama@student.uty.ac.id"
                                            aria-invalid={
                                                errors.email ? true : undefined
                                            }
                                            aria-describedby={
                                                errors.email
                                                    ? 'email-error'
                                                    : undefined
                                            }
                                            className="h-12 rounded-xl border border-border-strong bg-white px-[14px] py-0 text-[14px] leading-5 text-navy-900 shadow-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-[14px]"
                                        />
                                        <InputError
                                            id="email-error"
                                            message={errors.email}
                                            className="type-label-sm text-destructive"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <Label
                                            htmlFor="password"
                                            className="type-label-sm-strong leading-4 text-text-secondary"
                                        >
                                            Kata sandi
                                        </Label>
                                        <Input
                                            id="password"
                                            type="password"
                                            name="password"
                                            required
                                            autoComplete="current-password"
                                            placeholder="Masukkan kata sandi"
                                            aria-invalid={
                                                errors.password
                                                    ? true
                                                    : undefined
                                            }
                                            aria-describedby={
                                                errors.password
                                                    ? 'password-error'
                                                    : undefined
                                            }
                                            className="h-12 rounded-xl border border-border-strong bg-white px-[14px] py-0 text-[14px] leading-5 text-navy-900 shadow-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-[14px]"
                                        />
                                        <InputError
                                            id="password-error"
                                            message={errors.password}
                                            className="type-label-sm text-destructive"
                                        />
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            id="remember"
                                            name="remember"
                                            className="size-[18px] rounded-[5px] border-border-strong bg-white shadow-none"
                                        />
                                        <Label
                                            htmlFor="remember"
                                            className="type-body-md leading-5 text-text-secondary"
                                        >
                                            Ingat saya
                                        </Label>
                                        <span className="flex-1" />
                                        {canResetPassword && (
                                            <Link
                                                href={request()}
                                                className="type-body-md leading-5 font-semibold text-navy-700 hover:underline"
                                            >
                                                Lupa kata sandi?
                                            </Link>
                                        )}
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={processing}
                                        aria-busy={processing}
                                        data-test="login-button"
                                        className="h-12 w-full rounded-full bg-navy-800 px-[22px] py-3.5 text-[15px] leading-5 font-semibold text-white shadow-none hover:bg-navy-700"
                                    >
                                        {processing && <Spinner />}
                                        Masuk
                                    </Button>

                                    <aside className="flex items-start gap-2.5 rounded-xl bg-navy-050 p-3">
                                        <ShieldCheck
                                            aria-hidden="true"
                                            className="mt-0.5 size-5 shrink-0 text-navy-700"
                                        />
                                        <p className="type-label-sm text-navy-700">
                                            Mahasiswa mendaftar sendiri dengan
                                            email kampus. Akun dosen dibuat
                                            pengelola teknis.
                                        </p>
                                    </aside>
                                </>
                            )}
                        </Form>
                    </section>

                    <footer className="type-label-sm flex flex-col gap-3 px-6 pt-2 pb-6">
                        <div className="flex items-center justify-center gap-1 text-sm">
                            <span className="text-text-secondary">
                                Belum punya akun?
                            </span>
                            <Link
                                href={register()}
                                className="rounded-sm font-semibold text-navy-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                Daftar sekarang
                            </Link>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="text-muted-foreground">
                                Butuh bantuan?
                            </span>
                            <Link
                                href={request()}
                                className="type-label-sm-strong rounded-sm text-navy-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                Bantuan akun
                            </Link>
                        </div>
                    </footer>
                </div>
            </main>
        </>
    );
}

Login.layout = {
    title: 'Masuk ke portal bimbingan',
    description:
        'Masuk dengan email kampus untuk mengakses portal bimbingan.',
};
