import type { HTMLAttributes, PointerEvent } from 'react';
import { cn } from '@/lib/utils';

/** A card whose glow follows the mouse (styles in app.css). */
export default function SpotlightCard({
    className,
    onPointerMove,
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const handleMove = (e: PointerEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();

        e.currentTarget.style.setProperty(
            '--mouse-x',
            `${e.clientX - rect.left}px`,
        );
        e.currentTarget.style.setProperty(
            '--mouse-y',
            `${e.clientY - rect.top}px`,
        );
        onPointerMove?.(e);
    };

    return (
        <div
            className={cn('spotlight-card', className)}
            onPointerMove={handleMove}
            {...props}
        />
    );
}
