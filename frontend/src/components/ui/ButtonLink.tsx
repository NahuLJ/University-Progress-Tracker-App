import { Link } from 'react-router-dom';
import type { LinkProps } from 'react-router-dom';
import { buttonClassName } from './buttonStyles';
import type { ButtonSize, ButtonVariant } from './buttonStyles';

interface ButtonLinkProps extends Omit<LinkProps, 'className'> {
    className?: string;
    size?: ButtonSize;
    variant?: ButtonVariant;
}

export function ButtonLink({
    children,
    className,
    size = 'md',
    variant = 'primary',
    ...props
}: ButtonLinkProps) {
    return (
        <Link className={buttonClassName(variant, size, className)} {...props}>
            {children}
        </Link>
    );
}
