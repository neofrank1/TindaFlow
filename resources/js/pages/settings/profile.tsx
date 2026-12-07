import { Form, Head, usePage } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile({ storeName }: { storeName: string | null }) {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Profile"
                    description="Your store details and how we reach you"
                />

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            {storeName !== null && (
                                <div className="grid gap-2">
                                    <Label htmlFor="store_name">
                                        Store name
                                    </Label>

                                    <Input
                                        id="store_name"
                                        className="mt-1 block w-full"
                                        defaultValue={storeName}
                                        name="store_name"
                                        required
                                        placeholder="Store name"
                                    />

                                    <InputError
                                        className="mt-2"
                                        message={errors.store_name}
                                    />
                                </div>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="name">Owner name</Label>

                                <Input
                                    id="name"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.name}
                                    name="name"
                                    required
                                    autoComplete="name"
                                    placeholder="Full name"
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.name}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">Email address</Label>

                                <Input
                                    id="email"
                                    type="email"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.email}
                                    name="email"
                                    required
                                    autoComplete="username"
                                    placeholder="Email address"
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.email}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="mobile">
                                    Mobile / GCash number
                                </Label>

                                <Input
                                    id="mobile"
                                    className="mt-1 block w-full"
                                    defaultValue={auth.user.mobile ?? ''}
                                    name="mobile"
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="+63 917 000 0000"
                                />

                                <InputError
                                    className="mt-2"
                                    message={errors.mobile}
                                />
                            </div>

                            <div className="flex items-center gap-4">
                                <Button
                                    disabled={processing}
                                    data-test="update-profile-button"
                                >
                                    Save
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
