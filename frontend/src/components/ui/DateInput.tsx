import { Calendar as CalendarIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { type ComponentProps, forwardRef } from 'react';

interface DateInputProps extends Omit<ComponentProps<'input'>, 'type'> {
    label?: string;
}

export const DateInput = forwardRef<HTMLInputElement, DateInputProps>(
    ({ className, label, ...props }, ref) => {
        return (
            <div className="flex flex-col gap-1 w-full">
                {label && <label className="text-sm text-[var(--text-secondary)]">{label}</label>}
                <div className="relative group">
                    <CalendarIcon
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] opacity-60 group-focus-within:text-blue-500 pointer-events-none transition-colors"
                    />
                    <input
                        {...props}
                        ref={ref}
                        type="date"
                        onClick={(e) => {
                            // Force calendar to open on click (improves UX)
                            try {
                                e.currentTarget.showPicker();
                            } catch {
                                // Fallback for browsers that don't support showPicker
                            }
                            props.onClick?.(e);
                        }}
                        className={clsx(
                            "w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg pl-10 pr-4 py-2",
                            "text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50",
                            "focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/20",
                            "cursor-pointer", // Indicates interactive
                            "light:[color-scheme:light] dark:[color-scheme:dark]", // Ensures native picker matches theme
                            className
                        )}
                    />
                </div>
            </div>
        );
    }
);

DateInput.displayName = 'DateInput';
