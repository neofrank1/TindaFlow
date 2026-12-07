export type User = {
    id: number;
    name: string;
    email: string;
    mobile?: string | null;
    avatar?: string;
    email_verified_at: string | null;
    is_superadmin?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
};
