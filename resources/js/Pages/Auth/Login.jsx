import { Head, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';
import { Card } from '../../Components/ui/Card';
import { Input, Label } from '../../Components/ui/Input';

export default function Login({ demoCredentials = null }) {
    const [theme, setTheme] = useState('dark');
    const { data, setData, post, processing, errors } = useForm({
        email: demoCredentials?.email || '',
        password: demoCredentials?.password || '',
        remember: true,
    });

    useEffect(() => {
        if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
    }, [theme]);

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <>
            <Head title="Login - MLBB Broadcast Studio" />
            <div className="flex min-h-screen flex-col bg-[var(--bg)] p-5 text-[var(--text)]">
                <header className="mx-auto flex w-full max-w-[1080px] items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--primary-bg)] text-xs font-extrabold text-[var(--primary-fg)]">
                            ML
                        </span>
                        <span className="text-sm font-bold tracking-tight">MLBB Broadcast Studio</span>
                    </div>
                    <Button size="sm" onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}>
                        Tema: {theme === 'dark' ? 'Dark' : 'Light'}
                    </Button>
                </header>

                <main className="flex flex-1 items-center justify-center py-6">
                    <Card className="w-full max-w-[400px] p-7">
                        <div className="mb-5">
                            <Badge className="mb-2.5">Operator Console</Badge>
                            <h1 className="m-0 text-xl font-bold tracking-tight">Masuk ke Broadcast Console</h1>
                            <p className="m-0 mt-1 text-[13px] text-[var(--text-muted)]">
                                Kelola Event, Tim, Roster, dan Live OBS Overlay dalam satu alur terstruktur.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
                            <div>
                                <Label htmlFor="login-email">Email Operator</Label>
                                <Input
                                    id="login-email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                />
                                {errors.email && (
                                    <p className="m-0 mt-1 text-xs font-medium text-[var(--red)]">{errors.email}</p>
                                )}
                            </div>

                            <div>
                                <Label htmlFor="login-password">Password</Label>
                                <Input
                                    id="login-password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                />
                                {errors.password && (
                                    <p className="m-0 mt-1 text-xs font-medium text-[var(--red)]">{errors.password}</p>
                                )}
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-muted)]">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                />
                                Ingat sesi operator di perangkat ini
                            </label>

                            {demoCredentials && (
                                <p className="m-0 rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
                                    Akun lokal terisi otomatis ({demoCredentials.email}).
                                </p>
                            )}

                            <Button type="submit" variant="primary" disabled={processing} className="mt-1 w-full">
                                {processing ? 'Memproses...' : 'Masuk ke Studio'}
                            </Button>
                        </form>
                    </Card>
                </main>
            </div>
        </>
    );
}
