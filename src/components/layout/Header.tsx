import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, ChevronDown, Languages, LayoutGrid, LogOut, MessageCircle, Settings } from 'lucide-react';
import { useAuth } from '@/stores/authStore';
import { LogoDisplay } from '@/components/shared/LizaLogo';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const navigation = [
    { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
    { to: '/chat', label: 'Chat', icon: MessageCircle },
    { to: '/language', label: 'Language', icon: Languages },
    { to: '/interview', label: 'Interviews', icon: BriefcaseBusiness },
];

export const Header: React.FC = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <header className="app-header">
            <div className="app-wrap app-header-grid">
                <Link to="/dashboard" aria-label="Liza overview" className="inline-flex min-h-11 w-fit items-center rounded-md">
                    <LogoDisplay width={110} height={42} />
                </Link>
                <nav className="app-navigation" aria-label="Workspace">
                    {navigation.map(({ to, label, icon: Icon }) => (
                        <NavLink to={to} key={to} end>
                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                            {label}
                        </NavLink>
                    ))}
                </nav>
                <div className="min-w-0 justify-self-end">
                {user && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button type="button" aria-label="Account menu" className="flex min-h-11 max-w-full items-center gap-2 rounded-full border border-border py-1 pl-1 pr-2.5 transition-colors hover:bg-muted">
                                <Avatar className="size-8">
                                    <AvatarFallback className="bg-secondary text-primary text-xs font-semibold">
                                        {user.name ? user.name.slice(0, 2).toUpperCase() : 'U'}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{user.name}</span>
                                <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel className="text-muted-foreground">{user.name || 'My account'}</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild className="min-h-11 cursor-pointer">
                                <Link to="/settings"><Settings className="size-4" aria-hidden="true" /> Settings</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={handleLogout} className="min-h-11 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive">
                                <LogOut className="size-4" aria-hidden="true" />
                                Sign out
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
                </div>
            </div>
        </header>
    );
};
