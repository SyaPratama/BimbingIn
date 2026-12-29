import { Form, Head, Link } from '@inertiajs/react';
import loginInfoIcon from '@/assets/auth/login-info.svg';
import loginLogo from '@/assets/auth/login-logo.png';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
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
                            Jadwal, catatan, dan dokumen bimbingan dalam satu
                            tempat.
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
                                    {/* shortcut: SSO is visual-only until the auth flow adds its endpoint, wire it in the SSO implementation */}
                                    <Button
                                        type="button"
                                        className="h-12 w-full rounded-full px-[22px] py-3.5 text-[15px] leading-5 font-semibold text-white shadow-none"
                                    >
                                        Masuk dengan SSO kampus
                                    </Button>

                                    <div className="flex items-center gap-3">
                                        <span
                                            aria-hidden
                                            className="h-px flex-1 bg-border"
                                        />
                                        <span className="type-label-sm text-muted-foreground">
                                            atau email kampus
                                        </span>
                                        <span
                                            aria-hidden
                                            className="h-px flex-1 bg-border"
                                        />
                                    </div>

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
                                            className="h-12 rounded-md border border-border-strong bg-white px-[14px] py-0 text-[14px] leading-5 text-navy-900 shadow-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-[14px]"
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
                                            className="h-12 rounded-md border border-border-strong bg-white px-[14px] py-0 text-[14px] leading-5 text-navy-900 shadow-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-[14px]"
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
                                        variant="outline"
                                        disabled={processing}
                                        aria-busy={processing}
                                        data-test="login-button"
                                        className="h-[50px] w-full rounded-full border-border-strong bg-white px-[22px] py-3.5 text-[15px] leading-5 font-semibold text-navy-800 shadow-none hover:bg-white hover:text-navy-800"
                                    >
                                        {processing && <Spinner />}
                                        Masuk dengan email kampus
                                    </Button>

                                    <aside className="flex items-start gap-2.5 rounded-md bg-navy-050 p-3">
                                        <img
                                            src={loginInfoIcon}
                                            alt=""
                                            width={20}
                                            height={20}
                                            className="size-5 shrink-0"
                                        />
                                        <p className="type-label-sm text-navy-700">
                                            Akun dibuat dari data SIAKAD.
                                            Aktivasi lewat email kampus; tidak
                                            ada pendaftaran mandiri.
                                        </p>
                                    </aside>
                                </>
                            )}
                        </Form>
                    </section>

                    <footer className="type-label-sm flex items-center gap-1 px-6 pt-2 pb-5">
                        <span className="text-muted-foreground">
                            Butuh bantuan?
                        </span>
                        {/* shortcut: admin contact has no confirmed destination yet, wire it when available */}
                        <button
                            type="button"
                            className="type-label-sm-strong cursor-pointer rounded-sm text-navy-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                            Hubungi admin prodi
                        </button>
                    </footer>
                </div>
            </main>
        </>
    );
}

Login.layout = {
    title: 'Masuk ke portal bimbingan',
    description:
        'Masuk dengan SSO kampus atau email kampus untuk mengakses portal bimbingan.',
};
